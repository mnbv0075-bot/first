"use client";

import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import { PhotoForm } from "@/components/photo-form";
import { deletePhoto } from "@/lib/photos";
import { formatDate, pregnancyAge } from "@/lib/pregnancy";
import { useData } from "@/lib/store";
import { usePhotos } from "@/lib/use-photos";

const TYPE_LABEL: Record<string, string> = { ultrasound: "초음파", belly: "배 사진", result: "검진 결과지" };

export default function PhotosPage() {
  const data = useData();
  const { photos, failed, reload } = usePhotos();

  if (!data) return <Loading />;
  const { profile } = data;
  const groups = Map.groupBy(photos, (p) =>
    profile ? `${pregnancyAge(profile.dueDate, p.takenAt).weeks}주차` : formatDate(p.takenAt),
  );

  async function remove(id: string) {
    await deletePhoto(id);
    reload();
    return { ok: true, message: "삭제했습니다." };
  }

  return (
    <>
      <h1>사진</h1>
      <section className="card">
        <h2>사진 추가</h2>
        <PhotoForm onSaved={reload} />
      </section>
      {failed && <p className="error" role="alert">사진을 불러오지 못했습니다. 시크릿 모드인지 확인해 주세요.</p>}
      {!failed && photos.length === 0 && <p className="muted">첫 사진을 올리면 주차별로 모아 보여드립니다.</p>}
      {[...groups].map(([title, items]) => (
        <section className="card" key={title}>
          <h2>{title}</h2>
          <div className="album">
            {items.map((p) => {
              const label = `${formatDate(p.takenAt)} ${TYPE_LABEL[p.type]}`;
              return (
                <figure key={p.id}>
                  {/* 브라우저 안의 사진이라 next/image 로 최적화할 수 없다 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.memo || label} />
                  <figcaption>
                    {TYPE_LABEL[p.type]} <span className="muted">{formatDate(p.takenAt)}</span>
                    {p.memo && <p className="memo">{p.memo}</p>}
                    <DeleteButton id={p.id} label={label} action={remove} />
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
