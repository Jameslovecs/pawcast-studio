# Pawcast Studio

**Two little characters. One real video.** A free, browser-local studio for making short animated stories with two cats or two dogs.

- **Live studio:** https://pawcast-studio.jamesbonds520.chatgpt.site
- **Example MP4:** [The AI coworkers](https://pawcast-studio.jamesbonds520.chatgpt.site/samples/ai-coworkers-cats.mp4)
- **Source:** https://github.com/Jameslovecs/pawcast-studio

> This release creates original **stylized 3D animation**, not photorealistic AI-generated footage. Story drafting uses editable templates, not a hosted language model. There is no paid service, API key, external video generation, or account requirement. You can attach separately generated clips to make cinematic edits.

## Make your first video

1. Choose a story starter or enter an idea. Click **Create my story**.
2. Under **Cast**, choose two cats or dogs, names, coats, and scarf colors.
3. Pick a setting, mood, duration, aspect ratio, soundtrack, and optional handle.
4. Click any of the four storyboard cards. Edit both lines, the action, and camera.
5. Play the preview. Sound is initially off; use the speaker button to hear it.
6. Click **Export video → Render video → Download MP4**. Copy the caption and attach the video yourself in X.

The default movie is 16 seconds, 720 × 1280, 24 fps. MP4 uses H.264 video and AAC stereo audio; WebM uses VP9 and Opus. 1080p and 12/20/24-second exports are also available. Encoding runs on the visitor's device, so performance and available formats depend on the browser. Current desktop Chrome or Edge is recommended. The export dialog probes codec availability and reports unsupported configurations.

## Features

- Original rigged cat and dog duos with consistent appearance across shots.
- Four physical sets: startup desk, little kitchen, backyard, corner café.
- Nine actions and four camera choices; animated expressions, gestures, tail movement, and celebrations.
- Ten topical story recipes plus a generic reaction story, three tones, and editable variations.
- Optional real headline search from the public Hacker News Algolia API. Source links and dates are shown. These are not X trends, and headlines are not fact-checked by the app.
- 9:16, 4:5, 1:1, and 16:9 composition; baked captions; optional title and handle; no export watermark.
- Two original synthesized instrumental scores. No copyrighted recordings or speech synthesis.
- Image and video imports per shot, locally decoded, cropped to fill. Short clips loop; imported audio is muted. Selected soundtrack remains available.
- Autosaved draft, saved-project library, JSON backup/import, local media persistence in IndexedDB.
- Shareable project links with the full editable script/settings. **Uploaded media is not included.**
- MP4/WebM, PNG poster, SRT subtitle, and per-shot production-prompt exports.
- Responsive interface, labeled controls, keyboard focus, native dialogs, cancelable rendering.

## Run locally

Use Node.js 22.12+ (or a compatible recent Node 24/25) and npm.

```sh
git clone https://github.com/Jameslovecs/pawcast-studio.git
cd pawcast-studio
npm ci
npm run dev
```

Open the printed localhost URL, normally http://127.0.0.1:5179. No `.env` file or credentials are needed.

```sh
npm test
npm run build
npm run preview
```

`ffmpeg-static` is a **development-only** dependency for validating downloaded files. It is not sent to browsers and is not needed by the product's runtime.

## Deploy for free

The application is a static site. Upload the contents of `dist/` to an HTTPS static host. It needs no server, database service, cloud GPU, or runtime secrets. Set Vite's `base` if hosting in a URL subdirectory. HTTPS (or localhost) is required for WebCodecs and clipboard APIs.

The checked-in `.openai/hosting.json` points to the owner's Sites deployment. Other users should remove/replace that project ID rather than attempting to deploy to it. The optional GitHub Pages workflow is manually dispatched; it uses the repository's `GITHUB_TOKEN`, not a personal secret. Enable Pages with “GitHub Actions” as its source before running it.

## Architecture

| File | Responsibility |
|---|---|
| `src/main.js` | Studio interface, bounded interactions, browser persistence, export flow |
| `src/story.js` | Project schema, validation, topic recipes, shot timing, SRT/prompts/sharing |
| `src/renderer.js` | Original Three.js models, procedural sets, deterministic poses, 2D compositing |
| `src/audio.js` | Original stereo synthesis and audio preview |
| `src/export.js` | Codec probes, frame-by-frame WebCodecs encoding and Mediabunny muxing |
| `src/storage.js` | LocalStorage projects and IndexedDB media |
| `tests/story.test.js` | Schema, timing, sharing, dimension, subtitle, and model-animation regressions |
| `docs/RESEARCH.md` | Reference observations and the free-rendering decision |
| `docs/QA.md` | Actual test record and remaining limits |

Every frame is rendered at an explicit timestamp rather than recording a real-time screen capture. This gives a consistent 24 fps output independent of render speed. Media is sought to the corresponding shot timestamp before compositing. Encoders receive backpressure; rendering can be canceled. Source geometries are released when replacing a set or cast.

## Privacy and data

No analytics. Fonts and dependencies are bundled locally. Nothing is sent to an AI provider. The optional headline finder sends search queries to `hn.algolia.com`; external source links and X open only on user action. Hosting providers may keep standard request logs.

Drafts and projects live in this browser's LocalStorage. Clips live in IndexedDB. Clearing site data deletes them. JSON backups contain script/settings, **not** the clips; keep originals. Shared links encode text/settings in the URL fragment and are readable by anyone who receives them. They contain no media or secrets.

## Current boundaries

- No built-in photorealistic text-to-video or image-to-video model, voice-over, automatic social posting, cloud project sync, or collaborative editing.
- Four equal-length shots per film. The visual vocabulary is a bounded set of actions, not arbitrary prompt-following animation.
- Cropping is centered; there is no manual trim, audio import, or pan-and-scan editor.
- Large 1080p exports can stress older phones. Try 720p on desktop if a device fails to encode.
- Character captions are not lip-synced voices. The face motion is expressive animation only.
- Project links cannot carry video files. Recipients see the default animation until they attach their own media.

For photorealistic footage, use **Production pack**, generate or film the four shots separately, then attach them here. A future provider integration should be server-side, quota-limited and enabled only with explicit cost approval. Do not put API keys in browser code or commit secrets.

## License

Project code, models, procedural music, and original sample videos: MIT. Third-party licenses are preserved in `THIRD_PARTY_NOTICES.md` and dependency packages. Mediabunny is MPL-2.0; its source is not modified. DM Sans and Manrope are OFL-1.1. You are responsible for rights to media you import.
