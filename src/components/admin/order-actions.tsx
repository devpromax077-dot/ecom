"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass, textareaClass } from "@/components/ui/field";
import { formatPKR } from "@/lib/money";
import {
  ADMIN_TARGET_STATUSES,
  nextStatuses,
  ORDER_STATUS_LABEL,
  type AdminTargetStatus,
  type OrderStatus,
} from "@/lib/order-rules";
import { recordRefundAction, transitionOrderAction } from "@/server/actions/admin-orders";

const STEP_LABEL: Record<AdminTargetStatus, string> = {
  confirmed: "Confirm order",
  processing: "Start packing",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  returned: "Mark returned",
  cancelled: "Cancel order",
};

const COURIERS = ["TCS", "Leopards", "M&P", "BlueEx", "Trax", "Call Courier"];

type Props = {
  number: string;
  status: OrderStatus;
  total: number;
  totalRefunded: number;
};

/** The only moves the order lifecycle allows from its current status, as buttons. */
export function OrderActions({ number, status, total, totalRefunded }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<"shipped" | "cancelled" | "refund" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [courier, setCourier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [refundAmount, setRefundAmount] = useState(String(Math.max(0, total - totalRefunded)));
  const [refundReason, setRefundReason] = useState("");

  const targets = nextStatuses(status).filter((target): target is AdminTargetStatus =>
    (ADMIN_TARGET_STATUSES as readonly string[]).includes(target),
  );
  const canRefund = status === "returned";
  const remaining = total - totalRefunded;

  function finish(message?: string) {
    setOpen(null);
    setError(message ?? null);
    setFieldErrors({});
    setNote("");
    router.refresh();
  }

  function fail(message: string, errors: Record<string, string> = {}) {
    setError(message);
    setFieldErrors(errors);
  }

  function move(to: AdminTargetStatus, extra: { courier?: string; trackingNumber?: string } = {}) {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await transitionOrderAction({
        number,
        to,
        note,
        courier: extra.courier ?? null,
        trackingNumber: extra.trackingNumber ?? null,
      });
      if (!result.ok) {
        fail(result.message, result.fieldErrors);
        return;
      }
      finish();
    });
  }

  function onShip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    move("shipped", { courier, trackingNumber });
  }

  function onCancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    move("cancelled");
  }

  function onRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await recordRefundAction({
        number,
        amount: Number(refundAmount),
        reason: refundReason,
      });
      if (!result.ok) {
        fail(result.message, result.fieldErrors);
        return;
      }
      finish(
        result.status === "refunded"
          ? undefined
          : `Recorded. ${formatPKR(remaining - Number(refundAmount))} is still to refund.`,
      );
    });
  }

  const hasActions = targets.length > 0 || canRefund;
  if (!hasActions) {
    return (
      <p className="text-muted text-sm">
        This order is {ORDER_STATUS_LABEL[status].toLowerCase()}. No further changes are needed.
      </p>
    );
  }

  return (
    <div className="grid min-w-0 gap-5">
      <Field
        id="note"
        label="Note for the timeline (optional)"
        hint="Shown to the team, and to the customer on their tracking page."
      >
        <textarea
          id="note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={300}
          className={textareaClass}
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        {targets
          .filter((target) => target !== "shipped" && target !== "cancelled")
          .map((target) => (
            <Button key={target} disabled={pending} onClick={() => move(target)}>
              {STEP_LABEL[target]}
            </Button>
          ))}
        {targets.includes("shipped") ? (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => setOpen(open === "shipped" ? null : "shipped")}
          >
            {STEP_LABEL.shipped}…
          </Button>
        ) : null}
        {targets.includes("cancelled") ? (
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() => setOpen(open === "cancelled" ? null : "cancelled")}
          >
            {STEP_LABEL.cancelled}…
          </Button>
        ) : null}
        {canRefund ? (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => setOpen(open === "refund" ? null : "refund")}
          >
            Record refund…
          </Button>
        ) : null}
      </div>

      {open === "shipped" ? (
        <form
          onSubmit={onShip}
          noValidate
          className="border-line rounded-card grid gap-4 border bg-white p-5"
        >
          <Field id="courier" label="Courier" error={fieldErrors.courier}>
            <input
              id="courier"
              list="couriers"
              value={courier}
              onChange={(event) => setCourier(event.target.value)}
              className={inputClass}
              required
            />
            <datalist id="couriers">
              {COURIERS.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </Field>
          <Field
            id="tracking"
            label="Tracking number (optional)"
            error={fieldErrors.trackingNumber}
          >
            <input
              id="tracking"
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              className={inputClass}
            />
          </Field>
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save shipment"}
            </Button>
          </div>
        </form>
      ) : null}

      {open === "cancelled" ? (
        <form
          onSubmit={onCancel}
          className="border-danger rounded-card grid gap-4 border bg-white p-5"
        >
          <p className="text-ink text-sm">
            Cancelling puts the stock for every item back on sale and cannot be undone. Add a reason
            in the note above before you confirm.
          </p>
          <div>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Cancelling…" : "Cancel and restock"}
            </Button>
          </div>
        </form>
      ) : null}

      {open === "refund" ? (
        <form
          onSubmit={onRefund}
          noValidate
          className="border-line rounded-card grid gap-4 border bg-white p-5"
        >
          <p className="text-muted text-sm">
            Outstanding: {formatPKR(remaining)}. Record the amount you have returned to the
            customer.
          </p>
          <Field id="refund-amount" label="Amount (Rs)" error={fieldErrors.amount}>
            <input
              id="refund-amount"
              type="number"
              inputMode="numeric"
              min={1}
              max={remaining}
              value={refundAmount}
              onChange={(event) => setRefundAmount(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field id="refund-reason" label="Reason" error={fieldErrors.reason}>
            <input
              id="refund-reason"
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Recording…" : "Record refund"}
            </Button>
          </div>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      ) : null}
    </div>
  );
}
