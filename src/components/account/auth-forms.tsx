"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

/** Sign-in for shoppers. The cart provider merges any guest cart once the session starts. */
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setError(null);
    startTransition(async () => {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setError("Those details do not match an account. Check your email and password.");
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <Field id="email" label="Email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </Field>
      <Field id="password" label="Password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-muted text-sm">
        New here?{" "}
        <Link href="/register" className="text-primary font-semibold underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}

/** Account creation. Accounts are always customer accounts; admins are created by script only. */
export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const errors: Record<string, string> = {};
    if (name.length < 2) errors.name = "Enter your name.";
    if (!email.includes("@")) errors.email = "Enter a valid email address.";
    if (password.length < 8) errors.password = "Use at least 8 characters.";
    setFieldError(errors);
    setError(null);
    if (Object.keys(errors).length > 0) return;

    startTransition(async () => {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(
          result.error.status === 422
            ? "An account with this email already exists. Sign in instead."
            : (result.error.message ?? "We could not create your account. Try again."),
        );
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <Field id="name" label="Full name" error={fieldError.name}>
        <input id="name" name="name" autoComplete="name" required className={inputClass} />
      </Field>
      <Field id="email" label="Email" error={fieldError.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </Field>
      <Field
        id="password"
        label="Password"
        error={fieldError.password}
        hint="At least 8 characters"
      >
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className={inputClass}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-muted text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-semibold underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
