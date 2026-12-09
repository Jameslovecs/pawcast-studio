import {
  Input,
  BlobSource,
  ALL_FORMATS,
  CanvasSink,
  Output,
  BufferTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
  CanvasSource,
  AudioBufferSource,
  canEncodeVideo,
  canEncodeAudio,
} from "mediabunny";
import { assetBlob } from "./storage.js";
import {
  selectedShots,
  durationOf,
  MAX_FILM_SECONDS,
  EXPORT_FPS,
  shotFrames,
} from "./model.js";
import { dimensions, drawFrame } from "./render.js";
import { soundtrack } from "../audio.js";
export async function exportFilm(
  project,
  { quality = 720, format = "mp4", onProgress = () => {}, signal } = {},
) {
  const shots = selectedShots(project);
  if (durationOf(project) > MAX_FILM_SECONDS + 0.000001)
    throw new Error(
      "Keep the finished film under two minutes. Trim or exclude longer shots.",
    );
  if (!shots.length || shots.some((s) => !s.video))
    throw new Error(
      "Every included shot needs a video. Generate, import, or exclude unfinished shots.",
    );
  const { width, height } = dimensions(project.ratio, quality),
    codec = format === "mp4" ? "avc" : "vp9",
    audioCodec = format === "mp4" ? "aac" : "opus",
    fps = EXPORT_FPS,
    bitrate = quality >= 1080 ? 7e6 : 4e6;
  if (!(await canEncodeVideo(codec, { width, height, bitrate })))
    throw new Error(
      "This browser cannot export this format. Try WebM, or current desktop Chrome or Edge.",
    );
  const withAudio = project.music !== "none";
  if (
    withAudio &&
    !(await canEncodeAudio(audioCodec, {
      numberOfChannels: 2,
      sampleRate: 48000,
      bitrate: 128000,
    }))
  )
    throw new Error(
      "Audio encoding is unavailable. Select no soundtrack or try WebM.",
    );
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  const target = new BufferTarget(),
    output = new Output({
      target,
      format:
        format === "mp4"
          ? new Mp4OutputFormat({ fastStart: "in-memory" })
          : new WebMOutputFormat(),
    });
  const video = new CanvasSource(canvas, { codec, bitrate });
  output.addVideoTrack(video, { frameRate: fps });
  let audio;
  if (withAudio) {
    audio = new AudioBufferSource({ codec: audioCodec, bitrate: 128000 });
    output.addAudioTrack(audio);
  }
  let started = false;
  const inputs = [];
  let totalFrames = shots.reduce((a, s) => a + shotFrames(s), 0),
    frame = 0;
  try {
    await output.start();
    started = true;
    if (audio) {
      const duration = totalFrames / fps;
      await audio.add(
        soundtrack({
          ...project,
          duration,
          music: project.music === "rain" ? "cozy" : project.music,
        }),
      );
      audio.close();
    }
    for (let i = 0; i < shots.length; i++) {
      if (signal?.aborted)
        throw new DOMException("Export cancelled", "AbortError");
      const shot = shots[i];
      onProgress(
        (frame / totalFrames) * 0.96,
        `Opening shot ${i + 1} of ${shots.length}…`,
      );
      const input = new Input({
        source: new BlobSource(await assetBlob(shot.video)),
        formats: ALL_FORMATS,
      });
      inputs.push(input);
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode()))
        throw new Error(
          `Shot ${i + 1} cannot be decoded by this browser. Import an H.264 MP4 instead.`,
        );
      const sink = new CanvasSink(track, { poolSize: 2 });
      const frames = shotFrames(shot);
      const timestamps = Array.from({ length: frames }, (_, j) =>
        Math.min(shot.in + j / fps, shot.out - 0.001),
      );
      for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
        if (signal?.aborted)
          throw new DOMException("Export cancelled", "AbortError");
        if (!wrapped)
          throw new Error(
            `A frame in shot ${i + 1} could not be decoded. Adjust its trim or import the clip again.`,
          );
        drawFrame(ctx, wrapped.canvas, width, height, {
          ...project,
          caption: shot.caption,
        });
        await video.add(frame / fps, 1 / fps);
        frame++;
        if (frame % 6 === 0) {
          onProgress(
            (frame / totalFrames) * 0.96,
            `Rendering shot ${i + 1} of ${shots.length}`,
          );
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      input.dispose();
    }
    video.close();
    onProgress(0.98, "Finishing your film…");
    await output.finalize();
    onProgress(1, "Your film is ready");
    return {
      blob: new Blob([target.buffer], {
        type: format === "mp4" ? "video/mp4" : "video/webm",
      }),
      width,
      height,
      duration: frame / fps,
      format,
    };
  } catch (err) {
    if (started) await output.cancel().catch(() => {});
    throw err;
  } finally {
    for (const input of inputs) if (!input.disposed) input.dispose();
    canvas.width = 1;
    canvas.height = 1;
  }
}
