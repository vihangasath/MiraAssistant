"""Staff workflow for enquiries and bookings: statuses, the actions allowed from each one, and the e-mails
that go with them. Rules are code, not prompts, and every action is audited.

Life of a booking:
    quote (new) ── traveller pays ──> booked ── staff confirms (e-mail) ──> confirmed ── trip ends ──> completed
          │                             ▲
          ├── payment declined ──> payment_failed ── payment link (e-mail) ──> awaiting_payment ── payment recorded
          └── booking system down ──> needs_follow_up ── staff confirms (e-mail) ──> confirmed
    specialist flag / custom request (needs_specialist / new) ── reply (e-mail) ──> contacted ──> quoted ...
Any open enquiry can be cancelled (paid bookings need the Approver) or closed; closed ones can be reopened.

E-mails: without MIRA_SMTP_HOST they are saved to the outbox only (the staff page shows them). Prices in e-mails
come from the stored quote, never from free text the model wrote.
"""
from __future__ import annotations

import secrets
import smtplib
from dataclasses import dataclass
from datetime import date
from email.message import EmailMessage

from mira.config import settings

STATUSES: dict[str, str] = {
    "new": "New",
    "needs_specialist": "Needs specialist",
    "contacted": "Contacted",
    "quoted": "Quote sent",
    "awaiting_payment": "Awaiting payment",
    "payment_failed": "Payment failed",
    "needs_follow_up": "Needs follow-up",
    "booked": "Paid – to confirm",
    "confirmed": "Confirmed",
    "completed": "Completed",
    "cancelled": "Cancelled",
    "closed": "Closed",
}
FINAL = {"completed", "cancelled", "closed"}
PAID = {"booked", "confirmed"}


@dataclass(frozen=True)
class Action:
    name: str
    label: str
    from_status: frozenset[str]          # empty = any status not in FINAL
    to_status: str | None                # None = status unchanged
    template: str | None = None          # e-mail template offered with this action
    email: str = "none"                  # none | optional | required
    permission: str = "edit_enquiries"
    kinds: frozenset[str] = frozenset()  # empty = any enquiry kind
    hint: str = ""


ACTIONS: dict[str, Action] = {a.name: a for a in [
    Action("confirm_booking", "Confirm booking", frozenset({"booked", "needs_follow_up"}), "confirmed",
           "booking_confirmation", "required", "manage_bookings", frozenset({"quote"}),
           "Sends the traveller their booking confirmation."),
    Action("send_payment_link", "Send payment link", frozenset({"payment_failed", "contacted", "quoted", "new"}),
           "awaiting_payment", "payment_link", "required", "manage_bookings", frozenset({"quote"}),
           "E-mails a secure payment link for the quoted price."),
    Action("record_payment", "Record payment", frozenset({"awaiting_payment"}), "booked",
           None, "none", "manage_bookings", frozenset({"quote"}),
           "Use when the traveller has paid by link or bank transfer."),
    Action("reply", "Reply to traveller", frozenset({"new", "needs_specialist"}), "contacted",
           "specialist_reply", "required", "send_emails", hint="Acknowledge the request and say what happens next."),
    Action("send_quote", "Mark quote sent", frozenset({"contacted", "needs_specialist", "new"}), "quoted",
           "quote_sent", "optional", "send_emails", hint="After a specialist has priced a custom or flagged trip."),
    Action("mark_contacted", "Mark contacted", frozenset({"new", "needs_specialist", "payment_failed", "needs_follow_up"}),
           "contacted", None, "none", hint="Phone call or message outside the system."),
    Action("complete_trip", "Mark trip completed", frozenset({"confirmed"}), "completed",
           "thank_you", "optional", "manage_bookings", hint="After the trip; optionally send a thank-you."),
    Action("cancel", "Cancel", frozenset(), "cancelled", "cancellation", "optional",
           hint="Paid bookings can only be cancelled by an Approver."),
    Action("close", "Close", frozenset(), "closed", hint="No further action needed."),
    Action("reopen", "Reopen", frozenset({"closed", "cancelled"}), "contacted"),
]}


