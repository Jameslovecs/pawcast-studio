import test from "node:test";
import assert from "node:assert/strict";
import {
  newProject,
  makeStoryboard,
  extendStoryboard,
  durationOf,
  validateProject,
  uid,
} from "../src/cinema/model.js";
import {
  generateSequence,
  generateShot,
  generationPlan,
} from "../src/cinema/sequence.js";

function fakeIO({ failAt = 0, controller } = {}) {
  const calls = { frames: 0, videos: 0, extracts: [], saves: [] };
  const io = {
    assetBlob: async (ref) => new Blob([ref]),
    putAsset: async () => "asset:" + uid(),
    generateFrame: async () => {
      calls.frames++;
      return { blob: new Blob(["frame"]) };
    },
    generateVideo: async () => {
      calls.videos++;
      if (calls.videos === failAt)
        throw Object.assign(new Error("Free quota exhausted"), {
          kind: "quota",
        });
      return {
        blob: new Blob(["video"]),
        provenance: {
          provider: "Test only",
          seed: 1,
          createdAt: new Date().toISOString(),
        },
      };
    },
    inspectVideo: async () => ({ duration: 5.0625 }),
    extractFrame: async (blob, time) => {
      calls.extracts.push({ ref: await blob.text(), time });
      return new Blob(["final frame"]);
    },
    save: async (p, s) => {
      calls.saves.push(validateProject(structuredClone(p)));
      if (controller && s.video) controller.abort();
    },
  };
  return { io, calls };
}

test("15/30/60-second plans have unique scenes, distinct actions and no pretend footage", () => {
  for (const species of ["cats", "dogs"])
    for (const seconds of [15, 30, 60]) {
      const p = newProject(species);
      p.shots = makeStoryboard(p, seconds);
      assert.equal(p.shots.length, seconds / 5);
      assert.equal(durationOf(p), seconds);
      assert.equal(new Set(p.shots.map((s) => s.action)).size, p.shots.length);
      assert.ok(
        p.shots.every((s) => !s.video && s.needsFrame && s.duration === 5),
      );
      assert.equal(validateProject(p).shots.length, seconds / 5);
    }
});
test("extending to 30 seconds preserves existing footage and chains every new clip", () => {
  const p = newProject();
  const original = structuredClone(p.shots[0]);
  const added = extendStoryboard(p, 30);
  p.shots.push(...added);
  assert.deepEqual(p.shots[0], original);
  assert.equal(added.length, 6);
  assert.ok(Math.abs(durationOf(p) - 30) < 1e-9);
  for (let i = 1; i < p.shots.length; i++) {
    assert.equal(p.shots[i].continueFrom, p.shots[i - 1].id);
    assert.ok(p.shots[i].duration >= 2 && p.shots[i].duration <= 5);
  }
  assert.equal(validateProject(p).shots[2].continueFrom, p.shots[1].id);
  assert.throws(() => extendStoryboard(p, 30), /two seconds/);
  assert.throws(() => extendStoryboard(p, 121), /two minutes/);
});
test("new-scene extensions use the master reference instead of a continuation chain", () => {
  const p = newProject("dogs");
  const added = extendStoryboard(p, 60, "scenes");
  assert.ok(added.every((s) => s.needsFrame && !s.continueFrom));
  p.shots.push(...added);
  assert.ok(Math.abs(durationOf(p) - 60) < 1e-9);
  assert.equal(generationPlan(p).frames, added.length);
});
test("quota interruption saves completed media and resumes without regenerating saved frames or clips", async () => {
  let p = newProject();
  p.shots = makeStoryboard(p, 15);
  const first = fakeIO({ failAt: 2 });
  await assert.rejects(generateSequence(p, first.io), /quota/);
  assert.equal(first.calls.frames, 2);
  assert.equal(first.calls.videos, 2);
  assert.ok(p.shots[0].video);
  assert.equal(p.shots[0].out, 5);
  assert.equal(p.shots[1].video, null);
  assert.equal(p.shots[1].needsFrame, false);
  const savedVideo = p.shots[0].video,
    savedImage = p.shots[1].image;
  p = validateProject(structuredClone(p)); // Simulate leaving and reopening the browser.
  const retry = fakeIO();
  await generateSequence(p, retry.io);
  assert.equal(retry.calls.videos, 2);
  assert.equal(retry.calls.frames, 1);
  assert.equal(p.shots[0].video, savedVideo);
  assert.equal(p.shots[1].image, savedImage);
  assert.equal(generationPlan(p).videos, 0);
  assert.equal(durationOf(p), 15);
});
test("continuation extracts the trimmed final frame and saves it before generation", async () => {
  const p = newProject();
  p.shots[0].out = 2.75;
  p.shots.push(...extendStoryboard(p, 15));
  const { io, calls } = fakeIO();
  await generateSequence(p, io);
  assert.equal(calls.frames, 0);
  assert.equal(calls.extracts.length, 3);
  assert.equal(calls.extracts[0].time, 2.75);
  assert.equal(calls.extracts[1].ref, p.shots[1].video);
  assert.equal(calls.saves[0].shots[1].video, null);
  assert.ok(calls.saves[0].shots[1].preparedFrom);
  assert.ok(Math.abs(durationOf(p) - 15) < 1e-9);
});
test("broken or reordered dependencies stop before any GPU calls", async () => {
  const p = newProject();
  p.shots.push(...extendStoryboard(p, 15));
  [p.shots[1], p.shots[2]] = [p.shots[2], p.shots[1]];
  const { io, calls } = fakeIO();
  await assert.rejects(generateSequence(p, io), /linked shot/);
  assert.equal(calls.videos, 0);
  assert.equal(calls.frames, 0);
  p.shots[1].continueFrom = uid();
  await assert.rejects(generateShot(p, p.shots[1], io), /linked previous/);
});
test("stopping a queue preserves the last completed shot and submits no next job", async () => {
  const p = newProject();
  p.shots = makeStoryboard(p, 15);
  const controller = new AbortController();
  const { io, calls } = fakeIO({ controller });
  await assert.rejects(generateSequence(p, io, { signal: controller.signal }), {
    name: "AbortError",
  });
  assert.equal(calls.videos, 1);
  assert.ok(p.shots[0].video);
  assert.equal(p.shots[1].video, null);
});
test("failed replacement leaves the previous video playable", async () => {
  const p = newProject(),
    before = p.shots[0].video;
  const { io } = fakeIO({ failAt: 1 });
  await assert.rejects(
    generateShot(p, p.shots[0], io, { overwrite: true }),
    /quota/,
  );
  assert.equal(p.shots[0].video, before);
  assert.equal(p.shots[0].takes.length, 0);
});

test("fractional continuation durations request enough provider frames and trim the result", async () => {
  const p = newProject();
  p.shots.push(...extendStoryboard(p, 30));
  const { io } = fakeIO();
  const requested = [];
  const generate = io.generateVideo;
  io.generateVideo = async (...args) => {
    requested.push(args[2].duration);
    return generate(...args);
  };
  await generateSequence(p, io);
  assert.ok(requested.every((d) => d === 4.5));
  assert.ok(Math.abs(durationOf(p) - 30) < 1e-9);
});
test("a short sample can be extended to the two-minute limit without losing the source", () => {
  const p = newProject();
  const video = p.shots[0].video;
  p.shots.push(...extendStoryboard(p, 120));
  assert.ok(p.shots.length <= 32);
  assert.ok(Math.abs(durationOf(p) - 120) < 1e-9);
  assert.equal(validateProject(p).shots[0].video, video);
});
