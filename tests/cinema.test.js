import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  newProject,
  newShot,
  PRESETS,
  validateProject,
  safeRef,
  durationOf,
  timelineAt,
  framePrompt,
  motionPrompt,
  makeStoryboard,
  subtitleFile,
  uid,
} from "../src/cinema/model.js";
import {
  parseSSE,
  providerError,
  errorMessage,
  connectFreeAccount,
  connected,
  disconnect,
} from "../src/cinema/providers.js";

test("both cast presets open with genuine H.264 sample files and complete character references", () => {
  for (const species of ["cats", "dogs"]) {
    const p = newProject(species);
    const s = p.shots[0];
    assert.equal(p.species, species);
    assert.ok(existsSync("public" + s.video));
    assert.equal(
      readFileSync("public" + s.video)
        .subarray(4, 8)
        .toString(),
      "ftyp",
    );
    assert.ok(existsSync("public" + p.cast.reference));
    assert.match(framePrompt(p, s), /EXACTLY TWO/);
    assert.ok(framePrompt(p, s).includes(p.cast.description));
  }
});
test("untrusted projects cannot inject remote URLs, executable protocols or hidden credentials", () => {
  const p = newProject();
  p.shots[0].image = "https://attacker.example/tracking.png";
  p.shots[0].video = "javascript:alert(1)";
  p.cast.reference = "file:///secret";
  p.hfToken = "private-token";
  p.shots[0].apiKey = "private";
  const clean = validateProject(p);
  assert.equal(clean.shots[0].video, null);
  assert.equal(clean.shots[0].image, PRESETS[0].image);
  assert.equal(clean.cast.reference, PRESETS[0].image);
  assert.ok(!JSON.stringify(clean).includes("private"));
  assert.equal(safeRef("//attacker.example/x"), null);
  assert.equal(safeRef("/cinema/../../secret"), null);
});
test("import bounds invalid trims and excludes disabled shots from the film timeline", () => {
  const p = newProject();
  p.shots.push(newShot(PRESETS[0]));
  p.shots[0].in = -500;
  p.shots[0].out = 999;
  p.shots[1].enabled = false;
  const clean = validateProject(p);
  assert.equal(clean.shots[0].in, 0);
  assert.equal(clean.shots[0].out, 3.5625);
  assert.equal(durationOf(clean), 3.5625);
  assert.equal(timelineAt(clean, 100).shot.id, clean.shots[0].id);
  assert.ok(timelineAt(clean, 100).local < 3.5625);
});
test("previous takes retain their frame, media and duration after save validation", () => {
  const p = newProject(),
    video = "asset:" + uid(),
    image = "asset:" + uid();
  p.shots[0].takes = [
    { video, image, duration: 4.5, date: Date.now(), provider: "Wan2.2" },
  ];
  const clean = validateProject(p);
  assert.equal(clean.shots[0].takes[0].image, image);
  assert.equal(clean.shots[0].takes[0].video, video);
  p.shots[0].takes = { unexpected: true };
  assert.doesNotThrow(() => validateProject(p));
});
test("project import rejects unsupported versions and excessively large storyboards", () => {
  assert.throws(() => validateProject({ version: 1, shots: [{}] }));
  const p = newProject();
  p.shots = Array.from({ length: 9 }, () => newShot(PRESETS[0]));
  assert.throws(() => validateProject(p), /eight/);
});
test("new storyboards are explicitly ungenerated and preserve separate scene direction", () => {
  const p = newProject("dogs");
  p.topic = "Our startup has a big deadline";
  p.shots = makeStoryboard(p);
  assert.equal(p.shots.length, 3);
  assert.ok(p.shots.every((s) => !s.video));
  assert.equal(new Set(p.shots.map((s) => s.id)).size, 3);
  assert.ok(motionPrompt(p, p.shots[1]).includes(p.shots[1].action));
  assert.match(subtitleFile(p), /00:00:00,000 -->/);
  assert.match(p.shots[2].caption, /snacks/);
});
test("SSE parser handles CRLF, multiline payloads, heartbeat, and visible quota errors", () => {
  assert.deepEqual(parseSSE("event: heartbeat\r\ndata: null"), {
    event: "heartbeat",
    data: null,
  });
  assert.deepEqual(
    parseSSE('event: complete\ndata: [\ndata: {"seed":42}\ndata: ]'),
    { event: "complete", data: [{ seed: 42 }] },
  );
  const event = parseSSE(
    'event: error\ndata: {"error":"You have exceeded your ZeroGPU quota"}',
  );
  assert.equal(providerError(event.data).kind, "quota");
  assert.equal(parseSSE(": heartbeat comment"), null);
  assert.ok(errorMessage(null).length > 0);
});
test("free-account connection rejects PRO or unverified billing status before accepting a token", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({ type: "user", isPro: true, name: "pro-user" }),
      );
    await assert.rejects(
      connectFreeAccount("hf_exampleonlynotarealtoken"),
      /PRO/,
    );
    assert.equal(connected(), false);
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ type: "user", name: "unknown-plan" }));
    await assert.rejects(connectFreeAccount("hf_exampleonlynotarealtoken"));
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({ type: "user", isPro: false, name: "free-user" }),
      );
    assert.equal(
      (await connectFreeAccount("hf_exampleonlynotarealtoken")).name,
      "free-user",
    );
    assert.equal(connected(), true);
    disconnect();
    assert.equal(connected(), false);
  } finally {
    globalThis.fetch = original;
    disconnect();
  }
});
