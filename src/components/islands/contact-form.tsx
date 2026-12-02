"use client";
// The "New issue" form. A POST to the one Server Action, so it works without JS too: the page comes back with the
// action's state (invalid, sent or the email card). Fields are uncontrolled and bound to the state's values through
// defaultValue, so React's reset after each action puts back what was typed. Nothing typed ever goes into a URL; the
// Home composer's draft arrives through sessionStorage (draft.ts).
import { useActionState, useEffect, useRef, useState } from "react";
import { sendNote } from "@/app/contact/actions";
import { LIMITS, mailtoHref } from "@/lib/contact";
import type { Field, FieldError, NoteState, NoteValues } from "@/lib/contact";
import { readDraft, saveDraft } from "@/lib/draft";
import { pageFor } from "@/lib/routes";
import { storeFor } from "@/lib/storage";
import { Octicon } from "@/components/shell/icons";

const INITIAL: NoteState = { status: "idle" };
const EMPTY: NoteValues = {
  title: "",
  body: "",
  name: "",
  email: "",
  label: "hello",
};

const fmt = (n: number) => n.toLocaleString("en-IN");

function errorText(field: Field, error: FieldError): string {
  if (field === "label") return "Pick one of the topics.";
  if (field === "email")
    return error === "missing"
      ? "Add an email address to reply to."
      : error === "long"
        ? "That email address is too long."
        : "That email address doesn't look right.";
  const limit = LIMITS[field];
  const what = { title: "a title", body: "a message", name: "your name" }[
    field
  ];
  if (error === "missing") return `Add ${what}.`;
  if (error === "short")
    return `Use at least ${fmt(limit.min)} characters for ${what}.`;
  return `Keep ${what} to ${fmt(limit.max)} characters or fewer.`;
}

