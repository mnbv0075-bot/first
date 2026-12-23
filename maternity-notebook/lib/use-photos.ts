"use client";

import { useEffect, useState } from "react";
import { listPhotos, type Photo } from "./photos.ts";

// 사진첩을 최근 사진부터 불러온다. 화면을 떠나면 임시 주소를 정리한다.
export function usePhotos() {
  const [photos, setPhotos] = useState<(Photo & { url: string })[]>([]);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    let urls: string[] = [];
    listPhotos().then(
      (list) => {
        if (!active) return;
        const loaded = list
          .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt))
          .map((photo) => ({ ...photo, url: URL.createObjectURL(photo.blob) }));
        urls = loaded.map((photo) => photo.url);
        setPhotos(loaded);
        setFailed(false);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [version]);

  return { photos, failed, reload: () => setVersion((v) => v + 1) };
}
