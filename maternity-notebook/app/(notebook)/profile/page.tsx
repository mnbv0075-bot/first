"use client";

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import { readProfile } from "@/lib/form";
import { todayInKorea } from "@/lib/pregnancy";
import { clearAll, update, useData } from "@/lib/store";

const save = (formData: FormData) =>
  update((data) => ({ ...data, profile: readProfile(formData, todayInKorea()) }), "저장했습니다.");

async function clear() {
  const result = await clearAll();
  if (result.ok) location.reload(); // 입력칸에 남은 값까지 비운다
  return result;
}

export default function ProfilePage() {
  const data = useData();
  if (!data) return <Loading />;

  return (
    <>
      <h1>내 정보</h1>
      <section className="card">
        <ActionForm action={save} submitLabel="저장" resetOnSuccess={false}>
          <label>출산 예정일<input type="date" name="dueDate" defaultValue={data.profile?.dueDate} required /></label>
          <label>태명 (선택)<input name="babyName" defaultValue={data.profile?.babyName} maxLength={30} /></label>
        </ActionForm>
      </section>
      <p><Link href="/decorate" className="choice">수첩 꾸미기</Link></p>
      <section className="card">
        <h2>저장 위치</h2>
        <p>
          기록과 사진은 이 기기의 브라우저에만 저장됩니다. 다른 기기에서는 보이지 않고,
          브라우저의 사이트 데이터를 지우면 함께 사라집니다.
        </p>
        <p>여러 사람이 쓰는 컴퓨터라면 사용한 뒤 기록을 지워 주세요.</p>
        <DeleteButton id="" label="모든 기록과 사진" text="모두 지우기" danger action={clear} />
      </section>
    </>
  );
}
