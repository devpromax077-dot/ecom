"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";
import { savePageAction, savePostAction, setMessageStatusAction } from "@/server/actions/content";
import type { MessageRow, PageFormValues, PostFormValues } from "@/server/queries/admin-content";

type Outcome =
  | { kind: "none" }
  | { kind: "saved" }
  | { kind: "error"; message: string; fieldErrors: Record<string, string> };

function Summary({ outcome }: { outcome: Outcome }) {
  if (outcome.kind === "saved") {
    return (
      <p role="status" className="bg-petal rounded-control text-ink px-4 py-3 font-semibold">
        Changes saved.
      </p>
    );
  }
  if (outcome.kind !== "error") return null;
  const entries = Object.entries(outcome.fieldErrors);
  return (
    <div role="alert" className="border-danger rounded-card border bg-white p-4">
      <p className="text-danger font-semibold">{outcome.message}</p>
      {entries.length > 0 ? (
        <ul className="text-ink mt-2 list-disc pl-5 text-sm">
          {entries.map(([key, message]) => (
            <li key={key}>{message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function PostForm({
  mode,
  initial,
  categories,
}: {
  mode: "create" | "edit";
  initial: PostFormValues;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [pending, startTransition] = useTransition();
  const fieldErrors = outcome.kind === "error" ? outcome.fieldErrors : {};

  function set<K extends keyof PostFormValues>(key: K, value: PostFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ kind: "none" });
    const payload = {
      title: values.title,
      slug: values.slug,
      excerpt: values.excerpt,
      body: values.body,
      categoryId: values.categoryId || null,
      status: values.status,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
    };
    startTransition(async () => {
      const result = await savePostAction(payload, mode === "edit" ? initial.id : null);
      if (!result.ok) {
        return setOutcome({
          kind: "error",
          message: result.message,
          fieldErrors: result.fieldErrors,
        });
      }
      if (mode === "create") return router.replace(`/admin/blog/${result.id}`);
      setOutcome({ kind: "saved" });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Link
        href="/admin/blog"
        className="text-primary text-sm font-semibold underline underline-offset-4"
      >
        Back to articles
      </Link>
      <h1 className="text-ink font-display text-3xl">
        {mode === "create" ? "New article" : values.title || "Edit article"}
      </h1>
      <Summary outcome={outcome} />
      <div className="rounded-card border-divider grid gap-5 border bg-white p-6">
        <Field id="title" label="Title" error={fieldErrors.title}>
          <input
            id="title"
            className={inputClass}
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field
            id="slug"
            label="Web address (slug)"
            error={fieldErrors.slug}
            hint="Lowercase words joined by hyphens."
          >
            <input
              id="slug"
              className={inputClass}
              value={values.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </Field>
          <Field id="categoryId" label="Category" error={fieldErrors.categoryId}>
            <select
              id="categoryId"
              className={selectClass}
              value={values.categoryId}
              onChange={(e) => set("categoryId", e.target.value)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="status"
            label="Status"
            error={fieldErrors.status}
            hint={
              values.publishedAt
                ? `First published ${new Date(values.publishedAt).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi" })}.`
                : "Drafts stay hidden from the store."
            }
          >
            <select
              id="status"
              className={selectClass}
              value={values.status}
              onChange={(e) =>
                set("status", e.target.value === "published" ? "published" : "draft")
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </Field>
        </div>
        <Field
          id="excerpt"
          label="Summary"
          error={fieldErrors.excerpt}
          hint="Shown on cards and in search results. Up to 300 characters."
        >
          <textarea
            id="excerpt"
            className={textareaClass}
            rows={2}
            maxLength={300}
            value={values.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
          />
        </Field>
        <Field
          id="body"
          label="Article"
          error={fieldErrors.body}
          hint="Blank line between paragraphs. ## for a heading, ### for a smaller heading, - for a list item, **bold**, and [link text](/shop) for links. Plain HTML is not supported."
        >
          <textarea
            id="body"
            className={`${textareaClass} font-mono text-sm`}
            rows={18}
            value={values.body}
            onChange={(e) => set("body", e.target.value)}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="seoTitle"
            label="Search title"
            error={fieldErrors.seoTitle}
            hint="Leave blank to use the title."
          >
            <input
              id="seoTitle"
              className={inputClass}
              maxLength={70}
              value={values.seoTitle}
              onChange={(e) => set("seoTitle", e.target.value)}
            />
          </Field>
          <Field
            id="seoDescription"
            label="Search description"
            error={fieldErrors.seoDescription}
            hint="Leave blank to use the summary."
          >
            <textarea
              id="seoDescription"
              className={textareaClass}
              rows={2}
              maxLength={180}
              value={values.seoDescription}
              onChange={(e) => set("seoDescription", e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save article"}
        </Button>
      </div>
    </form>
  );
}

export function PageForm({ initial }: { initial: PageFormValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [pending, startTransition] = useTransition();
  const fieldErrors = outcome.kind === "error" ? outcome.fieldErrors : {};

  function set<K extends keyof PageFormValues>(key: K, value: PageFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ kind: "none" });
    const payload = {
      title: values.title,
      slug: values.slug,
      body: values.body,
      published: values.published,
      isTemplate: values.isTemplate,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
    };
    startTransition(async () => {
      const result = await savePageAction(payload, initial.id);
      if (!result.ok) {
        return setOutcome({
          kind: "error",
          message: result.message,
          fieldErrors: result.fieldErrors,
        });
      }
      setOutcome({ kind: "saved" });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Link
        href="/admin/pages"
        className="text-primary text-sm font-semibold underline underline-offset-4"
      >
        Back to pages
      </Link>
      <h1 className="text-ink font-display text-3xl">{values.title || "Edit page"}</h1>
      <Summary outcome={outcome} />
      <div className="rounded-card border-divider grid gap-5 border bg-white p-6">
        <Field id="title" label="Title" error={fieldErrors.title}>
          <input
            id="title"
            className={inputClass}
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </Field>
        <Field
          id="slug"
          label="Web address"
          hint="Fixed once the page exists, so links keep working."
        >
          <input
            id="slug"
            className={`${inputClass} bg-surface`}
            value={`/${values.slug}`}
            readOnly
          />
        </Field>
        <Field
          id="body"
          label="Content"
          error={fieldErrors.body}
          hint="Same formatting as articles: ## headings, - lists, **bold** and [links](/shop). Plain HTML is not supported."
        >
          <textarea
            id="body"
            className={`${textareaClass} font-mono text-sm`}
            rows={20}
            value={values.body}
            onChange={(e) => set("body", e.target.value)}
          />
        </Field>
        <div className="grid gap-4">
          <label className="text-ink flex items-center gap-3 font-semibold">
            <input
              type="checkbox"
              className="accent-primary size-5"
              checked={values.published}
              onChange={(e) => set("published", e.target.checked)}
            />
            Published on the store
          </label>
          <label className="text-ink flex items-start gap-3">
            <input
              type="checkbox"
              className="accent-primary mt-1 size-5"
              checked={values.isTemplate}
              onChange={(e) => set("isTemplate", e.target.checked)}
            />
            <span>
              <span className="font-semibold">Needs legal review</span>
              <span className="text-muted block text-sm">
                Use this for placeholder policy text. Shoppers see the page as normal; the flag only
                reminds editors to review it.
              </span>
            </span>
          </label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="seoTitle"
            label="Search title"
            error={fieldErrors.seoTitle}
            hint="Leave blank to use the title."
          >
            <input
              id="seoTitle"
              className={inputClass}
              maxLength={70}
              value={values.seoTitle}
              onChange={(e) => set("seoTitle", e.target.value)}
            />
          </Field>
          <Field id="seoDescription" label="Search description" error={fieldErrors.seoDescription}>
            <textarea
              id="seoDescription"
              className={textareaClass}
              rows={2}
              maxLength={180}
              value={values.seoDescription}
              onChange={(e) => set("seoDescription", e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save page"}
        </Button>
      </div>
    </form>
  );
}

export function MessageStatusButton({
  id,
  status,
  name,
}: {
  id: string;
  status: MessageRow["status"];
  name: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const next = status === "new" ? "handled" : "new";
  return (
    <div className="grid justify-items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await setMessageStatusAction(id, next);
            if (!result.ok) return setError(result.message);
            router.refresh();
          });
        }}
        className="text-primary inline-flex min-h-11 items-center font-semibold underline underline-offset-4 disabled:opacity-60"
      >
        {status === "new" ? "Mark handled" : "Mark as new"}
        <span className="sr-only"> from {name}</span>
      </button>
      {error ? (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}
