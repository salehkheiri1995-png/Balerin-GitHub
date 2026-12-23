"use client";
import { emailDefault, emailProblem } from "../../email-template";
import { useRef, useState } from "react";
import {
  definitions,
  examples,
  labels,
  problem,
  render,
  type SmsEvent,
  type Template,
  type Token,
} from "../../sms-templates";
export default function SmsEditor({
  event,
  initial,
  email = false,
}: {
  event: SmsEvent;
  initial: Template & { subject?: string };
  email?: boolean;
}) {
  const [subject, setSubject] = useState(initial.subject || "");
  const max = email ? 5000 : 480;
  const def = definitions[event],
    area = useRef<HTMLTextAreaElement>(null);
  const [text, write] = useState(initial.text),
    [enabled, toggle] = useState(initial.enabled),
    [saved, update] = useState(initial),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const error = email
      ? emailProblem(event, subject, text)
      : problem(event, text),
    dirty =
      subject !== (saved.subject || "") ||
      text !== saved.text ||
      enabled !== saved.enabled;
  function change(s: string) {
    write(s);
    setStatus("");
  }
  function insert(token: Token) {
    const el = area.current!;
    const before = text.slice(0, el.selectionStart) + "{" + token + "}";
    change(before + text.slice(el.selectionEnd));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(before.length, before.length);
    });
  }
  return (
    <form
      className="sms-editor"
      id={(email ? "email-" : "sms-") + event}
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        if (error || busy || !dirty) return;
        setBusy(true);
        setStatus("");
        try {
          const r = await fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              op: email ? "mailTemplate" : "smsTemplate",
              subject,
              id: event,
              text,
              enabled,
            }),
          });
          if (!r.ok) throw Error();
          update({ enabled, text: text.trim(), subject: subject.trim() });
          setSubject(subject.trim());
          write(text.trim());
          setStatus("ذخیره شد");
        } catch {
          setStatus("ذخیره نشد. دوباره تلاش کنید.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        <div className="sms-head">
          <h3>{def.title}</h3>
          <label>
            <input
              type="checkbox"
              role="switch"
              aria-label={"فعال‌سازی " + def.title}
              checked={enabled}
              onChange={(e) => {
                toggle(e.target.checked);
                setStatus("");
              }}
            />
            {enabled ? "فعال" : "غیرفعال"}
          </label>
        </div>
        {event === "login" && !enabled && (
          <p role="alert">
            {email
              ? "ورود با ایمیل متوقف می‌شود. پیش از ذخیره، ورود پیامکی را بررسی کنید."
              : "ورود با موبایل متوقف می‌شود. پیش از ذخیره، ورود با ایمیل را بررسی کنید."}
          </p>
        )}
        {email && (
          <label>
            موضوع ایمیل
            <input
              type="text"
              value={subject}
              maxLength={150}
              onChange={(e) => {
                setSubject(e.target.value);
                setStatus("");
              }}
            />
          </label>
        )}
        <textarea
          ref={area}
          aria-label={(email ? "متن ایمیل " : "متن پیامک ") + def.title}
          value={text}
          rows={email ? 7 : 3}
          maxLength={max}
          onChange={(e) => change(e.target.value)}
        />
        <div className="sms-tokens">
          {def.fields.map((f) => (
            <button key={f} type="button" onClick={() => insert(f)}>
              + {labels[f]}
            </button>
          ))}
          <small>
            {text.length.toLocaleString("fa-IR")} /{" "}
            {max.toLocaleString("fa-IR")}
          </small>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <div className="sms-sample">
            <small>پیش‌نمایش با اطلاعات نمونه</small>
            {email && (
              <div>
                <strong>{subject}</strong>
              </div>
            )}
            <div>{render(text, examples)}</div>
          </div>
        )}
        <div className="sms-foot">
          <button className="primary" disabled={!dirty || !!error}>
            {busy ? "در حال ذخیره…" : "ذخیره " + def.title}
          </button>
          <button
            type="button"
            onClick={() => {
              if (email) {
                const v = emailDefault(event);
                setSubject(v.subject);
                change(v.text);
              } else change(def.text);
            }}
          >
            متن پیش‌فرض
          </button>
          <small role="status">{status || (dirty ? "ذخیره نشده" : "")}</small>
        </div>
      </fieldset>
    </form>
  );
}
