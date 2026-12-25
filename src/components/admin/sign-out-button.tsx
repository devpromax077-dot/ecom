"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut();
          router.replace("/admin/sign-in");
          router.refresh();
        })
      }
      className="text-primary rounded-control min-h-11 px-3 text-sm font-semibold underline underline-offset-4 disabled:opacity-50"
    >
      Sign out
    </button>
  );
}