export function ContactForm({
  labels,
  mode,
  email,
  copy,
  face,
}: {
  labels: { id: string; name: string; description: string }[];
  mode: "send" | "email";
  email: string;
  copy: { sent: string; fallback: string };
  /** His face crop (a site path), for the reply in the sent view. */
  face: string;
}) {
  const [state, action, pending] = useActionState(sendNote, INITIAL);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState("");
  const [copied, setCopied] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const cardRef = useRef<HTMLHeadingElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);

  const values =
    state.status === "invalid" || state.status === "fallback"
      ? state.values
      : EMPTY;
  const errors = state.status === "invalid" ? state.errors : {};

  // The Home composer's draft fills an empty message once, on arrival.
  useEffect(() => {
    const body = bodyRef.current;
    if (body && !body.value) body.value = readDraft(storeFor("draft").store);
  }, []);

  // After each answer: the first invalid field, the email card or the sent view takes focus.
  useEffect(() => {
    if (state.status === "invalid")
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
    else if (state.status === "fallback") cardRef.current?.focus();
    else if (state.status === "sent") {
      saveDraft(storeFor("draft").store, "");
      sentRef.current?.focus();
    }
  }, [state]);

  if (state.status === "sent")
    return (
      <section className="ct-sent letter" aria-labelledby="ct-sent-h">
        <h2 id="ct-sent-h" className="sec-h" tabIndex={-1} ref={sentRef}>
          Message sent.
        </h2>
        <ol className="ct-timeline">
          <li className="ct-event">
            <Octicon name="check-circle" />
            <span>
              You opened this conversation · <span>just now</span>
            </span>
          </li>
          <li className="ct-reply">
            <span className="face" aria-hidden="true">
              <img src={face} alt="" width={40} height={40} decoding="async" />
            </span>
            <p>{copy.sent}</p>
          </li>
        </ol>
        <p className="ct-next">
          <a className="btn btn-paper" href={pageFor("overview").path}>
            Back to the profile
          </a>
          <a className="btn" href={pageFor("work").path}>
            See the work
          </a>
        </p>
      </section>
    );

  const fieldProps = (field: Exclude<Field, "label">, hint?: string) => {
    const bad = !!errors[field];
    const ids = [hint, bad ? `ct-${field}-err` : undefined].filter(Boolean);
    return {
      id: `ct-${field}`,
      name: field,
      defaultValue: values[field],
      maxLength: LIMITS[field].max,
      "aria-invalid": bad || undefined,
      "aria-describedby": ids.length ? ids.join(" ") : undefined,
    };
  };
  const err = (field: Field) => {
    const e = errors[field];
    return e ? (
      <p className="ct-err" id={`ct-${field}-err`}>
        <Octicon name="x" />
        {errorText(field, e)}
      </p>
    ) : null;
  };

  const copyMessage = async () => {
    const f = formRef.current;
    if (!f) return;
    const get = (n: string) =>
      (f.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? "";
    const text = [get("title"), get("body")].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied");
    } catch {
      bodyRef.current?.select();
      setCopied("Selected: copy it with your keyboard");
    }
  };

  const fallback = state.status === "fallback";
  return (
    <form
      ref={formRef}
      className="letter ct-form"
      action={action}
      noValidate
      aria-labelledby="ct-form-h"
      onSubmit={() => {
        setTab("write");
        setCopied("");
      }}
    >
      <h2 id="ct-form-h" className="vh">
        New message
      </h2>

      {fallback ? (
        <div className="ct-card">
          <h3 tabIndex={-1} ref={cardRef}>
            {mode === "send" ? "That didn't send." : "One more step: email it"}
          </h3>
          <p>{copy.fallback}</p>
          <p className="ct-card-row">
            <a className="btn btn-paper" href={mailtoHref(email)}>
              <Octicon name="mail" />
              Email me
            </a>
            <button
              type="button"
              className="btn"
              data-js-copymsg
              onClick={copyMessage}
            >
              <Octicon name="copy" />
              Copy message
            </button>
            <span className="ct-copied" role="status">
              {copied}
            </span>
          </p>
        </div>
      ) : null}

      <div className="ct-field">
        <label htmlFor="ct-title">Title</label>
        <input className="ct-input" type="text" {...fieldProps("title")} />
        {err("title")}
      </div>

      <fieldset
        className="ct-labels"
        aria-describedby={errors.label ? "ct-label-err" : undefined}
      >
        <legend>What&apos;s this about?</legend>
        <div className="ct-opts">
          {labels.map((l, i) => (
            <label key={l.id} className="ct-opt">
              <input
                className="vh"
                type="radio"
                name="label"
                value={l.id}
                defaultChecked={values.label === l.id}
                aria-invalid={(i === 0 && !!errors.label) || undefined}
              />
              <span className="ct-pill">
                <Octicon name="check" />
                {l.name}
              </span>
              <span className="ct-desc">{l.description}</span>
            </label>
          ))}
        </div>
        {err("label")}
      </fieldset>

      <div className="ct-field">
        <div className="ct-msg-head">
          <label htmlFor="ct-body">Message</label>
          <div
            className="ct-mode"
            data-js-mode
            role="group"
            aria-label="Message view"
          >
            <button
              type="button"
              aria-pressed={tab === "write"}
              onClick={() => setTab("write")}
            >
              Write
            </button>
            <button
              type="button"
              aria-pressed={tab === "preview"}
              onClick={() => {
                setPreview(bodyRef.current?.value.trim() ?? "");
                setTab("preview");
              }}
            >
              Preview
            </button>
          </div>
        </div>
        <textarea
          ref={bodyRef}
          className="ruled"
          rows={8}
          hidden={tab === "preview"}
          {...fieldProps("body")}
        />
        {tab === "preview" ? (
          <div className="ct-preview">
            {preview || (
              <span className="ct-muted">Nothing to preview yet.</span>
            )}
          </div>
        ) : null}
        {err("body")}
      </div>

      <div className="ct-pair">
        <div className="ct-field">
          <label htmlFor="ct-name">Name</label>
          <input
            className="ct-input"
            type="text"
            autoComplete="name"
            {...fieldProps("name")}
          />
          {err("name")}
        </div>
        <div className="ct-field">
          <label htmlFor="ct-email">Email</label>
          <input
            className="ct-input"
            type="email"
            autoComplete="email"
            {...fieldProps("email", "ct-email-hint")}
          />
          <p className="ct-hint" id="ct-email-hint">
            Only used to reply.
          </p>
          {err("email")}
        </div>
      </div>

      {/* The honeypot: off screen, out of the tab order and out of the accessibility tree. */}
      <div className="ct-hp" aria-hidden="true">
        <label htmlFor="ct-website">Website</label>
        <input
          id="ct-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div className="row">
        <button
          className={fallback ? "btn" : "btn btn-paper"}
          type="submit"
          disabled={pending}
        >
          {mode === "send" ? "Send message" : "Continue in email"}
        </button>
      </div>
    </form>
  );
}
