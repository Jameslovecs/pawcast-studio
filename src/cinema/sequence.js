import { framePrompt, motionPrompt, selectedShots } from "./model.js";

function abortIfNeeded(signal) {
  if (signal?.aborted)
    throw new DOMException("Generation stopped", "AbortError");
}

export function generationPlan(project) {
  const shots = selectedShots(project).filter((s) => !s.video);
  return {
    shots,
    videos: shots.length,
    frames: shots.filter((s) => s.needsFrame && !s.continueFrom).length,
    continuations: shots.filter((s) => s.continueFrom).length,
  };
}

// Dependencies are injected so queue recovery can be tested without GPU calls.
export async function generateShot(
  project,
  shot,
  io,
  { signal, onStatus = () => {}, overwrite = false } = {},
) {
  abortIfNeeded(signal);
  if (shot.video && !overwrite) return;
  const previousTake = shot.video
    ? {
        video: shot.video,
        image: shot.image,
        duration: shot.sourceDuration,
        date: Date.now(),
        provider: shot.provenance?.provider || "Imported / sample",
      }
    : null;
  if (!shot.action.trim() || !shot.setting.trim())
    throw new Error(
      `“${shot.title}” needs a setting and action before generation.`,
    );
  const save = async () => {
    await io.save(project, shot);
    abortIfNeeded(signal);
  };
  if (shot.continueFrom) {
    const parent = project.shots.find((s) => s.id === shot.continueFrom);
    if (!parent || parent === shot || !parent.video)
      throw new Error(
        `“${shot.title}” needs footage from its linked previous shot. Restore or generate that shot first, or import a first frame.`,
      );
    const key = `${parent.video}@${parent.out}`;
    if (shot.preparedFrom !== key) {
      onStatus("Taking the final frame of the previous clip…");
      const frame = await io.extractFrame(
        await io.assetBlob(parent.video),
        parent.out,
      );
      abortIfNeeded(signal);
      shot.image = await io.putAsset(frame);
      shot.preparedFrom = key;
      shot.needsFrame = false;
      await save();
    }
  } else if (shot.needsFrame) {
    onStatus("Creating the scene from your master character reference…");
    const result = await io.generateFrame(
      await io.assetBlob(project.cast.reference),
      framePrompt(project, shot),
      { signal, onStatus },
    );
    shot.image = await io.putAsset(result.blob);
    shot.needsFrame = false;
    await save();
  }
  abortIfNeeded(signal);
  const result = await io.generateVideo(
    await io.assetBlob(shot.image),
    motionPrompt(project, shot),
    {
      // Wan quantizes frame counts in quarter-second groups. Request enough
      // frames for fractional continuation plans, then trim to the target.
      duration: Math.min(5, Math.ceil(shot.duration * 4) / 4),
      signal,
      onStatus,
    },
  );
  const meta = await io.inspectVideo(result.blob);
  const ref = await io.putAsset(result.blob);
  // Do not discard an old take until the new video has decoded and saved.
  if (previousTake) {
    shot.takes.push(previousTake);
    shot.takes = shot.takes.slice(-5);
  }
  Object.assign(shot, {
    video: ref,
    sourceDuration: meta.duration,
    in: 0,
    out: Math.min(meta.duration, shot.duration),
    provenance: result.provenance,
  });
  await io.save(project, shot);
}

export async function generateSequence(
  project,
  io,
  { signal, onProgress = () => {} } = {},
) {
  const { shots } = generationPlan(project);
  // Validate dependency order before spending any GPU allowance.
  const available = new Set(
    project.shots.filter((s) => s.video).map((s) => s.id),
  );
  for (const s of shots) {
    if (s.continueFrom && !available.has(s.continueFrom))
      throw new Error(
        `Move “${s.title}” after its linked shot, and include or generate that shot first.`,
      );
    if (!s.action.trim() || !s.setting.trim())
      throw new Error(
        `“${s.title}” needs a setting and action before generation.`,
      );
    available.add(s.id);
  }
  for (let i = 0; i < shots.length; i++) {
    abortIfNeeded(signal);
    const current = shots[i];
    await generateShot(project, current, io, {
      signal,
      onStatus: (message) =>
        onProgress({
          shot: current,
          completed: i,
          total: shots.length,
          message,
        }),
    });
    onProgress({
      shot: current,
      completed: i + 1,
      total: shots.length,
      message: "Clip saved on this device.",
    });
  }
  return { completed: shots.length };
}
