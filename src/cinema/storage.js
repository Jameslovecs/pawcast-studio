import { validateProject, uid } from "./model.js";
export const publicPath = (ref) =>
  (import.meta.env?.BASE_URL || "/") + ref.replace(/^\//, "");
const LIST = "pawcast.cinema.projects.v2",
  CURRENT = "pawcast.cinema.current.v2";
export function projects() {
  try {
    return JSON.parse(localStorage.getItem(LIST) || "[]").map(validateProject);
  } catch {
    return [];
  }
}
export function currentProject() {
  return (
    projects().find((p) => p.id === localStorage.getItem(CURRENT)) ||
    projects()[0] ||
    null
  );
}
export function saveProject(p) {
  p.updatedAt = Date.now();
  const all = projects().filter((x) => x.id !== p.id);
  all.unshift(validateProject(p));
  localStorage.setItem(LIST, JSON.stringify(all.slice(0, 40)));
  localStorage.setItem(CURRENT, p.id);
}
export function removeProject(id) {
  localStorage.setItem(
    LIST,
    JSON.stringify(projects().filter((p) => p.id !== id)),
  );
}
function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("pawcast-cinema-v2", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("assets");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function txn(mode, fn) {
  const database = await db();
  try {
    return await new Promise((resolve, reject) => {
      const t = database.transaction("assets", mode),
        req = fn(t.objectStore("assets"));
      let result;
      req.onsuccess = () => (result = req.result);
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    database.close();
  }
}
export async function putAsset(blob) {
  const ref = "asset:" + uid();
  await txn("readwrite", (s) => s.put(blob, ref));
  return ref;
}
export async function assetBlob(ref) {
  if (!ref) throw new Error("This shot has no media yet.");
  if (ref.startsWith("asset:")) {
    const b = await txn("readonly", (s) => s.get(ref));
    if (!b)
      throw new Error(
        "This file is missing from browser storage. Import it again or restore a project backup.",
      );
    return b;
  }
  const r = await fetch(publicPath(ref));
  if (!r.ok)
    throw new Error(
      "Could not load the sample footage. Check your connection.",
    );
  return r.blob();
}
const urls = new Map();
export async function assetUrl(ref) {
  if (!ref) return "";
  if (!ref.startsWith("asset:")) return publicPath(ref);
  if (!urls.has(ref)) urls.set(ref, URL.createObjectURL(await assetBlob(ref)));
  return urls.get(ref);
}
export function disposeUrls() {
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
}
export function blobDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export function dataURLBlob(url) {
  const match =
    /^data:(image\/(?:png|jpeg|webp)|video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=\s]+)$/.exec(
      url || "",
    );
  if (!match) throw new Error("Unsupported media in project backup.");
  const bin = atob(match[2]);
  return new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], {
    type: match[1],
  });
}
export async function backupProject(p) {
  const refs = new Set(
    [
      p.cast.reference,
      ...p.shots.flatMap((s) => [
        s.image,
        s.video,
        ...s.takes.flatMap((t) => [t.video, t.image]),
      ]),
    ].filter((x) => x?.startsWith("asset:")),
  );
  const assets = {};
  let bytes = 0;
  for (const ref of refs) {
    const b = await assetBlob(ref);
    bytes += b.size;
    if (bytes > 80 * 1024 * 1024)
      throw new Error(
        "This backup exceeds 80 MB. Download the original clips individually instead.",
      );
    assets[ref] = await blobDataURL(b);
  }
  return new Blob(
    [JSON.stringify({ format: "pawcast-cinema", project: p, assets })],
    { type: "application/json" },
  );
}
export async function restoreProject(file) {
  if (file.size > 115 * 1024 * 1024)
    throw new Error("Choose a project backup smaller than 115 MB.");
  const raw = JSON.parse(await file.text());
  if (raw.format !== "pawcast-cinema")
    throw new Error("Choose a Pawcast Cinema backup file.");
  const p = validateProject(raw.project),
    mapping = new Map();
  const refs = new Set(
    [
      p.cast.reference,
      ...p.shots.flatMap((s) => [
        s.image,
        s.video,
        ...s.takes.flatMap((t) => [t.video, t.image]),
      ]),
    ].filter((x) => x?.startsWith("asset:")),
  );
  let bytes = 0;
  const pending = [];
  for (const ref of refs) {
    if (!raw.assets?.[ref])
      throw new Error("This backup is missing a media file.");
    const blob = dataURLBlob(raw.assets[ref]);
    bytes += blob.size;
    if (bytes > 80 * 1024 * 1024)
      throw new Error("Project media exceeds 80 MB.");
    pending.push([ref, blob]);
  }
  for (const [ref, blob] of pending) mapping.set(ref, await putAsset(blob));
  p.cast.reference = mapping.get(p.cast.reference) || p.cast.reference;
  for (const s of p.shots) {
    s.image = mapping.get(s.image) || s.image;
    s.video = mapping.get(s.video) || s.video;
    // Asset IDs change on import; recapture a continuation frame if needed.
    s.preparedFrom = null;
    for (const t of s.takes) {
      t.video = mapping.get(t.video) || t.video;
      t.image = mapping.get(t.image) || t.image;
    }
  }
  p.id = uid();
  p.title += " (imported)";
  saveProject(p);
  return p;
}
