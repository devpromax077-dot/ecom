"use server";

import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { ZodError } from "zod";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/catalog-rules";
import { AuthorizationError, requireAdmin } from "@/server/auth/guards";
import {
  CatalogError,
  createCategory,
  createCollection,
  createProduct,
  setProductStatus,
  updateCategory,
  updateCollection,
  updateProduct,
} from "@/server/services/catalog";
import {
  categoryInputSchema,
  collectionInputSchema,
  productInputSchema,
  type CategoryInput,
  type CollectionInput,
  type ProductInput,
} from "@/validation/catalog";

/**
 * Every action is a public POST endpoint. Each one: checks the admin role, validates its
 * input again, calls a service, and returns a typed result. Errors come back as data.
 */

export type ActionFailure = {
  ok: false;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
  problems: string[];
};

export type ActionResult<T> = { ok: true; data: T } | ActionFailure;

function failure(
  code: string,
  message: string,
  fieldErrors: Record<string, string> = {},
  problems: string[] = [],
): ActionFailure {
  return { ok: false, code, message, fieldErrors, problems };
}

function fieldErrorsFrom(error: ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

async function run<T>(
  parse: () => unknown,
  act: (actorId: string, parsed: unknown) => Promise<T>,
): Promise<ActionResult<T>> {
  let actorId: string;
  try {
    actorId = (await requireAdmin()).id;
  } catch (error) {
    if (error instanceof AuthorizationError) return failure(error.code, error.message);
    throw error;
  }

  try {
    const parsed = parse();
    const data = await act(actorId, parsed);
    // Shoppers see the change on their next request, not after the cache expires.
    updateTag("catalog");
    revalidatePath("/admin", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ZodError) {
      return failure("INVALID_INPUT", "Check the highlighted fields.", fieldErrorsFrom(error));
    }
    if (error instanceof CatalogError) {
      return failure(error.code, error.message, error.fieldErrors, error.problems);
    }
    throw error;
  }
}

export async function saveProductAction(
  raw: unknown,
  productId: string | null,
): Promise<ActionResult<{ id: string }>> {
  return run<{ id: string }>(
    () => productInputSchema.parse(raw) satisfies ProductInput,
    async (actorId, parsed) => {
      const input = parsed as ProductInput;
      if (productId) {
        await updateProduct(productId, input, actorId);
        return { id: productId };
      }
      return { id: (await createProduct(input, actorId)).id };
    },
  );
}

export async function setProductStatusAction(
  productId: string,
  status: string,
): Promise<ActionResult<{ status: ProductStatus }>> {
  return run(
    () => {
      if (!(PRODUCT_STATUSES as readonly string[]).includes(status)) {
        throw new CatalogError("INVALID_REFERENCE", "Unknown status.");
      }
      return status as ProductStatus;
    },
    async (actorId, parsed) => {
      const next = parsed as ProductStatus;
      await setProductStatus(productId, next, actorId);
      return { status: next };
    },
  );
}

export async function saveCategoryAction(
  raw: unknown,
  id: string | null,
): Promise<ActionResult<{ id: string }>> {
  return run<{ id: string }>(
    () => categoryInputSchema.parse(raw) satisfies CategoryInput,
    async (actorId, parsed) => {
      const input = parsed as CategoryInput;
      if (id) {
        await updateCategory(id, input, actorId);
        return { id };
      }
      return { id: await createCategory(input, actorId) };
    },
  );
}

export async function saveCollectionAction(
  raw: unknown,
  id: string | null,
): Promise<ActionResult<{ id: string }>> {
  return run<{ id: string }>(
    () => collectionInputSchema.parse(raw) satisfies CollectionInput,
    async (actorId, parsed) => {
      const input = parsed as CollectionInput;
      if (id) {
        await updateCollection(id, input, actorId);
        return { id };
      }
      return { id: await createCollection(input, actorId) };
    },
  );
}
