// A form field with real-time feedback. The live site has no form (contact is
// a mailto and a copy button), so this is reusable and demonstrated in
// lab.html.
//
// Feedback follows "reward early, correct late":
//   - The check appears as soon as a value is valid, even mid-typing.
//   - An error appears only after the field is left (or the form is sent),
//     then updates live, so it clears the moment the value is fixed.
// Errors are words, linked to the input with aria-describedby and read out
// through a polite live region; colour and the icon only reinforce them.

import React, { useCallback, useState } from "react";

/**
 * Field state with the validate-on-blur-then-live rule. `validate(value)`
 * returns an error message, or null when the value is fine.
 */
export function useFieldState(validate, initial = "") {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const message = validate(value);

  let status = "idle";
  if (message && touched) status = "invalid";
  else if (!message && value !== "") status = "valid";

  const reset = useCallback(() => {
    setValue(initial);
    setTouched(false);
  }, [initial]);

  return {
    value,
    message,
    status,
    touch: () => setTouched(true),
    reset,
    bind: {
      value,
      onChange: (e) => setValue(e.target.value),
      onBlur: () => setTouched(true),
    },
  };
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
      <path d="M2.5 7.5 5.5 10.5 11.5 3.5" />
    </svg>
  );
}

function Alert() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
      <circle cx="7" cy="7" r="5.6" />
      <path d="M7 4.2v3.6M7 9.6v.4" />
    </svg>
  );
}

const NEAR_LIMIT = 0.9;

export function Field({ id, label, hint, field, multiline = false, maxLength, type = "text", autoComplete, boxRef }) {
  const { value, status, message, bind } = field;
  const Tag = multiline ? "textarea" : "input";
  const msgId = `${id}-msg`;
  const countId = `${id}-count`;
  const near = maxLength && value.length >= maxLength * NEAR_LIMIT;
  const text = status === "invalid" ? message : hint;

  return (
    <div className="field" data-status={status}>
      <label htmlFor={id} className="lbl field__label">{label}</label>
      <div className="field__box" ref={boxRef}>
        <Tag
          id={id}
          className="field__input"
          type={multiline ? undefined : type}
          rows={multiline ? 4 : undefined}
          maxLength={maxLength}
          autoComplete={autoComplete}
          aria-invalid={status === "invalid"}
          aria-describedby={[text ? msgId : null, maxLength ? countId : null].filter(Boolean).join(" ") || undefined}
          {...bind}
        />
        <span className="field__icon" key={status} aria-hidden="true">
          {status === "valid" && <Check />}
          {status === "invalid" && <Alert />}
        </span>
      </div>
      <div className="field__foot">
        <div className="field__live" aria-live="polite">
          {text && (
            <p id={msgId} className="field__msg" key={status === "invalid" ? message : "hint"}>
              {text}
            </p>
          )}
        </div>
        {maxLength && (
          <span id={countId} className="field__count mono" data-near={near || undefined}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

export function FieldStyles() {
  return (
    <style>{`
      .field { display: grid; gap: var(--s-2); min-width: 0; }
      .field__box { position: relative; }
      .field__input {
        display: block;
        width: 100%;
        min-height: var(--control-h);
        padding: var(--s-3) calc(var(--s-4) + 18px) var(--s-3) var(--s-4);
        border: 1px solid var(--rule-soft);
        background: var(--bg-raised);
        color: var(--ink);
        font: inherit;
        font-size: var(--t-body-s);
        resize: vertical;
        transition: border-color var(--dur-2) var(--ease);
      }
      .field__input:hover { border-color: var(--ink-mute); }
      .field[data-status="valid"] .field__input { border-color: var(--ink-soft); }
      .field[data-status="invalid"] .field__input { border-color: var(--accent); }

      .field__icon {
        position: absolute;
        top: calc(var(--control-h) / 2 - 7px);
        right: var(--s-3);
        display: grid;
        color: var(--ink-soft);
        pointer-events: none;
      }
      .field[data-status="invalid"] .field__icon { color: var(--accent); }
      .field__icon svg { animation: field-pop 160ms var(--ease-out); }
      @keyframes field-pop { from { opacity: 0; transform: scale(0.8); } }

      .field__foot {
        display: flex;
        justify-content: space-between;
        align-items: start;
        gap: var(--s-3);
        min-height: 1.5em;
      }
      .field__live { min-width: 0; }
      .field__msg {
        margin: 0;
        font-size: var(--t-small);
        color: var(--ink-soft);
        overflow-wrap: anywhere;
      }
      .field[data-status="invalid"] .field__msg {
        color: var(--accent);
        animation: field-msg-in 160ms var(--ease-out);
      }
      @keyframes field-msg-in { from { opacity: 0; transform: translateY(-3px); } }

      .field__count { font-size: var(--t-micro); color: var(--ink-soft); white-space: nowrap; }
      .field__count[data-near] { color: var(--accent); }

      @media (prefers-reduced-motion: reduce) {
        .field__icon svg, .field[data-status="invalid"] .field__msg { animation-name: field-fade; }
        @keyframes field-fade { from { opacity: 0; } }
      }
    `}</style>
  );
}
