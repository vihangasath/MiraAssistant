"""Staff workflow: actions follow the booking life cycle, e-mails use the stored quote, roles are enforced in code."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

AGENT = {"X-Staff-Token": "demo-agent-token"}
APPROVER = {"X-Staff-Token": "demo-approver-token"}
QUOTE = {"tour_id": "T01", "tour_name": "Sigiriya and Minneriya Day Tour from Kandy", "start_date": "2027-01-10",
         "end_date": "2027-01-10", "adults": 2, "pay_in_full": True, "balance_usd": 0}


@pytest.fixture()
def env(tmp_path, monkeypatch):
    from mira.store.db import Store
    store = Store(tmp_path / "staff.db")
    monkeypatch.setattr("mira.store.db._store", store)
    monkeypatch.setattr("mira.workflow.deliver", lambda *a, **k: "outbox")   # never send real e-mail in tests
    from mira.api.server import app
    return TestClient(app), store


def _quote(store, status="new", contact=True, booking_ref=None):
    eid = store.create_enquiry(visitor_id="v1", kind="quote", tour_id="T01", tour_name=QUOTE["tour_name"],
                               request={"tour_id": "T01", "start_date": "2027-01-10", "adults": 2, "child_ages": []},
                               trace_id=None, status=status, price_usd=315, deposit_usd=315, cost_usd=220.0,
                               gross_profit_pct=30.16, staff_quote=QUOTE)
    if contact:
        store.update_enquiry(eid, contact={"full_name": "Sam Traveller", "email": "sam@example.com", "card_last4": "4242"})
    if booking_ref:
        store.update_enquiry(eid, booking_ref=booking_ref)
    return eid


def _names(client, eid, headers=AGENT):
    return {a["name"]: a for a in client.get(f"/api/staff/enquiries/{eid}", headers=headers).json()["actions"]}


def test_paid_booking_is_confirmed_with_an_email(env):
    client, store = env
    eid = _quote(store, status="booked", booking_ref="CCH-ABC123")
    assert "confirm_booking" in _names(client, eid)
    draft = client.get(f"/api/staff/enquiries/{eid}/email-draft?template=booking_confirmation", headers=AGENT).json()
    assert draft["to_email"] == "sam@example.com"
    assert "CCH-ABC123" in draft["subject"] and "USD 315" in draft["body"] and "Dear Sam" in draft["body"]

    r = client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT,
                    json={"action": "confirm_booking", "email": {k: draft[k] for k in ("subject", "body", "template")}})
    assert r.status_code == 200, r.text
    e = r.json()["enquiry"]
    assert e["status"] == "confirmed" and e["assigned_to"].startswith("Nimal")
    assert len(e["emails"]) == 1 and e["emails"][0]["delivery"] == "outbox"
    kinds = [t["kind"] for t in e["timeline"]]
    assert kinds[0] == "created" and "email" in kinds and "workflow" in kinds
    # then the trip can be completed
    assert "complete_trip" in {a["name"] for a in e["actions"]}


def test_confirm_requires_an_email_and_a_contact(env):
    client, store = env
    eid = _quote(store, status="booked")
    assert client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "confirm_booking"}).status_code == 422
    no_contact = _quote(store, status="booked", contact=False)
    assert _names(client, no_contact)["confirm_booking"]["needs_contact"] is True
    r = client.post(f"/api/staff/enquiries/{no_contact}/actions", headers=AGENT,
                    json={"action": "confirm_booking", "email": {"subject": "Hello there", "body": "Confirmed, thank you."}})
    assert r.status_code == 409


def test_booking_system_down_gets_a_reference_when_confirmed(env):
    client, store = env
    eid = _quote(store, status="needs_follow_up")
    draft = client.get(f"/api/staff/enquiries/{eid}/email-draft?template=booking_confirmation", headers=AGENT).json()
    r = client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT,
                    json={"action": "confirm_booking", "email": {k: draft[k] for k in ("subject", "body", "template")}})
    e = r.json()["enquiry"]
    assert e["booking_ref"].startswith("CCH-")
    assert e["booking_ref"] in e["emails"][0]["subject"] and e["booking_ref"] in e["emails"][0]["body"]


def test_declined_payment_link_then_record_payment(env):
    client, store = env
    eid = _quote(store, status="payment_failed")
    draft = client.get(f"/api/staff/enquiries/{eid}/email-draft?template=payment_link", headers=AGENT).json()
    assert f"pay.ceyloncompass.example/{eid}" in draft["body"]
    r = client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT,
                    json={"action": "send_payment_link", "email": {k: draft[k] for k in ("subject", "body", "template")}})
    assert r.json()["enquiry"]["status"] == "awaiting_payment"
    r = client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "record_payment"})
    e = r.json()["enquiry"]
    assert e["status"] == "booked" and e["booking_ref"].startswith("CCH-")


def test_actions_follow_the_life_cycle(env):
    client, store = env
    eid = _quote(store, status="new")
    assert client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "complete_trip"}).status_code == 409
    assert client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "nope"}).status_code == 409
    client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "close"})
    assert set(_names(client, eid)) == {"reopen"}


def test_only_an_approver_cancels_a_paid_booking(env):
    client, store = env
    eid = _quote(store, status="confirmed", booking_ref="CCH-000001")
    cancel = _names(client, eid)["cancel"]
    assert cancel["allowed"] is False and "Approver" in cancel["blocked_reason"]
    assert client.post(f"/api/staff/enquiries/{eid}/actions", headers=AGENT, json={"action": "cancel"}).status_code == 403
    r = client.post(f"/api/staff/enquiries/{eid}/actions", headers=APPROVER, json={"action": "cancel"})
    assert r.json()["enquiry"]["status"] == "cancelled"
    # an unpaid enquiry can be cancelled by an agent
    other = _quote(store, status="new")
    assert client.post(f"/api/staff/enquiries/{other}/actions", headers=AGENT, json={"action": "cancel"}).status_code == 200


def test_placeholders_must_be_replaced_before_sending(env):
    client, store = env
    eid = _quote(store, status="confirmed", booking_ref="CCH-000002")
    draft = client.get(f"/api/staff/enquiries/{eid}/email-draft?template=cancellation", headers=APPROVER).json()
    r = client.post(f"/api/staff/enquiries/{eid}/email", headers=APPROVER, json={k: draft[k] for k in ("subject", "body", "template")})
    assert r.status_code == 422 and "placeholder" in r.json()["detail"]
    assert store.emails(eid) == []


def test_notes_assignment_and_auth(env):
    client, store = env
    eid = _quote(store)
    assert client.post(f"/api/staff/enquiries/{eid}/notes", json={"text": "x"}).status_code == 401
    client.post(f"/api/staff/enquiries/{eid}/notes", headers=AGENT, json={"text": "Called, will confirm Friday"})
    e = client.post(f"/api/staff/enquiries/{eid}/assign", headers=AGENT, json={"assign_to": "me"}).json()
    assert e["assigned_to"].startswith("Nimal")
    assert e["notes_list"][0]["text"] == "Called, will confirm Friday"
    row = next(r for r in client.get("/api/staff/enquiries", headers=AGENT).json() if r["id"] == eid)
    assert row["note_count"] == 1 and row["email_count"] == 0
    # the old PATCH used by the eval suite still works
    assert client.patch(f"/api/staff/enquiries/{eid}", headers=AGENT, json={"status": "contacted"}).json()["status"] == "contacted"
