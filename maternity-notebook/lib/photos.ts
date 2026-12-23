// 사진은 용량이 크므로 브라우저의 IndexedDB 에 저장한다.
export type Photo = { id: string; type: string; takenAt: string; memo: string; blob: Blob };

const STORE = "photos";

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("maternity-notebook", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => { db.close(); resolve(request.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  });
}

export const listPhotos = () => run<Photo[]>("readonly", (store) => store.getAll());
export const addPhoto = (photo: Photo) => run("readwrite", (store) => store.add(photo));
export const deletePhoto = (id: string) => run("readwrite", (store) => store.delete(id));
export const clearPhotos = () => run("readwrite", (store) => store.clear());
