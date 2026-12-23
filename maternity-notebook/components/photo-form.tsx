"use client";

import { ActionForm } from "./action-form";
import { isDate, text, type ActionResult } from "@/lib/form";
import { addPhoto } from "@/lib/photos";
import { todayInKorea } from "@/lib/pregnancy";

const MAX_SIZE = 1600;

// 사진을 줄여 JPEG 로 바꾼다. 이 과정에서 촬영 위치 같은 숨은 정보도 사라진다.
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIZE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("변환 실패"))), "image/jpeg", 0.85),
  );
}

export function PhotoForm({ onSaved }: { onSaved: () => void }) {
  const today = todayInKorea();

  async function save(formData: FormData): Promise<ActionResult> {
    const file = formData.get("file");
    const takenAt = text(formData, "takenAt");
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "사진을 선택해 주세요." };
    if (!isDate(takenAt)) return { ok: false, message: "찍은 날짜를 입력해 주세요." };

    let blob: Blob;
    try {
      blob = await shrink(file);
    } catch {
      return { ok: false, message: "이 사진은 열 수 없습니다. JPG, PNG, WebP 파일을 사용해 주세요." };
    }
    try {
      await addPhoto({
        id: crypto.randomUUID(), type: text(formData, "type"), takenAt, memo: text(formData, "memo"), blob,
      });
    } catch {
      return { ok: false, message: "사진을 저장하지 못했습니다. 브라우저의 저장 공간을 확인해 주세요." };
    }
    onSaved();
    return { ok: true, message: "사진을 저장했습니다." };
  }

  return (
    <ActionForm action={save} submitLabel="사진 저장">
      <label>
        사진
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp" required />
      </label>
      <div className="row">
        <label>
          종류
          <select name="type">
            <option value="ultrasound">초음파</option>
            <option value="belly">배 사진</option>
            <option value="result">검진 결과지</option>
          </select>
        </label>
        <label>
          찍은 날짜
          <input type="date" name="takenAt" defaultValue={today} max={today} required />
        </label>
      </div>
      <label>
        메모 (선택)
        <input name="memo" maxLength={300} />
      </label>
    </ActionForm>
  );
}
