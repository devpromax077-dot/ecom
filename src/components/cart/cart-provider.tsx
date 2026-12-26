"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { authClient } from "@/lib/auth-client";
import { clampQuantity, lineKey, mergeLines, type CartLine } from "@/lib/cart-rules";
import { cartLinesSchema } from "@/validation/checkout";
import { loadCartAction, mergeCartAction, saveCartAction } from "@/server/actions/cart";

const STORAGE_KEY = "lumera-cart";
const CHANGE_EVENT = "lumera-cart-change";
const SAVE_DELAY_MS = 500;

/**
 * `owner` is the signed-in buyer whose saved cart these lines mirror, or null for a guest cart.
 * Only a guest cart is merged at sign-in; a signed-in cart is re-read from the server.
 */
type StoredCart = { owner: string | null; lines: CartLine[]; couponCode: string };

export type CartContextValue = {
  /** False until the browser has been read, so server and client markup agree first. */
  ready: boolean;
  lines: CartLine[];
  couponCode: string;
  count: number;
  add: (line: CartLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  setCouponCode: (code: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const EMPTY: StoredCart = { owner: null, lines: [], couponCode: "" };

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseStored(raw: string | null): StoredCart {
  if (!raw) return EMPTY;
  try {
    const record = (JSON.parse(raw) ?? {}) as {
      owner?: unknown;
      lines?: unknown;
      couponCode?: unknown;
    };
    const lines = cartLinesSchema.safeParse(record.lines);
    return {
      owner: typeof record.owner === "string" ? record.owner : null,
      lines: lines.success
        ? lines.data.map((line) => ({
            productId: line.productId,
            variantSku: line.variantSku ?? null,
            quantity: line.quantity,
          }))
        : [],
      couponCode: typeof record.couponCode === "string" ? record.couponCode.slice(0, 32) : "",
    };
  } catch {
    return EMPTY;
  }
}

function writeStored(next: StoredCart): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; the cart still works for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribeToCart(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

const noSubscribe = () => () => {};
const mountedOnClient = () => true;
const mountedOnServer = () => false;
const noRaw = () => null;

/** Guest carts live in the browser. Signed-in carts are saved on the account and follow the buyer. */
export function CartProvider({ children }: { children: ReactNode }) {
  const ready = useSyncExternalStore(noSubscribe, mountedOnClient, mountedOnServer);
  const raw = useSyncExternalStore(subscribeToCart, readRaw, noRaw);
  const stored = useMemo(() => (ready ? parseStored(raw) : EMPTY), [ready, raw]);

  const syncedUser = useRef<string | null>(null);
  const loadingUser = useRef<string | null>(null);

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user.id ?? null;

  // Signed in: a guest cart is merged into the saved one; otherwise the saved cart is loaded.
  // Signed out: this browser's cart is cleared. The in-flight guard stops StrictMode's second
  // effect run from merging twice.
  useEffect(() => {
    if (!ready || sessionPending) return;
    if (!userId) {
      if (syncedUser.current) {
        syncedUser.current = null;
        writeStored(EMPTY);
      }
      return;
    }
    if (syncedUser.current === userId || loadingUser.current === userId) return;
    loadingUser.current = userId;

    const local = parseStored(readRaw());
    const isGuestCart = local.owner === null && local.lines.length > 0;
    const request = isGuestCart ? mergeCartAction(local.lines) : loadCartAction();
    void request.then((result) => {
      loadingUser.current = null;
      if (!result.ok) return;
      syncedUser.current = userId;
      writeStored({
        owner: userId,
        lines: result.lines,
        couponCode: parseStored(readRaw()).couponCode,
      });
    });
  }, [ready, sessionPending, userId]);

  // Signed-in buyers: save changes after a short pause, once the cart has been loaded.
  const lines = stored.lines;
  useEffect(() => {
    if (!ready || !userId) return;
    const timer = window.setTimeout(() => {
      if (syncedUser.current === userId) void saveCartAction(lines);
    }, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [lines, ready, userId]);

  const add = useCallback((line: CartLine) => {
    const current = parseStored(readRaw());
    const next = mergeLines(current.lines, [{ ...line, quantity: clampQuantity(line.quantity) }]);
    writeStored({ ...current, lines: next });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    const current = parseStored(readRaw());
    const next = current.lines.map((line) =>
      lineKey(line) === key ? { ...line, quantity: clampQuantity(quantity) } : line,
    );
    writeStored({ ...current, lines: next });
  }, []);

  const remove = useCallback((key: string) => {
    const current = parseStored(readRaw());
    writeStored({ ...current, lines: current.lines.filter((line) => lineKey(line) !== key) });
  }, []);

  const setCouponCode = useCallback((code: string) => {
    const current = parseStored(readRaw());
    writeStored({ ...current, couponCode: code.trim().toUpperCase().slice(0, 32) });
  }, []);

  const clear = useCallback(() => {
    const current = parseStored(readRaw());
    writeStored({ ...EMPTY, owner: current.owner });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      ready,
      lines: stored.lines,
      couponCode: stored.couponCode,
      count: stored.lines.reduce((total, line) => total + line.quantity, 0),
      add,
      setQuantity,
      remove,
      setCouponCode,
      clear,
    }),
    [ready, stored, add, setQuantity, remove, setCouponCode, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider.");
  return value;
}
