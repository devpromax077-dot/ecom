"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, textareaClass } from "@/components/ui/field";
import { submitContactAction, type ContactResult } from "@/server/actions/contact";

export function ContactForm() {
  const [result, setResult] = useState<ContactResult | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const fieldErrors = result && !result.ok ? result.fieldErrors : {};

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      message: String(data.get("message") ?? ""),
      website: String(data.get("website") ?? ""),
    };
    setResult(null);
    startTransition(async () => {
      const outcome = await submitContactAction(payload);
      setResult(outcome);
      if (outcome.ok) {
        setSent(true);
        form.reset();
      }
    });
  }

  if (sent) {
    return (
      <div role="status" className="border-success rounded-card border bg-white p-8">
        <p className="text-ink font-display text-2xl">Thank you. We have your message.</p>
        <p className="text-muted mt-3">
          We reply by email or phone, using the details you gave us.
        </p>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="text-primary mt-6 font-semibold underline underline-offset-4"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-card grid gap-5 bg-white p-6 shadow-sm sm:p-8"
    >
      <Field id="name" label="Name" error={fieldErrors.name}>
        <input id="name" name="name" autoComplete="name" required className={inputClass} />
      </Field>
      <Field id="email" label="Email" error={fieldErrors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </Field>
      <Field id="phone" label="Mobile number (optional)" error={fieldErrors.phone}>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
      </Field>
      <Field
        id="message"
        label="Message"
        error={fieldErrors.message}
        hint="Tell us about your question or your order number."
      >
        <textarea id="message" name="message" required maxLength={3000} className={textareaClass} />
      </Field>
      {/* Hidden from people; a filled-in value marks the message as automated. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {result && !result.ok && Object.keys(fieldErrors).length === 0 ? (
        <p role="alert" className="text-danger text-sm font-semibold">
          {result.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
