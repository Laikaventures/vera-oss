/* ============================================================
   Vera — Condómino App · UI primitives
   Shared, mostly-cosmetic components. Loaded before app.jsx.
   ============================================================ */
const { useState, useEffect, useRef, useLayoutEffect } = React;

/* Lucide icon — renders <i data-lucide> then lets lucide swap in the SVG.
   We re-run createIcons after every render so dynamic screens stay iconed. */
function Icon({ name, size = 20, stroke = 2, className = "", style = {} }) {
  return (
    <i
      data-lucide={name}
      style={{ width: size, height: size, display: "inline-flex", strokeWidth: stroke, ...style }}
      className={"v-icon " + className}
    />
  );
}
function useLucide(dep) {
  useLayoutEffect(() => {
    if (window.lucide) window.lucide.createIcons();
  });
}

/* ---------- Button ---------- */
function Button({ children, variant = "primary", size = "md", icon, iconRight, full, onClick, type = "button", disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`v-btn v-btn-${variant} v-btn-${size}` + (full ? " v-btn-full" : "")}
    >
      {icon && <Icon name={icon} size={size === "lg" ? 20 : 18} />}
      {children && <span>{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === "lg" ? 20 : 18} />}
    </button>
  );
}

/* ---------- Status pill ---------- */
const STATUS = {
  por_enviar:  { label: "Por enviar",     tone: "neutral" },
  enviado:     { label: "Enviado",        tone: "info" },
  entregue:    { label: "Entregue",       tone: "info" },
  lido:        { label: "Lido",           tone: "info" },
  follow_up:   { label: "Em follow-up",   tone: "warning" },
  respondido:  { label: "Respondido",     tone: "info" },
  resolvido:   { label: "Resolvido",      tone: "success" },
};
function StatusPill({ status, sub }) {
  const s = STATUS[status] || STATUS.enviado;
  return (
    <span className={`v-pill v-pill-${s.tone}`}>
      <span className="v-pill-dot" />
      {s.label}{sub ? <span className="v-pill-sub">· {sub}</span> : null}
    </span>
  );
}

/* ---------- Priority tag ---------- */
function Priority({ level }) {
  const map = { urgente: "Urgente", normal: "Normal", baixa: "Baixa" };
  return <span className={`v-prio v-prio-${level}`}>● {map[level] || "Normal"}</span>;
}

/* ---------- Avatar (initials) ---------- */
function Avatar({ name, size = 30 }) {
  const initials = (name || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className="v-av" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>
  );
}

/* ---------- Field (label + input) ---------- */
function Field({ label, hint, children }) {
  return (
    <label className="v-field">
      {label && <span className="v-field-label">{label}</span>}
      {children}
      {hint && <span className="v-field-hint">{hint}</span>}
    </label>
  );
}
function TextInput(props) { return <input className="v-input" {...props} />; }
function TextArea(props) { return <textarea className="v-input v-textarea" {...props} />; }

/* ---------- Segmented control ---------- */
function Segmented({ options, value, onChange }) {
  return (
    <div className="v-seg" role="tablist">
      {options.map(o => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          className={"v-seg-opt" + (value === o.value ? " is-active" : "")}
          onClick={() => onChange(o.value)}
        >{o.label}</button>
      ))}
    </div>
  );
}

/* ---------- Issue card (list row) ---------- */
function IssueCard({ issue, onClick }) {
  return (
    <button className="v-issue" onClick={onClick}>
      <span className={`v-issue-icon v-issue-icon-${issue.status === "resolvido" ? "done" : "open"}`}>
        <Icon name={issue.status === "resolvido" ? "check-check" : issue.icon || "wrench"} size={18} />
      </span>
      <span className="v-issue-body">
        <span className="v-issue-top">
          <span className="v-issue-title">{issue.title}</span>
          {issue.priority === "urgente" && issue.status !== "resolvido" && <Priority level="urgente" />}
        </span>
        <span className="v-issue-loc">{issue.location} · {issue.ago}</span>
        <span className="v-issue-foot">
          <StatusPill status={issue.status} sub={issue.followUp} />
        </span>
      </span>
      <Icon name="chevron-right" size={18} className="v-issue-chev" />
    </button>
  );
}

/* ---------- Timeline (issue progress) ---------- */
function Timeline({ steps }) {
  return (
    <ol className="v-timeline">
      {steps.map((st, i) => (
        <li key={i} className={`v-tl-item v-tl-${st.state}`}>
          <span className="v-tl-marker">
            {st.state === "done"
              ? <Icon name="check" size={13} stroke={2.5} />
              : st.state === "active"
                ? <span className="v-tl-pulse" />
                : null}
          </span>
          <span className="v-tl-content">
            <span className="v-tl-label">{st.label}</span>
            {st.meta && <span className="v-tl-meta">{st.meta}</span>}
            {st.note && <span className="v-tl-note">{st.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Formal email sheet (serif, institutional) ---------- */
function EmailSheet({ email }) {
  return (
    <div className="v-email">
      <div className="v-email-head">
        <div className="v-email-meta"><span className="v-email-k">Para</span> {email.to}</div>
        <div className="v-email-meta"><span className="v-email-k">Assunto</span> {email.subject}</div>
      </div>
      <div className="v-email-body">
        {email.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>
    </div>
  );
}

Object.assign(window, {
  Icon, useLucide, Button, StatusPill, Priority, Avatar,
  Field, TextInput, TextArea, Segmented, IssueCard, Timeline, EmailSheet, STATUS,
});
