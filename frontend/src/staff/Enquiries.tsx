// Staff enquiries: a work queue. Every quote, specialist flag, custom request and booking from the chat lands
// here; staff move it along with actions (confirm, payment link, reply, complete, cancel…), each of which can send
// the traveller an e-mail. Allowed actions come from the server (mira/workflow.py), never from this file.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Api = (path: string, init?: RequestInit) => Promise<any>;
interface Action { name: string; label: string; email: "none" | "optional" | "required"; template: string | null; hint: string; to_status: string | null; allowed: boolean; blocked_reason: string | null; needs_contact: boolean }
interface Workflow { statuses: Record<string, string>; final: string[]; templates: Record<string, string>; delivery: "outbox" | "smtp" }

const STAGES: { id: string; label: string; statuses: string[]; hint: string }[] = [
  { id: "action", label: "Needs action", statuses: ["new", "needs_specialist", "payment_failed", "needs_follow_up", "booked"], hint: "New requests, paid bookings to confirm, problems" },
  { id: "waiting", label: "Waiting on traveller", statuses: ["contacted", "quoted", "awaiting_payment"], hint: "We've replied; ball is in their court" },
  { id: "confirmed", label: "Confirmed", statuses: ["confirmed"], hint: "Booked and confirmed by e-mail" },
  { id: "done", label: "Done", statuses: ["completed", "cancelled", "closed"], hint: "Completed, cancelled or closed" },
];
const KIND_LABEL: Record<string, string> = { quote: "Quote", flag: "Specialist", custom: "Custom trip", booking: "Booking" };
const DESTRUCTIVE = new Set(["cancel", "close"]);

const usd = (n?: number | null) => (n == null ? "—" : `USD ${n.toLocaleString("en-US")}`);
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
const shortName = (n?: string | null) => (n ? n.split(" (")[0] : "");
const party = (r: any) => {
  const q = r.request ?? {};
  const bits = [q.start_date, q.adults ? `${q.adults} adult${q.adults > 1 ? "s" : ""}` : null, q.child_ages?.length ? `${q.child_ages.length} child${q.child_ages.length > 1 ? "ren" : ""}` : null];
  return bits.filter(Boolean).join(" · ");
};
const nextAction = (r: any): Action | undefined => r.actions?.find((a: Action) => a.allowed && !DESTRUCTIVE.has(a.name) && a.name !== "reopen" && a.name !== "mark_contacted");

function Pill({ status, label }: { status: string; label?: string }) {
  return <span className={`status status--${status}`}>{label ?? status.replace(/_/g, " ")}</span>;
}

