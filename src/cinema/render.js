export function dimensions(ratio, quality = 720) {
  const [a, b] = ratio.split(":").map(Number);
  return a > b
    ? { width: Math.round((quality * a) / b / 2) * 2, height: quality }
    : { width: quality, height: Math.round((quality * b) / a / 2) * 2 };
}
export function drawFrame(
  ctx,
  source,
  width,
  height,
  {
    caption = "",
    captions = true,
    captionPosition = "bottom",
    captionStyle = "clean",
  } = {},
) {
  ctx.fillStyle = "#141615";
  ctx.fillRect(0, 0, width, height);
  if (source) {
    const sw = source.videoWidth || source.width,
      sh = source.videoHeight || source.height;
    if (sw && sh) {
      const scale = Math.max(width / sw, height / sh),
        dw = sw * scale,
        dh = sh * scale;
      ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh);
    }
  }
  if (captions && caption) {
    const size = Math.round(Math.min(width * 0.052, height * 0.046));
    ctx.font = `600 ${size}px 'DM Sans',sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = caption.split(/\s+/),
      lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? line + " " + word : word;
      if (ctx.measureText(candidate).width > width * 0.82 && line) {
        lines.push(line);
        line = word;
      } else line = candidate;
    }
    if (line) lines.push(line);
    if (lines.length > 4) {
      lines.length = 4;
      lines[3] = lines[3].slice(0, -1) + "…";
    }
    const lineH = size * 1.3,
      blockH = lines.length * lineH,
      pad = size * 0.55;
    const y =
      captionPosition === "top" ? height * 0.12 : height * 0.84 - blockH;
    const widest = Math.max(...lines.map((x) => ctx.measureText(x).width));
    if (captionStyle === "boxed") {
      ctx.fillStyle = "rgba(13,17,15,.76)";
      ctx.beginPath();
      ctx.roundRect(
        (width - widest) / 2 - pad,
        y - pad,
        widest + pad * 2,
        blockH + pad * 2,
        size * 0.22,
      );
      ctx.fill();
    } else {
      const g = ctx.createLinearGradient(
        0,
        y - height * 0.05,
        0,
        y + blockH + height * 0.08,
      );
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.55, "rgba(0,0,0,.32)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y - height * 0.05, width, blockH + height * 0.13);
    }
    ctx.shadowColor = "rgba(0,0,0,.8)";
    ctx.shadowBlur = size * 0.25;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#fff";
    for (let i = 0; i < lines.length; i++)
      ctx.fillText(lines[i], width / 2, y + lineH * (i + 0.5));
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }
}
export async function inspectVideo(blob) {
  const { Input, BlobSource, ALL_FORMATS } = await import("mediabunny");
  const input = new Input({
    source: new BlobSource(blob),
    formats: ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error("This file has no video track.");
    const duration = await input.computeDuration();
    if (!Number.isFinite(duration) || duration < 0.2 || duration > 90)
      throw new Error("Choose a video between 0.2 and 90 seconds.");
    return { duration, width: track.displayWidth, height: track.displayHeight };
  } finally {
    input.dispose();
  }
}

export async function extractVideoFrame(blob, endTime) {
  const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import(
    "mediabunny"
  );
  const input = new Input({
    source: new BlobSource(blob),
    formats: ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode()))
      throw new Error(
        "This browser cannot read the previous clip. Try desktop Chrome or Edge.",
      );
    const duration = await input.computeDuration();
    // Pick the last displayed frame before the trimmed cut, never a blank end frame.
    const frame = await new CanvasSink(track, { poolSize: 1 }).getCanvas(
      Math.max(0, Math.min(endTime, duration) - 0.001),
    );
    if (!frame)
      throw new Error("Could not read the previous clip’s final frame.");
    const canvas = frame.canvas;
    if (canvas.convertToBlob)
      return await canvas.convertToBlob({ type: "image/png" });
    return await new Promise((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error("Could not save the continuation frame.")),
        "image/png",
      ),
    );
  } finally {
    input.dispose();
  }
}
