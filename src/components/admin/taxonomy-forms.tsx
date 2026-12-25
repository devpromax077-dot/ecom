"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, selectClass, textareaClass } from "@/components/ui/field";
import { COLLECTION_KIND_OPTIONS } from "@/lib/admin-defaults";
import {
  saveCategoryAction,
  saveCollectionAction,
  type ActionFailure,
} from "@/server/actions/catalog";
import type { CategoryFormValues, CollectionFormValues } from "@/server/queries/catalog";
import { ImageUploader } from "./image-uploader";

type Outcome = { kind: "none" } | { kind: "saved" } | { kind: "error"; failure: ActionFailure };

function Summary({ outcome }: { outcome: Outcome }) {
  if (outcome.kind === "saved") {
    return (
      <p role="status" className="bg-petal rounded-control text-ink px-4 py-3 font-semibold">
        Changes saved.
      </p>
    );
  }
  if (outcome.kind !== "error") return null;
  const entries = Object.entries(outcome.failure.fieldErrors);
  return (
    <div role="alert" className="border-danger rounded-card border bg-white p-4">
      <p className="text-danger font-semibold">{outcome.failure.message}</p>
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

export function CategoryForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial: CategoryFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [pending, startTransition] = useTransition();
  const fieldError = outcome.kind === "error" ? outcome.failure.fieldErrors : {};

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ kind: "none" });
    const payload = {
      name: values.name,
      slug: values.slug,
      order: Number(values.order) || 0,
      image: values.image,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
    };
    startTransition(async () => {
      const result = await saveCategoryAction(payload, mode === "edit" ? initial.id : null);
      if (!result.ok) return setOutcome({ kind: "error", failure: result });
      if (mode === "create") return router.replace(`/admin/categories/${result.data.id}`);
      setOutcome({ kind: "saved" });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Link
        href="/admin/categories"
        className="text-primary text-sm font-semibold underline underline-offset-4"
      >
        Back to categories
      </Link>
      <h1 className="text-ink font-display text-3xl">
        {mode === "create" ? "New category" : values.name}
      </h1>
      <Summary outcome={outcome} />
      <div className="rounded-card border-divider grid gap-5 border bg-white p-6">
        <Field id="name" label="Name" error={fieldError.name}>
          <input
            id="name"
            className={inputClass}
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="slug"
            label="Web address (slug)"
            error={fieldError.slug}
            hint="Keeps its value when the name changes."
          >
            <input
              id="slug"
              className={inputClass}
              value={values.slug}
              onChange={(e) => setValues({ ...values, slug: e.target.value })}
            />
          </Field>
          <Field
            id="order"
            label="Display order"
            error={fieldError.order}
            hint="Lower numbers come first."
          >
            <input
              id="order"
              inputMode="numeric"
              className={inputClass}
              value={String(values.order)}
              onChange={(e) => setValues({ ...values, order: Number(e.target.value) || 0 })}
            />
          </Field>
        </div>
        <ImageUploader
          label="Category image"
          images={values.image ? [values.image] : []}
          onChange={(images) => setValues({ ...values, image: images[0] ?? null })}
          max={1}
          error={fieldError.image}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="seoTitle" label="Search title" error={fieldError.seoTitle}>
            <input
              id="seoTitle"
              className={inputClass}
              maxLength={70}
              value={values.seoTitle}
              onChange={(e) => setValues({ ...values, seoTitle: e.target.value })}
            />
          </Field>
          <Field id="seoDescription" label="Search description" error={fieldError.seoDescription}>
            <input
              id="seoDescription"
              className={inputClass}
              maxLength={180}
              value={values.seoDescription}
              onChange={(e) => setValues({ ...values, seoDescription: e.target.value })}
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save category"}
        </Button>
      </div>
    </form>
  );
}

export function CollectionForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial: CollectionFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [pending, startTransition] = useTransition();
  const fieldError = outcome.kind === "error" ? outcome.failure.fieldErrors : {};

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOutcome({ kind: "none" });
    startTransition(async () => {
      const result = await saveCollectionAction(
        {
          name: values.name,
          slug: values.slug,
          kind: values.kind,
          rule: values.rule,
          image: values.image,
          description: values.description,
          seoTitle: values.seoTitle,
          seoDescription: values.seoDescription,
        },
        mode === "edit" ? initial.id : null,
      );
      if (!result.ok) return setOutcome({ kind: "error", failure: result });
      if (mode === "create") return router.replace(`/admin/collections/${result.data.id}`);
      setOutcome({ kind: "saved" });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Link
        href="/admin/collections"
        className="text-primary text-sm font-semibold underline underline-offset-4"
      >
        Back to collections
      </Link>
      <h1 className="text-ink font-display text-3xl">
        {mode === "create" ? "New collection" : values.name}
      </h1>
      <Summary outcome={outcome} />
      <div className="rounded-card border-divider grid gap-5 border bg-white p-6">
        <Field id="name" label="Name" error={fieldError.name}>
          <input
            id="name"
            className={inputClass}
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field id="slug" label="Web address (slug)" error={fieldError.slug}>
            <input
              id="slug"
              className={inputClass}
              value={values.slug}
              onChange={(e) => setValues({ ...values, slug: e.target.value })}
            />
          </Field>
          <Field id="kind" label="Kind" error={fieldError.kind}>
            <select
              id="kind"
              className={selectClass}
              value={values.kind}
              onChange={(e) => setValues({ ...values, kind: e.target.value })}
            >
              {COLLECTION_KIND_OPTIONS.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="rule"
            label="Products are"
            error={fieldError.rule}
            hint="Manual: you choose the products."
          >
            <select
              id="rule"
              className={selectClass}
              value={values.rule}
              onChange={(e) => setValues({ ...values, rule: e.target.value })}
            >
              <option value="manual">Added by hand</option>
              <option value="auto">Matched automatically</option>
            </select>
          </Field>
        </div>
        <Field id="description" label="Description" error={fieldError.description}>
          <textarea
            id="description"
            className={textareaClass}
            maxLength={2000}
            value={values.description}
            onChange={(e) => setValues({ ...values, description: e.target.value })}
          />
        </Field>
        <ImageUploader
          label="Collection image"
          images={values.image ? [values.image] : []}
          onChange={(images) => setValues({ ...values, image: images[0] ?? null })}
          max={1}
          error={fieldError.image}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="seoTitle" label="Search title" error={fieldError.seoTitle}>
            <input
              id="seoTitle"
              className={inputClass}
              maxLength={70}
              value={values.seoTitle}
              onChange={(e) => setValues({ ...values, seoTitle: e.target.value })}
            />
          </Field>
          <Field id="seoDescription" label="Search description" error={fieldError.seoDescription}>
            <input
              id="seoDescription"
              className={inputClass}
              maxLength={180}
              value={values.seoDescription}
              onChange={(e) => setValues({ ...values, seoDescription: e.target.value })}
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save collection"}
        </Button>
      </div>
    </form>
  );
}