class WorkflowError(ValueError):
    pass


def allowed_actions(enquiry: dict, can) -> list[dict]:
    """Actions this staff member can take on this enquiry now. `can(permission) -> bool`."""
    out = []
    for a in ACTIONS.values():
        if not _applies(a, enquiry):
            continue
        perm = _permission_for(a, enquiry)
        out.append({"name": a.name, "label": a.label, "email": a.email, "template": a.template, "hint": a.hint,
                    "to_status": a.to_status, "allowed": can(perm),
                    "blocked_reason": None if can(perm) else f"Needs the {perm.replace('_', ' ')} permission (Approver)",
                    "needs_contact": a.email == "required" and not _contact_email(enquiry)})
    return out


def check_action(enquiry: dict, action_name: str, can) -> Action:
    a = ACTIONS.get(action_name)
    if not a:
        raise WorkflowError(f"Unknown action {action_name}.")
    if not _applies(a, enquiry):
        raise WorkflowError(f"'{a.label}' is not possible while the enquiry is {STATUSES.get(enquiry['status'], enquiry['status'])}.")
    perm = _permission_for(a, enquiry)
    if not can(perm):
        raise PermissionError(f"Your role cannot {a.label.lower()} here (needs {perm.replace('_', ' ')}).")
    if a.email == "required" and not _contact_email(enquiry):
        raise WorkflowError("The traveller hasn't left an e-mail address yet, so this can't be sent.")
    return a


def _applies(a: Action, e: dict) -> bool:
    if a.kinds and e["kind"] not in a.kinds:
        return False
    if a.name == "send_payment_link" and e.get("price_usd") is None:
        return False
    if a.from_status:
        return e["status"] in a.from_status
    return e["status"] not in FINAL


def _permission_for(a: Action, e: dict) -> str:
    if a.name == "cancel" and e["status"] in PAID:
        return "cancel_bookings"
    return a.permission


def _contact_email(e: dict) -> str | None:
    return (e.get("contact") or {}).get("email")


def new_booking_ref() -> str:
    return f"CCH-{secrets.token_hex(3).upper()}"


# ---------------------------------------------------------------- e-mail templates

def _first_name(e: dict) -> str:
    name = ((e.get("contact") or {}).get("full_name") or "").strip()
    return name.split()[0] if name else "there"


def _fmt_date(value) -> str | None:
    if not value:
        return None
    try:
        d = date.fromisoformat(str(value))
        return f"{d.day} {d:%B %Y}"
    except ValueError:
        return str(value)


def _trip_lines(e: dict) -> list[str]:
    req, sq = e.get("request") or {}, e.get("staff_quote") or {}
    lines = [f"Trip: {e.get('tour_name') or 'Your custom trip'}"]
    start, end = _fmt_date(sq.get("start_date") or req.get("start_date")), _fmt_date(sq.get("end_date"))
    if start:
        lines.append(f"Dates: {start}" + (f" to {end}" if end and end != start else ""))
    adults, kids = req.get("adults"), req.get("child_ages") or []
    if adults:
        lines.append(f"Travellers: {adults} adult{'s' if adults != 1 else ''}"
                     + (f", {len(kids)} child{'ren' if len(kids) != 1 else ''} (ages {', '.join(map(str, kids))})" if kids else ""))
    return lines


def _money_lines(e: dict) -> list[str]:
    sq = e.get("staff_quote") or {}
    if e.get("price_usd") is None:
        return []
    lines = [f"Total price: USD {e['price_usd']:,}"]
    if sq.get("pay_in_full") or e.get("deposit_usd") == e.get("price_usd"):
        lines.append("Paid in full at booking.")
    else:
        lines.append(f"Deposit: USD {e['deposit_usd']:,}")
        if sq.get("balance_usd"):
            due = _fmt_date(sq.get("balance_due"))
            lines.append(f"Balance: USD {sq['balance_usd']:,}" + (f", due by {due}" if due else ""))
    return lines


