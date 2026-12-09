import { blobDataURL, dataURLBlob } from "./storage.js";
export const WAN = "https://prithivmlmods-wan2-2-fast.hf.space";
export const FLUX = "https://upsampler-flux-2-klein-4b.hf.space";
let accessToken = "";
export function disconnect() {
  accessToken = "";
}
export function connected() {
  return !!accessToken;
}
const headers = () =>
  accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
export async function connectFreeAccount(token) {
  if (!/^hf_[A-Za-z0-9]{12,}$/.test(token))
    throw new Error("Enter a Hugging Face access token beginning with hf_.");
  const r = await fetch("https://huggingface.co/api/whoami-v2", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok)
    throw new Error(
      "Hugging Face could not verify this token. Check its read permissions.",
    );
  const account = await r.json();
  if (account.type !== "user" || account.isPro !== false)
    throw new Error(
      "Only verified free personal accounts are accepted here. PRO and organization tokens are disabled to avoid metered GPU charges.",
    );
  accessToken = token;
  return { name: account.name || "Connected account" };
}
export function errorMessage(value) {
  let text =
    typeof value === "string"
      ? value
      : value?.error ||
        value?.message ||
        "The provider could not complete this request.";
  if (typeof text !== "string") text = JSON.stringify(text);
  return text.slice(0, 800);
}
export class ProviderError extends Error {
  constructor(message, kind = "provider") {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
  }
}
export function providerError(data) {
  const message = errorMessage(data);
  return new ProviderError(
    message,
    /quota|rate.?limit|too many|429/i.test(message)
      ? "quota"
      : /sleep|paused|offline|503|502/i.test(message)
        ? "offline"
        : "provider",
  );
}
export function parseSSE(block) {
  let event = "message";
  const data = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }
  if (!data.length) return null;
  try {
    return { event, data: JSON.parse(data.join("\n")) };
  } catch {
    return { event, data: data.join("\n") };
  }
}
async function checkedFetch(url, options = {}) {
  let r;
  try {
    r = await fetch(url, options);
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ProviderError(
      "Connection to the shared GPU service failed. Your existing media is safe. Check your connection and the provider status, then try again manually.",
      "network",
    );
  }
  if (!r.ok) {
    let d;
    try {
      d = await r.json();
    } catch {
      d = {
        error: `The GPU service returned HTTP ${r.status}. It may be sleeping or busy.`,
      };
    }
    throw providerError(d);
  }
  return r;
}
async function callSpace(
  host,
  endpoint,
  payload,
  { signal, onStatus = () => {}, fnIndex = 0 } = {},
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => controller.abort("timeout"), 10 * 60 * 1000);
  let eventId,
    reader,
    finished = false;
  try {
    onStatus("Submitting to the shared GPU queue…");
    const submit = await checkedFetch(`${host}/gradio_api/call/${endpoint}`, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const job = await submit.json();
    eventId = job.event_id;
    if (!/^[a-zA-Z0-9_-]+$/.test(eventId || ""))
      throw new ProviderError(
        "The provider did not return a valid job ID. No automatic retry was made.",
      );
    onStatus("Waiting for the GPU / generating…");
    const api = endpoint.replace(/^v2\//, "");
    const response = await checkedFetch(
      `${host}/gradio_api/call/${api}/${eventId}`,
      { headers: headers(), signal: controller.signal },
    );
    if (!response.body)
      throw new ProviderError(
        "Streaming is unavailable in this browser. Try current Chrome or Edge.",
      );
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "",
      received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > 100 * 1024 * 1024)
        throw new ProviderError(
          "The generated response exceeded the safe download limit.",
        );
      buffer += decoder.decode(value, { stream: true });
      let match;
      while ((match = /\r?\n\r?\n/.exec(buffer))) {
        const block = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        const item = parseSSE(block);
        if (!item) continue;
        if (item.event === "error") throw providerError(item.data);
        if (item.event === "complete") {
          finished = true;
          return item.data;
        }
        if (item.event === "generating") onStatus("Generating your scene…");
      }
    }
    throw new ProviderError(
      "The connection ended before the result arrived. Completed files are saved, but this job cannot be resumed. Try again manually.",
      "network",
    );
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted)
      throw new ProviderError(
        "The job timed out after 10 minutes. The provider may still finish it; no automatic retry was made.",
        "timeout",
      );
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    if (!finished && eventId) {
      fetch(`${host}/gradio_api/cancel`, {
        method: "POST",
        headers: { ...headers(), "Content-Type": "application/json" },
        body: JSON.stringify({
          session_hash: eventId,
          event_id: eventId,
          fn_index: fnIndex,
        }),
        keepalive: true,
      }).catch(() => {});
    }
    await reader?.cancel().catch(() => {});
  }
}
export async function generateVideo(
  image,
  prompt,
  {
    duration = 3.5,
    seed = Math.floor(Math.random() * 2147483647),
    ...options
  } = {},
) {
  const image_b64 = await blobDataURL(image);
  const data = await callSpace(
    WAN,
    "v2/generate_video",
    {
      image_b64,
      prompt,
      steps: 4,
      negative_prompt:
        "cartoon, 3d render, plastic, toy, extra animals, extra limbs, deformed anatomy, subtitles, text, watermark, frozen image, human hands",
      duration_seconds: duration,
      guidance_scale: 1,
      guidance_scale_2: 1,
      seed,
      randomize_seed: false,
    },
    options,
  );
  const output = data?.[0];
  if (!output?.video?.startsWith("data:video/mp4;base64,"))
    throw new ProviderError(
      "The provider returned no playable MP4. Your previous take is unchanged.",
    );
  return {
    blob: dataURLBlob(output.video),
    provenance: {
      provider: "Wan2.2 A14B / Lightx2v",
      seed: Number(output.seed) || seed,
      createdAt: new Date().toISOString(),
    },
  };
}
export async function generateFrame(
  reference,
  prompt,
  { seed = Math.floor(Math.random() * 2147483647), ...options } = {},
) {
  options.onStatus?.("Uploading the character reference…");
  const form = new FormData();
  form.append("files", reference, "duo-reference.png");
  const upload = await checkedFetch(`${FLUX}/gradio_api/upload`, {
    method: "POST",
    headers: headers(),
    body: form,
    signal: options.signal,
  });
  const paths = await upload.json();
  if (!paths?.[0])
    throw new ProviderError("The reference image could not be uploaded.");
  const gallery = [
    {
      image: {
        path: paths[0],
        orig_name: "duo-reference.png",
        meta: { _type: "gradio.FileData" },
      },
      caption: null,
    },
  ];
  const data = await callSpace(
    FLUX,
    "infer",
    {
      data: [
        prompt,
        gallery,
        "Distilled (4 steps)",
        seed,
        false,
        576,
        1024,
        4,
        1,
        false,
        false,
      ],
    },
    { ...options, fnIndex: 0 },
  );
  const output = data?.[0];
  const url = new URL(output?.url || `${FLUX}/gradio_api/file=${output?.path}`);
  if (url.origin !== FLUX)
    throw new ProviderError(
      "The provider returned an unexpected media location.",
    );
  const response = await checkedFetch(url, {
    headers: headers(),
    signal: options.signal,
  });
  const blob = await response.blob();
  if (
    !/^image\/(webp|png|jpeg)$/.test(blob.type) ||
    blob.size > 15 * 1024 * 1024
  )
    throw new ProviderError("The provider returned an invalid image.");
  return {
    blob,
    provenance: {
      provider: "FLUX.2 Klein 4B",
      seed: Number(data?.[1]) || seed,
      createdAt: new Date().toISOString(),
    },
  };
}
