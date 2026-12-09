export const VERSION = 2;
export const MAX_SHOTS = 32;
export const MAX_FILM_SECONDS = 120;
export const FILM_LENGTHS = [15, 30, 60];
export const EXPORT_FPS = 24;
export const shotFrames = (s) =>
  Math.max(1, Math.round((s.out - s.in) * EXPORT_FPS));
export const PRESETS = [
  {
    id: "noodles",
    species: "cats",
    title: "Midnight noodles",
    place: "A rainy, lantern-lit night market",
    image: "/cinema/cats-midnight-noodles.png",
    video: "/cinema/cats-noodles.mp4",
    duration: 3.5625,
    label: "The night shift",
    action:
      "The white cat slowly stirs the noodles with the wooden ladle. The ginger tabby gently slides the blue bowl forward, blinks, then looks at its companion. Steam curls from the pot; rain falls behind them.",
    caption: "Everyone is chasing the next big thing.",
  },
  {
    id: "taste",
    species: "cats",
    title: "Quality control",
    place: "The same midnight noodle stall, close two-shot",
    image: "/cinema/cats-noodle-taste.png",
    label: "The taste test",
    action:
      "The ginger tabby lifts its head with noodles dangling from its nose, blinking in surprise. The white cat tilts its head toward its companion, steadying the bowl with a paw. Steam curls between them.",
    caption: "Our quality control is very thorough.",
  },
  {
    id: "greenhouse",
    species: "cats",
    title: "A slower morning",
    place:
      "A sunlit greenhouse full of seedlings, terracotta pots and gardening tools",
    image: "/cinema/cats-greenhouse.webp",
    label: "Let it grow",
    action:
      "The white cat tips the watering can slowly over the seedlings. The ginger cat rolls the little tomato with its paw, catches it, then looks up. Leaves sway and droplets sparkle in the morning sun.",
    caption: "Some things still need a little patience.",
  },
  {
    id: "bakery",
    species: "dogs",
    title: "Before the city wakes",
    place: "A flour-dusted neighborhood bakery at sunrise",
    image: "/cinema/dogs-morning-bakery.png",
    video: "/cinema/dogs-bakery.mp4",
    duration: 3.5625,
    label: "The early shift",
    action:
      "The golden retriever slowly kneads dough with its front paws. The border collie tilts its head toward the croissants, then gently nudges the rolling pin. Flour floats in a sunbeam and steam rises from the espresso machine.",
    caption: "Our startup runs on coffee and crumbs.",
  },
];
export const CASTS = {
  cats: {
    name: "Miso & Mochi",
    first: "Miso",
    second: "Mochi",
    description:
      "Miso: white shorthair, charcoal ear patch, green eyes, sage apron. Mochi: round ginger tabby, amber eyes, terracotta apron.",
    reference: "/cinema/cats-midnight-noodles.png",
  },
  dogs: {
    name: "Maple & Scout",
    first: "Maple",
    second: "Scout",
    description:
      "Maple: golden retriever, navy apron. Scout: black-and-white border collie, upright ears, ochre apron.",
    reference: "/cinema/dogs-morning-bakery.png",
  },
};
export const CAMERAS = {
  push: "Slow push in",
  locked: "Locked camera",
  drift: "Gentle handheld drift",
  orbit: "Subtle sideways dolly",
};
export const uid = () => crypto.randomUUID();
export const clip = (v, min, max) => Math.max(min, Math.min(max, v));
const clean = (x, max = 2000) =>
  String(x ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .slice(0, max);
export function newShot(preset, ready = true) {
  return {
    id: uid(),
    presetId: preset.id,
    title: preset.label,
    setting: preset.place,
    action: preset.action,
    caption: preset.caption,
    camera: "push",
    image: preset.image,
    video: ready ? preset.video || null : null,
    sourceDuration: preset.duration || 3.5,
    in: 0,
    out: preset.duration || 3.5,
    duration: 3.5,
    needsFrame: false,
    continueFrom: null,
    preparedFrom: null,
    takes: [],
    enabled: true,
  };
}
export function newProject(species = "cats", ready = true) {
  const preset = PRESETS.find((x) => x.species === species),
    cast = CASTS[species];
  return {
    version: VERSION,
    id: uid(),
    title: preset.title,
    topic:
      species === "cats"
        ? "The hustle never sleeps. Neither does the noodle stall."
        : "Building a startup before the city wakes.",
    species,
    cast: { ...cast },
    ratio: "9:16",
    targetDuration: 30,
    music: "cozy",
    captions: true,
    captionPosition: "bottom",
    captionStyle: "clean",
    postCaption:
      species === "cats"
        ? "Two cats. One noodle stall. Zero work-life balance. 🐱🍜\nAI-generated with Pawcast. #AIVideo"
        : "The co-founders are working on their bread-and-butter business. 🐶🥐\nAI-generated with Pawcast. #AIVideo",
    shots: [newShot(preset, ready)],
    updatedAt: Date.now(),
  };
}
export function safeRef(ref) {
  if (typeof ref !== "string") return null;
  if (/^asset:[a-f\d-]{36}$/i.test(ref)) return ref;
  if (
    PRESETS.some((p) => p.image === ref || p.video === ref) ||
    Object.values(CASTS).some((c) => c.reference === ref)
  )
    return ref;
  return null;
}
export function validateProject(raw) {
  if (
    !raw ||
    raw.version !== VERSION ||
    !Array.isArray(raw.shots) ||
    !raw.shots.length
  )
    throw new Error("Choose a Pawcast Cinema project file.");
  if (raw.shots.length > MAX_SHOTS)
    throw new Error(`A project can contain up to ${MAX_SHOTS} shots.`);
  const species = raw.species === "dogs" ? "dogs" : "cats",
    base = newProject(species);
  const p = {
    ...base,
    id: /^[a-f\d-]{36}$/i.test(raw.id) ? raw.id : uid(),
    title: clean(raw.title, 90) || "Untitled film",
    topic: clean(raw.topic, 500),
    targetDuration: clip(Number(raw.targetDuration) || 30, 2, MAX_FILM_SECONDS),
    species,
    ratio: ["9:16", "1:1", "16:9", "4:5"].includes(raw.ratio)
      ? raw.ratio
      : "9:16",
    music: ["none", "cozy", "mischief", "rain"].includes(raw.music)
      ? raw.music
      : "cozy",
    captions: raw.captions !== false,
    captionPosition: raw.captionPosition === "top" ? "top" : "bottom",
    captionStyle: raw.captionStyle === "boxed" ? "boxed" : "clean",
    postCaption: clean(raw.postCaption, 1000),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
  p.cast = {
    name: clean(raw.cast?.name, 60) || base.cast.name,
    first: clean(raw.cast?.first, 24) || base.cast.first,
    second: clean(raw.cast?.second, 24) || base.cast.second,
    description: clean(raw.cast?.description, 1000) || base.cast.description,
    reference: safeRef(raw.cast?.reference) || base.cast.reference,
  };
  p.shots = raw.shots.map((s) => {
    const duration = clip(Number(s.sourceDuration) || 3.5, 0.25, 90),
      start = clip(Number(s.in) || 0, 0, duration - 0.1),
      end = clip(Number(s.out) || duration, start + 0.1, duration);
    return {
      id: /^[a-f\d-]{36}$/i.test(s.id) ? s.id : uid(),
      presetId: clean(s.presetId, 50),
      title: clean(s.title, 60) || "Untitled shot",
      setting: clean(s.setting, 1200),
      action: clean(s.action, 2000),
      caption: clean(s.caption, 160),
      camera: CAMERAS[s.camera] ? s.camera : "push",
      image: safeRef(s.image) || base.cast.reference,
      video: safeRef(s.video),
      sourceDuration: duration,
      in: start,
      out: end,
      duration: clip(Number(s.duration) || 3.5, 2, 5),
      needsFrame: s.needsFrame === true,
      continueFrom: /^[a-f\d-]{36}$/i.test(s.continueFrom || "")
        ? s.continueFrom
        : null,
      preparedFrom: clean(s.preparedFrom, 200) || null,
      enabled: s.enabled !== false,
      takes: (Array.isArray(s.takes) ? s.takes : [])
        .slice(-5)
        .filter((t) => t && safeRef(t.video))
        .map((t) => ({
          video: safeRef(t.video),
          image: safeRef(t.image),
          duration: clip(Number(t.duration) || 3.5, 0.25, 90),
          date: Number(t.date) || Date.now(),
          provider: clean(t.provider, 80),
        })),
      provenance: s.provenance
        ? {
            provider: clean(s.provenance.provider, 100),
            seed: Number(s.provenance.seed) || 0,
            createdAt: clean(s.provenance.createdAt, 40),
          }
        : null,
    };
  });
  if (new Set(p.shots.map((s) => s.id)).size !== p.shots.length)
    throw new Error("This project contains duplicate shot IDs.");
  return p;
}
export function selectedShots(p) {
  return p.shots.filter((s) => s.enabled);
}
export function durationOf(p) {
  return selectedShots(p).reduce((a, s) => a + s.out - s.in, 0);
}
export function readyShots(p) {
  return selectedShots(p).filter((s) => s.video);
}
export function timelineAt(p, time) {
  let cursor = 0;
  const shots = selectedShots(p);
  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i],
      d = shot.out - shot.in;
    if (time < cursor + d || i === shots.length - 1)
      return {
        shot,
        index: p.shots.indexOf(shot),
        local: clip(time - cursor, 0, d - 0.001) + shot.in,
        start: cursor,
      };
    cursor += d;
  }
  return null;
}
export function framePrompt(p, s) {
  return `Create a photorealistic live-action film frame of EXACTLY TWO ${p.species}, using the attached master duo image for identity. ${p.cast.description} Preserve both animals' exact face, coat markings, body proportions, eyes and clothing. Setting: ${s.setting}. Story context: ${p.topic}. Action staged at its beginning: ${s.action}. Both characters clearly visible together, realistic animal paws and anatomy. Rich layered location, tactile props, believable light and shadows, cinematic 35mm photography, detailed natural fur, subtle depth of field. Vertical framing with room for both heads and paws. No human hands, extra animals, text, subtitles, logos, watermark, cartoon, toy look or CGI. Change the environment to the requested setting while retaining both character identities.`;
}
export function motionPrompt(p, s) {
  return `A continuous cinematic live-action shot of exactly two realistic ${p.species}. Character identities: ${p.cast.description} ${s.action} Camera: ${CAMERAS[s.camera]}. Preserve both characters' identities, fur markings, clothing and all scene details from the first frame. Natural blinking, ear movement and expressive body language. Believable contact between animal paws and props. Realistic environmental movement and depth. No cut, no text, no speech, no extra animals, no human hands.`;
}
export function makeStoryboard(p, targetDuration = 15) {
  const q = p.topic.toLowerCase();
  let preset = PRESETS.find((x) => x.species === p.species);
  if (p.species === "cats" && /grow|garden|slow|climate|nature|spring/.test(q))
    preset = PRESETS.find((x) => x.id === "greenhouse");
  const isWork =
      /ai|job|work|startup|agent|launch|product|meeting|deadline/.test(q),
    isFood = /food|cook|noodle|meal|dinner/.test(q);
  const first = newShot(preset, false);
  first.caption = p.topic.length > 75 ? p.topic.slice(0, 72) + "…" : p.topic;
  first.title = "The setup";
  const second = newShot(preset, false);
  second.title = "The complication";
  second.setting = preset.place + ", a tighter two-shot across the workbench";
  second.action =
    p.species === "cats"
      ? isWork
        ? "The ginger cat gently pushes a small notebook toward the white cat. The white cat looks at the notebook, then at the steaming meal, and gives its companion a skeptical head tilt."
        : "The ginger cat leans toward the food too eagerly. Its companion steadies the bowl with a paw and looks at it in amused surprise. A tiny mess lands on the counter."
      : "The border collie nudges the rolling pin and dusts the workbench with flour. The golden retriever freezes, looks at the mess, then turns toward its companion.";
  second.caption = isWork
    ? "The plan was ambitious."
    : "Everything was going perfectly.";
  const third = newShot(preset, false);
  third.title = "The payoff";
  third.setting = preset.place + ", warm intimate view of the finished result";
  third.action =
    p.species === "cats"
      ? "Both cats settle next to each other, lean toward a shared ceramic bowl, then glance at each other with contented expressions. One gently nudges the bowl toward its companion. Steam rises."
      : "The two dogs proudly inspect a tray of fresh pastries. The border collie gently pushes one toward the golden retriever; they look at each other and wag their tails.";
  third.caption = isFood
    ? "Worth every little mess."
    : isWork
      ? "At least the snacks shipped."
      : "Best enjoyed together.";
  const garden = preset.id === "greenhouse";
  if (garden) {
    second.action =
      "The ginger cat nudges a tomato toward the edge of the potting bench. The white cat catches it gently with one paw. Both pause and look at the little tomato.";
    third.action =
      "The two cats settle beside the freshly watered seedlings. The ginger cat gently nudges the rescued tomato toward the white cat. Leaves sway in warm sunlight.";
  }
  const work = garden
    ? "potting bench"
    : p.species === "dogs"
      ? "bakery workbench"
      : "noodle counter";
  const items = garden
    ? "seedlings and terracotta pots"
    : p.species === "dogs"
      ? "dough and pastries"
      : "bowls and noodles";
  const a = p.cast.first,
    b = p.cast.second;
  const beats = [
    first,
    {
      title: "A little plan",
      action: `${a} studies the ${items}. ${b} sits close by and follows its gaze, then gives an encouraging head tilt.`,
      caption: "First, a little plan.",
    },
    {
      title: "Getting ready",
      action: `${a} gently adjusts a small item on the ${work}. ${b} leans forward to inspect it. Both keep their paws resting naturally on the work surface.`,
      caption: "Two paws are better than one.",
    },
    {
      title: "The first attempt",
      action: `${a} begins working carefully with the ${items}. ${b} watches closely, then slowly reaches forward to help.`,
      caption: "How hard could this be?",
    },
    second,
    {
      title: "That look",
      action: `${a} stops and turns its head toward ${b}. ${b} blinks slowly, glances down at the ${work}, and tilts its head as if nothing happened.`,
      caption: "We meant to do that.",
    },
    {
      title: "A helping paw",
      action: `${b} carefully nudges a small item within reach of ${a}. ${a} steadies it with a paw. They work side by side at the ${work}.`,
      caption: "Good thing we have each other.",
    },
    {
      title: "A second try",
      action: `${a} resumes working more slowly with the ${items}. ${b} sits beside it, watching the movement closely and making one small helpful adjustment.`,
      caption: "A little slower this time.",
    },
    {
      title: "Finding a rhythm",
      action: `Both animals work calmly together at the ${work}. ${a} pauses to inspect their progress while ${b} leans in with quiet curiosity.`,
      caption: "Now we’re getting somewhere.",
    },
    {
      title: "The reveal",
      action: `Both animals step slightly back from the ${items} to admire their work. ${b} looks up at ${a}, ears lifting with excitement.`,
      caption: "Small paws. Big moment.",
    },
    {
      title: "Time to share",
      action: `${a} gently nudges the finished result toward ${b}. ${b} leans in, then turns back toward its companion with a contented expression.`,
      caption: "Success tastes better together.",
    },
    third,
  ];
  const target = FILM_LENGTHS.includes(Number(targetDuration))
    ? Number(targetDuration)
    : 30;
  const indices =
    target === 15
      ? [0, 4, 11]
      : target === 30
        ? [0, 2, 4, 6, 9, 11]
        : beats.map((_, i) => i);
  return indices.map((index, i) => ({
    ...newShot(preset, false),
    ...beats[index],
    id: uid(),
    video: null,
    needsFrame: true,
    setting:
      beats[index].setting ||
      `${preset.place}, ${i % 2 ? "intimate two-shot at the " + work : "medium two-shot with layered scenery"}`,
    camera: i === indices.length - 1 ? "locked" : i % 2 ? "drift" : "push",
    sourceDuration: 5,
    in: 0,
    out: 5,
    duration: 5,
  }));
}

