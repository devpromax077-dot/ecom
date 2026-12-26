export type OrderErrorCode =
  | "EMPTY_CART"
  | "TOO_MANY_LINES"
  | "INVALID_QUANTITY"
  | "PRODUCT_UNAVAILABLE"
  | "INVALID_VARIANT"
  | "INVALID_BUNDLE"
  | "OUT_OF_STOCK"
  | "COUPON_INVALID"
  | "INVALID_PHONE"
  | "PRICE_CHANGED"
  | "ORDER_NOT_FOUND"
  | "INVALID_TRANSITION"
  | "SHIPMENT_REQUIRED"
  | "REFUND_INVALID"
  | "CONFLICT";

export class OrderError extends Error {
  readonly code: OrderErrorCode;
  readonly details: Record<string, unknown>;

  constructor(code: OrderErrorCode, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = "OrderError";
    this.code = code;
    this.details = details;
  }
}
