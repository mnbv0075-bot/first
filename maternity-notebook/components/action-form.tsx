"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/form";

// 저장에 성공하면 입력칸을 비우고, 실패하면 입력한 내용을 그대로 둔다.
export function ActionForm({
  action,
  submitLabel,
  resetOnSuccess = true,
  children,
}: {
  action: (formData: FormData) => ActionResult | Promise<ActionResult>;
  submitLabel: string;
  resetOnSuccess?: boolean;
  children: ReactNode;
}) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const formData = new FormData(form);
        startTransition(async () => {
          try {
            const next = await action(formData);
            setResult(next);
            if (next.ok && resetOnSuccess) form.reset();
          } catch {
            setResult({ ok: false, message: "처리하지 못했습니다. 다시 시도해 주세요." });
          }
        });
      }}
    >
      {children}
      <button disabled={pending}>{pending ? "처리 중…" : submitLabel}</button>
      <p role="status" className={result?.ok ? "success" : "error"} hidden={!result}>
        {result?.message}
      </p>
    </form>
  );
}