export function extendStoryboard(
  p,
  targetDuration = 30,
  mode = "continuation",
) {
  const current = durationOf(p),
    target = Number(targetDuration);
  if (
    !Number.isFinite(target) ||
    target > MAX_FILM_SECONDS ||
    target - current < 2
  )
    throw new Error(
      "Choose a target at least two seconds longer, up to two minutes.",
    );
  const count = Math.ceil((target - current) / 5);
  if (p.shots.length + count > MAX_SHOTS)
    throw new Error(
      `This plan would exceed ${MAX_SHOTS} shots. Remove unused shots or choose a shorter target.`,
    );
  const last = selectedShots(p).at(-1);
  if (!last)
    throw new Error("Include at least one shot before extending the film.");
  const beats = makeStoryboard(p, 60);
  const duration = (target - current) / count;
  const continuations = [
    `${p.cast.first} continues the activity already underway, moving slowly and naturally. ${p.cast.second} watches closely and leans in to help.`,
    `${p.cast.second} makes a small helpful adjustment to a prop already in the scene. ${p.cast.first} pauses and looks toward its companion.`,
    `Both animals pause. ${p.cast.second} tilts its head and blinks; ${p.cast.first} gives a curious sideways glance before returning to their activity.`,
    `${p.cast.first} carefully resumes the shared activity. ${p.cast.second} steadies an existing prop with a paw. Keep every object in its established position.`,
    `The two animals settle side by side and inspect their progress. ${p.cast.second} leans closer, then looks up at ${p.cast.first}.`,
    `Both animals relax together, sharing a quiet, contented glance. Subtle breathing, blinking and ear movement; the scene comes to a gentle close.`,
  ];
  let parent = last;
  return Array.from({ length: count }, (_, i) => {
    const beat = beats[Math.round(((i + 1) / count) * (beats.length - 1))];
    const s = {
      ...beat,
      id: uid(),
      duration,
      sourceDuration: duration,
      in: 0,
      out: duration,
    };
    if (mode === "continuation")
      Object.assign(s, {
        title: `Continuation ${i + 1}`,
        setting: last.setting,
        image: last.image,
        action: continuations[Math.min(5, Math.floor((i * 6) / count))],
        camera: "locked",
        continueFrom: parent.id,
        needsFrame: false,
      });
    parent = s;
    return s;
  });
}
export function subtitleFile(p) {
  let time = 0;
  const stamp = (t) => {
    const ms = Math.round(t * 1000);
    return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
  };
  return selectedShots(p)
    .map((s, i) => {
      const start = time;
      time += shotFrames(s) / EXPORT_FPS;
      return `${i + 1}\n${stamp(start)} --> ${stamp(time)}\n${s.caption}\n`;
    })
    .join("\n");
}