SIGN_OFF = "\n\nWarm regards,\n{staff}\nCeylon Compass Holidays"

TEMPLATES = {
    "booking_confirmation": "Booking confirmation",
    "payment_link": "Payment link",
    "specialist_reply": "Reply to request",
    "quote_sent": "Your quote",
    "thank_you": "Thank you",
    "cancellation": "Cancellation",
    "general": "General message",
}


def render_email(template: str, e: dict, staff_name: str) -> dict:
    """Subject and body for a template, filled from the stored enquiry (prices from the stored quote only)."""
    if template not in TEMPLATES:
        raise WorkflowError(f"Unknown e-mail template {template}.")
    staff = staff_name.split(" (")[0]
    hi = f"Dear {_first_name(e)},\n\n"
    trip = "\n".join(_trip_lines(e))
    ref = e.get("booking_ref") or e["id"]
    if template == "booking_confirmation":
        subject = f"Your booking is confirmed – {ref}"
        body = (hi + f"Thank you for booking with Ceylon Compass Holidays. Your booking is confirmed.\n\n"
                f"Booking reference: {ref}\n{trip}\n" + "\n".join(_money_lines(e)) +
                "\n\nWe will send your final itinerary and driver details before you travel. "
                "If anything changes, just reply to this e-mail and quote your booking reference.")
    elif template == "payment_link":
        subject = f"Complete your booking – {e['id']}"
        body = (hi + "Thank you for choosing Ceylon Compass Holidays. You can complete your booking securely here:\n\n"
                f"https://pay.ceyloncompass.example/{e['id']}\n\n{trip}\n" + "\n".join(_money_lines(e)) +
                "\n\nThe price is held as quoted. Once your payment is through, we'll send your confirmation.")
    elif template == "specialist_reply":
        subject = f"About your trip request – {e['id']}"
        body = (hi + "Thank you for your request. One of our travel specialists is looking at it now and will come back "
                f"to you with a tailored price and itinerary.\n\n{trip}\nReference: {e['id']}\n\n"
                "If there is anything you'd like us to know in the meantime, just reply to this e-mail.")
    elif template == "quote_sent":
        subject = f"Your Ceylon Compass quote – {e['id']}"
        body = (hi + f"As promised, here is your quote.\n\n{trip}\n" + ("\n".join(_money_lines(e)) or "[Add the price and what it includes]") +
                "\n\nReply to this e-mail to go ahead, or if you'd like to change anything.")
    elif template == "thank_you":
        subject = "Thank you for travelling with us"
        body = (hi + f"We hope you enjoyed your {e.get('tour_name') or 'trip'}. Thank you for travelling with Ceylon Compass Holidays.\n\n"
                "If you have a moment, we'd love to hear how it went – just reply to this e-mail.")
    elif template == "cancellation":
        subject = f"Your booking has been cancelled – {ref}"
        body = (hi + f"As requested, we have cancelled the following:\n\nReference: {ref}\n{trip}\n\n"
                "[Explain any refund under our cancellation policy.]\n\nWe hope to welcome you another time.")
    else:
        subject = f"Your trip with Ceylon Compass – {ref}"
        body = hi + f"{trip}\n\n[Your message]"
    return {"template": template, "subject": subject, "body": body + SIGN_OFF.format(staff=staff),
            "to_email": _contact_email(e), "to_name": (e.get("contact") or {}).get("full_name")}


def deliver(to_email: str, to_name: str | None, subject: str, body: str) -> str:
    """Send by SMTP when configured; otherwise the e-mail is only kept in the outbox. Returns the delivery mode."""
    if not settings.smtp_host:
        return "outbox"
    msg = EmailMessage()
    msg["From"] = settings.mail_from
    msg["To"] = f"{to_name} <{to_email}>" if to_name else to_email
    msg["Subject"] = subject
    msg.set_content(body)
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as s:
        s.starttls()
        if settings.smtp_user:
            s.login(settings.smtp_user, settings.smtp_password)
        s.send_message(msg)
    return "smtp"