// ---------------------------------------------------------------- main
export function Enquiries({ api, me }: { api: Api; me: any }) {
  const [rows, setRows] = useState<any[]>([]);
  const [wf, setWf] = useState<Workflow | null>(null);
  const [stage, setStage] = useState("action");
  const [mine, setMine] = useState(false);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const known = useRef<Set<string> | null>(null);

  const say = (text: string, tone: "ok" | "error" = "ok") => { setToast({ text, tone }); window.setTimeout(() => setToast(null), 4200); };

  const load = useCallback(async () => {
    try {
      const data: any[] = await api("/api/staff/enquiries");
      setRows(data);
      setUpdatedAt(new Date());
      const ids = new Set(data.map((r) => r.id));
      if (known.current) {
        const added = data.filter((r) => !known.current!.has(r.id)).map((r) => r.id);
        if (added.length) setFresh((f) => new Set([...f, ...added]));
      }
      known.current = ids;
    } catch { /* keep the last list */ }
  }, [api]);
  const loadDetail = useCallback(async (id: string) => {
    try { setDetail(await api(`/api/staff/enquiries/${id}`)); } catch (e: any) { say(e.message, "error"); }
  }, [api]);

  useEffect(() => { api("/api/staff/workflow").then(setWf).catch(() => undefined); load(); }, [api, load]);
  // New bookings from travellers appear without a manual refresh.
  useEffect(() => {
    const t = window.setInterval(() => { if (document.visibilityState === "visible") load(); }, 15000);
    return () => window.clearInterval(t);
  }, [load]);
  useEffect(() => { if (selected) loadDetail(selected); else setDetail(null); }, [selected, loadDetail]);

  const counts = useMemo(() => Object.fromEntries(STAGES.map((s) => [s.id, rows.filter((r) => s.statuses.includes(r.status)).length])), [rows]);
  const shown = useMemo(() => {
    const st = STAGES.find((s) => s.id === stage);
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => (stage === "all" || st?.statuses.includes(r.status))
      && (!mine || r.assigned_to === me.name)
      && (!needle || [r.id, r.tour_name, r.booking_ref, r.contact?.full_name, r.contact?.email, r.request?.summary].some((v) => v && String(v).toLowerCase().includes(needle))));
  }, [rows, stage, mine, q, me.name]);

  const open = (id: string) => { setSelected(id); setFresh((f) => { const n = new Set(f); n.delete(id); return n; }); };
  const onChanged = (enquiry: any, message?: string) => {
    setDetail(enquiry);
    setRows((rs) => rs.map((r) => (r.id === enquiry.id ? { ...r, ...enquiry, email_count: enquiry.emails?.length ?? r.email_count, note_count: enquiry.notes_list?.length ?? r.note_count } : r)));
    if (message) say(message);
  };

  return (
    <div className="queue">
      <div className="stage-tiles" role="tablist" aria-label="Stage">
        {STAGES.map((s) => (
          <button key={s.id} role="tab" aria-selected={stage === s.id} className={`stage-tile stage-tile--${s.id}`} onClick={() => setStage(s.id)} title={s.hint}>
            <span className="stage-tile__count">{counts[s.id] ?? 0}</span>
            <span className="stage-tile__label">{s.label}</span>
          </button>
        ))}
        <button role="tab" aria-selected={stage === "all"} className="stage-tile stage-tile--all" onClick={() => setStage("all")}>
          <span className="stage-tile__count">{rows.length}</span><span className="stage-tile__label">All</span>
        </button>
      </div>

      <div className="queue__toolbar">
        <label className="search">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <span className="visually-hidden">Search enquiries</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ref, tour, traveller…" />
        </label>
        <label className="toggle"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Assigned to me</label>
        <span className="queue__updated" aria-live="polite">{updatedAt ? `Updated ${updatedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}</span>
        <button className="link-button" onClick={load}>
          <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
          Refresh
        </button>
      </div>

      <div className={`queue__body${selected ? " queue__body--open" : ""}`}>
        <ul className="queue__list" aria-label="Enquiries">
          {shown.length === 0 && <li className="queue__empty">{rows.length ? "Nothing here. Try another stage or clear the search." : "No enquiries yet. Quotes, specialist requests and bookings from the chat appear here."}</li>}
          {shown.map((r) => {
            const next = nextAction(r);
            return (
              <li key={r.id}>
                <button className={`qrow${selected === r.id ? " qrow--active" : ""}${fresh.has(r.id) ? " qrow--fresh" : ""}`} onClick={() => open(r.id)} aria-current={selected === r.id}>
                  <span className="qrow__top">
                    <span className="qrow__ref">{r.booking_ref ?? r.id}</span>
                    <Pill status={r.status} label={r.status_label} />
                    <span className="qrow__time">{ago(r.updated_at ?? r.created_at)}</span>
                  </span>
                  <strong className="qrow__title">{r.tour_name ?? "Request"}</strong>
                  <span className="qrow__meta">
                    {KIND_LABEL[r.kind] ?? r.kind}{r.contact?.full_name ? ` · ${r.contact.full_name}` : ""}{party(r) ? ` · ${party(r)}` : ""}
                  </span>
                  <span className="qrow__bottom">
                    <span className="qrow__price">{r.price_usd != null ? usd(r.price_usd) : "No automatic price"}</span>
                    {r.assigned_to ? <span className="qrow__who" title={`Assigned to ${r.assigned_to}`}>{initials(r.assigned_to)}</span> : <span className="qrow__who qrow__who--none">Unassigned</span>}
                    {next && (next.needs_contact
                      ? <span className="qrow__next qrow__next--wait">Next: {next.label} (no e-mail yet)</span>
                      : <span className="qrow__next">Next: {next.label}</span>)}
                    {(r.email_count > 0 || r.note_count > 0) && <span className="qrow__counts">{r.email_count ? `✉ ${r.email_count}` : ""}{r.note_count ? ` ✎ ${r.note_count}` : ""}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <section className="queue__detail" aria-label="Enquiry details">
          {detail && wf ? <Detail key={detail.id} e={detail} wf={wf} api={api} me={me} onChanged={onChanged} onClose={() => setSelected(null)} onError={(m) => say(m, "error")} />
            : <div className="queue__placeholder"><p>Select an enquiry to see the traveller, the trip, the price and what to do next.</p></div>}
        </section>
      </div>
      {toast && <div className={`toast toast--${toast.tone}`} role="status">{toast.text}</div>}
    </div>
  );
}

const initials = (n: string) => shortName(n).split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();

// ---------------------------------------------------------------- detail
function Detail({ e, wf, api, me, onChanged, onClose, onError }: {
  e: any; wf: Workflow; api: Api; me: any; onChanged: (e: any, msg?: string) => void; onClose: () => void; onError: (m: string) => void;
}) {
  const [compose, setCompose] = useState<{ action?: Action; template: string } | null>(null);
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [openMail, setOpenMail] = useState<string | null>(null);
  const actions: Action[] = e.actions ?? [];
  const primary = nextAction(e);
  const sq = e.staff_quote ?? {};

  const run = async (a: Action, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try {
      const res = await api(`/api/staff/enquiries/${e.id}/actions`, { method: "POST", body: JSON.stringify({ action: a.name, ...extra }) });
      onChanged(res.enquiry, res.message);
      return true;
    } catch (err: any) { onError(err.message); return false; } finally { setBusy(false); }
  };
  const start = (a: Action) => {
    if (!a.allowed || a.needs_contact) return;
    if (a.email !== "none" && a.template) setCompose({ action: a, template: a.template });
    else if (DESTRUCTIVE.has(a.name)) setConfirm(a);
    else run(a);
  };
  const assign = async (to: string | null) => {
    try { onChanged(await api(`/api/staff/enquiries/${e.id}/assign`, { method: "POST", body: JSON.stringify({ assign_to: to }) }), to ? "Assigned to you." : "Unassigned."); }
    catch (err: any) { onError(err.message); }
  };
  const addNote = async () => {
    if (!note.trim()) return;
    setBusy(true);
    try {
      await api(`/api/staff/enquiries/${e.id}/notes`, { method: "POST", body: JSON.stringify({ text: note }) });
      setNote("");
      onChanged(await api(`/api/staff/enquiries/${e.id}`), "Note added.");
    } catch (err: any) { onError(err.message); } finally { setBusy(false); }
  };
  const mine = e.assigned_to === me.name;

  return (
    <article className="detail">
      <header className="detail__head">
        <button className="detail__back link-button" onClick={onClose} aria-label="Back to the list">
          <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <div className="detail__title">
          <div className="row"><span className="detail__ref">{e.id}</span>{e.booking_ref && <span className="detail__ref detail__ref--booking">{e.booking_ref}</span>}<Pill status={e.status} label={e.status_label} /></div>
          <h2>{e.tour_name ?? "Request"}</h2>
          <p className="detail__sub">{KIND_LABEL[e.kind] ?? e.kind} · created {when(e.created_at)}{e.trace_url && <> · <a href={e.trace_url} target="_blank" rel="noreferrer">trace</a></>}</p>
        </div>
        <div className="detail__assign">
          {e.assigned_to ? <span className="avatar-chip" title={e.assigned_to}><span>{initials(e.assigned_to)}</span>{shortName(e.assigned_to)}</span> : <span className="muted">Unassigned</span>}
          {mine ? <button className="link-button" onClick={() => assign(null)}>Unassign</button>
            : <button className="link-button" onClick={() => assign("me")}>{e.assigned_to ? "Take over" : "Assign to me"}</button>}
        </div>
      </header>

      {/* next steps */}
      <section className="detail__actions" aria-label="Actions">
        {primary && (primary.needs_contact
          ? <p className="detail__hint"><strong>Next step:</strong> {primary.label} – but the traveller hasn't left an e-mail address yet. Mark it contacted if you reach them another way.</p>
          : <p className="detail__hint"><strong>Next step:</strong> {primary.label}. {primary.hint}</p>)}
        {!primary && wf.final.includes(e.status) && <p className="detail__hint">This enquiry is {e.status_label.toLowerCase()}. Reopen it if anything changes.</p>}
        <div className="action-row">
          {actions.map((a) => {
            const blocked = !a.allowed || a.needs_contact;
            const why = !a.allowed ? a.blocked_reason : a.needs_contact ? "No e-mail address from the traveller yet" : a.hint;
            const cls = a === primary ? "btn btn--primary" : DESTRUCTIVE.has(a.name) ? "btn btn--ghost btn--danger" : "btn btn--ghost";
            return (
              <button key={a.name} className={cls} disabled={busy || blocked} onClick={() => start(a)} title={why ?? undefined}>
                {a.email === "required" && <MailIcon />}{a.label}{blocked && <span className="visually-hidden"> ({why})</span>}
              </button>
            );
          })}
          <button className="btn btn--ghost" disabled={busy || !e.contact?.email} onClick={() => setCompose({ template: "general" })} title={e.contact?.email ? "Write to the traveller" : "No e-mail address yet"}>
            <MailIcon />E-mail traveller
          </button>
        </div>
        {actions.some((a) => !a.allowed) && <p className="detail__note">Greyed-out actions need the Approver role.</p>}
      </section>

      <div className="detail__grid">
        <section className="facts">
          <h3>Traveller</h3>
          {e.contact ? (
            <dl>
              <dt>Name</dt><dd>{e.contact.full_name}</dd>
              <dt>E-mail</dt><dd><a href={`mailto:${e.contact.email}`}>{e.contact.email}</a></dd>
              {e.contact.phone && <><dt>Phone</dt><dd><a href={`tel:${e.contact.phone}`}>{e.contact.phone}</a></dd></>}
              {e.contact.card_last4 && <><dt>Card</dt><dd>•••• {e.contact.card_last4}</dd></>}
              {e.contact.message && <><dt>Message</dt><dd>{e.contact.message}</dd></>}
            </dl>
          ) : <p className="muted">No contact details yet. They're added when the traveller books or leaves their details in the chat.</p>}
        </section>
        <section className="facts">
          <h3>Trip</h3>
          <dl>
            {e.request?.start_date && <><dt>Dates</dt><dd>{e.request.start_date}{sq.end_date && sq.end_date !== e.request.start_date ? ` → ${sq.end_date}` : ""}</dd></>}
            {e.request?.adults != null && <><dt>Party</dt><dd>{e.request.adults} adult{e.request.adults === 1 ? "" : "s"}{e.request.child_ages?.length ? `, children aged ${e.request.child_ages.join(", ")}` : ""}</dd></>}
            {e.request?.summary && <><dt>Request</dt><dd>{e.request.summary}</dd></>}
            {sq.vehicle && <><dt>Vehicle</dt><dd>{sq.vehicle}</dd></>}
            {e.request?.channel && <><dt>Channel</dt><dd>{e.request.channel}</dd></>}
          </dl>
        </section>
        <section className="facts">
          <h3>Price <span className="muted">(staff only)</span></h3>
          {e.price_usd != null ? (
            <dl>
              <dt>Price</dt><dd><strong>{usd(e.price_usd)}</strong></dd>
              <dt>{sq.pay_in_full ? "Paid in full" : "Deposit"}</dt><dd>{usd(e.deposit_usd)}</dd>
              {!!sq.balance_usd && <><dt>Balance</dt><dd>{usd(sq.balance_usd)}{sq.balance_due ? ` due ${sq.balance_due}` : ""}</dd></>}
              <dt>Cost</dt><dd>{e.cost_usd != null ? `USD ${e.cost_usd.toFixed(2)}` : "—"}</dd>
              <dt>GP</dt><dd>{e.gross_profit_pct != null ? `${e.gross_profit_pct}%` : "—"}{sq.margin != null ? ` (margin ${Math.round(sq.margin * 100)}%)` : ""}</dd>
            </dl>
          ) : <p className="muted">No automatic price. A specialist prices this one.</p>}
          {sq.cost_lines_lkr && <details className="cost-lines"><summary>Cost lines (LKR)</summary><ul>{Object.entries(sq.cost_lines_lkr).map(([k, v]) => <li key={k}><span>{k}</span><span>{Number(v).toLocaleString()}</span></li>)}</ul></details>}
        </section>
        {e.flag_reasons?.length > 0 && (
          <section className="facts facts--warn">
            <h3>Why there's no automatic price</h3>
            <ul>{e.flag_reasons.map((f: any, i: number) => <li key={i}><code>{f.code}</code> {f.detail}</li>)}</ul>
          </section>
        )}
      </div>

      <section className="timeline" aria-label="Activity">
        <h3>Activity</h3>
        {e.notes && <div className="tl tl--note"><span className="tl__dot" /><div><p className="tl__meta">Earlier notes</p><p className="tl__text">{e.notes}</p></div></div>}
        {(e.timeline ?? []).map((t: any, i: number) => {
          const mail = t.kind === "email" ? e.emails?.find((m: any) => m.id === t.email_id) : null;
          return (
            <div key={i} className={`tl tl--${t.kind}`}>
              <span className="tl__dot" />
              <div>
                <p className="tl__meta"><strong>{shortName(t.actor)}</strong> · {when(t.at)}{t.kind === "email" && mail ? ` · to ${mail.to_email}` : ""}</p>
                {t.kind === "email" && mail ? (
                  <>
                    <button className="tl__mail" aria-expanded={openMail === mail.id} onClick={() => setOpenMail(openMail === mail.id ? null : mail.id)}>
                      <MailIcon /> {mail.subject} <span className="tl__delivery">{mail.delivery === "smtp" ? "sent" : "sent to outbox"}</span>
                    </button>
                    {openMail === mail.id && <pre className="mail-body">{mail.body}</pre>}
                  </>
                ) : <p className="tl__text">{t.text}{t.detail ? <span className="muted"> {t.detail}</span> : null}</p>}
              </div>
            </div>
          );
        })}
        <div className="note-box">
          <label className="visually-hidden" htmlFor={`note-${e.id}`}>Add a note</label>
          <textarea id={`note-${e.id}`} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="Add an internal note (the traveller never sees it)…"
            onKeyDown={(ev) => { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) addNote(); }} />
          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted" style={{ fontSize: "var(--fs-xs)" }}>⌘/Ctrl + Enter to add</span>
            <button className="btn btn--ghost" disabled={busy || !note.trim()} onClick={addNote}>Add note</button>
          </div>
        </div>
      </section>

      {compose && <Composer e={e} wf={wf} api={api} action={compose.action} template={compose.template}
        onCancel={() => setCompose(null)}
        onDone={(res) => { setCompose(null); onChanged(res.enquiry, res.message ?? "E-mail sent."); }} onError={onError} />}
      {confirm && <ConfirmDialog action={confirm} e={e} busy={busy} onCancel={() => setConfirm(null)}
        onConfirm={async (n) => { if (await run(confirm, n ? { note: n } : {})) setConfirm(null); }} />}
    </article>
  );
}

const MailIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
);

// ---------------------------------------------------------------- dialogs
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [onClose]);
  // Portalled to <body>: the detail panel is sticky, which would trap the modal under the page header.
  return createPortal(
    <div className="modal" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div ref={ref} className={`modal__card${wide ? " modal__card--wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal__head"><h2 id="modal-title">{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function Composer({ e, wf, api, action, template, onCancel, onDone, onError }: {
  e: any; wf: Workflow; api: Api; action?: Action; template: string; onCancel: () => void; onDone: (res: any) => void; onError: (m: string) => void;
}) {
  const [tpl, setTpl] = useState(template);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [send, setSend] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const canEmail = !!e.contact?.email;
  const optional = action?.email === "optional";

  useEffect(() => {
    let live = true;
    setLoading(true);
    api(`/api/staff/enquiries/${e.id}/email-draft?template=${encodeURIComponent(tpl)}`)
      .then((d) => { if (live) { setSubject(d.subject); setBody(d.body); } })
      .catch((err) => onError(err.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [tpl, e.id]);

  const placeholder = /\[(Add|Your|Explain)[^\]]*\]/.test(body);
  const sending = (!optional || send) && canEmail;
  const submit = async () => {
    setBusy(true);
    try {
      const email = sending ? { subject, body, template: tpl } : undefined;
      const res = action
        ? await api(`/api/staff/enquiries/${e.id}/actions`, { method: "POST", body: JSON.stringify({ action: action.name, email, note: note || undefined }) })
        : await api(`/api/staff/enquiries/${e.id}/email`, { method: "POST", body: JSON.stringify(email) });
      onDone(res);
    } catch (err: any) { onError(err.message); } finally { setBusy(false); }
  };
  const destructive = !!action && DESTRUCTIVE.has(action.name);
  const ref = e.booking_ref ?? e.id;
  const verb = action?.name === "cancel" ? (e.booking_ref ? "Cancel booking" : "Cancel enquiry") : action?.label;
  const title = action ? (destructive ? `${verb} ${ref}?` : action.label) : "E-mail the traveller";
  const cta = action ? (sending ? `${verb} & send e-mail` : verb) : "Send e-mail";
  const lead = destructive ? "It moves to Done. You can reopen it later if plans change." : action?.hint;
  return (
    <Modal title={title} onClose={onCancel} wide>
      {action && (
        <p className="modal__lead">
          {lead} Status changes to <Pill status={action.to_status ?? e.status} label={action.to_status ? wf.statuses[action.to_status] : e.status_label} />.
        </p>
      )}
      {optional && (
        <label className="toggle"><input type="checkbox" checked={send && canEmail} disabled={!canEmail} onChange={(ev) => setSend(ev.target.checked)} />
          {canEmail ? "Also e-mail the traveller" : "No e-mail address – the traveller won't be notified"}</label>
      )}
      {sending && (
        <div className={`mail-form${loading ? " mail-form--loading" : ""}`}>
          <div className="mail-form__row"><span>To</span><span>{e.contact.full_name} &lt;{e.contact.email}&gt;</span></div>
          <label className="mail-form__row"><span>Template</span>
            <select value={tpl} onChange={(ev) => setTpl(ev.target.value)}>
              {Object.entries(wf.templates).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="mail-form__row"><span>Subject</span><input value={subject} onChange={(ev) => setSubject(ev.target.value)} /></label>
          <label className="visually-hidden" htmlFor="mail-body">Message</label>
          <textarea id="mail-body" className="mail-form__body" value={body} onChange={(ev) => setBody(ev.target.value)} rows={14} />
          {placeholder && <p className="field-error">Replace the [bracketed] text before sending.</p>}
          {wf.delivery === "outbox" && <p className="muted" style={{ fontSize: "var(--fs-xs)", margin: 0 }}>Demo mode: e-mails are saved to the Outbox tab, not delivered. Set MIRA_SMTP_HOST to send for real.</p>}
        </div>
      )}
      {action && (
        <label className="field"><span>{destructive ? "Reason (internal note)" : "Internal note (optional)"}</span>
          <textarea value={note} onChange={(ev) => setNote(ev.target.value)} rows={2} placeholder={destructive ? "e.g. Traveller asked to cancel by phone" : "e.g. Confirmed hotel by phone"} />
        </label>
      )}
      <div className="modal__foot">
        <button className="btn btn--ghost" onClick={onCancel}>{destructive ? "Keep it" : "Back"}</button>
        <button className={`btn ${destructive ? "btn--danger-solid" : "btn--primary"}`} disabled={busy || loading || (sending && (placeholder || subject.trim().length < 3 || body.trim().length < 10))} onClick={submit}>
          {sending && <MailIcon />}{busy ? "Working…" : cta}
        </button>
      </div>
    </Modal>
  );
}

function ConfirmDialog({ action, e, busy, onCancel, onConfirm }: { action: Action; e: any; busy: boolean; onCancel: () => void; onConfirm: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <Modal title={`${action.label} ${e.booking_ref ?? e.id}?`} onClose={onCancel}>
      <p className="modal__lead">{action.hint || "You can reopen it later."}</p>
      <label className="field"><span>Reason (internal note)</span><textarea value={note} onChange={(ev) => setNote(ev.target.value)} rows={2} /></label>
      <div className="modal__foot">
        <button className="btn btn--ghost" onClick={onCancel}>Keep it</button>
        <button className="btn btn--danger-solid" disabled={busy} onClick={() => onConfirm(note)}>{busy ? "Working…" : action.label}</button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- outbox
export function Outbox({ api }: { api: Api }) {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { api("/api/staff/emails").then(setRows).catch(() => setRows([])); }, [api]);
  return (
    <div className="panel">
      <p style={{ marginTop: 0 }}>Every e-mail staff have sent to travellers. {rows[0]?.delivery !== "smtp" && "In this demo they're kept here instead of being delivered."}</p>
      {rows.length === 0 && <p className="muted">No e-mails yet. Confirm a booking or reply to a request from the Enquiries tab.</p>}
      <ul className="outbox">
        {rows.map((m) => (
          <li key={m.id}>
            <button className="outbox__row" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>
              <MailIcon />
              <span className="outbox__subject">{m.subject}</span>
              <span className="muted">{m.to_name ? `${m.to_name} · ` : ""}{m.to_email}</span>
              <span className="muted">{shortName(m.sent_by)} · {when(m.at)}</span>
              <span className="outbox__ref">{m.enquiry_id}</span>
            </button>
            {open === m.id && <pre className="mail-body">{m.body}</pre>}
          </li>
        ))}
      </ul>
    </div>
  );
}
