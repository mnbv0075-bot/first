"use client";

import { useTransition } from "react";
import type { ActionResult } from "@/lib/form";

export function DeleteButton({
  id,
  label,
  text = "삭제",
  danger = false,
  action,
}: {
  id: string;
  label: string;
  text?: string;
  danger?: boolean;
  action: (id: string) => ActionResult | Promise<ActionResult>;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={danger ? "danger" : "text"}
      aria-label={`${label} ${text}`}
      disabled={pending}
      onClick={() => {
        if (!confirm(`${label}을(를) 삭제할까요? 되돌릴 수 없습니다.`)) return;
        startTransition(async () => {
          try {
            const result = await action(id);
            if (!result.ok) alert(result.message);
          } catch {
            alert("삭제하지 못했습니다. 다시 시도해 주세요.");
          }
        });
      }}
    >
      {text}
    </button>
  );
}
