# Pawcast Cinema

**A world in two paws.** A working English-language studio for cinematic videos with two realistic cats or dogs.

- [Live public studio](https://pawcast-studio.jamesbonds520.chatgpt.site)
- [Original cat footage](https://pawcast-studio.jamesbonds520.chatgpt.site/cinema/cats-noodles.mp4)
- [Original dog footage](https://pawcast-studio.jamesbonds520.chatgpt.site/cinema/dogs-bakery.mp4)
- [Public source](https://github.com/Jameslovecs/pawcast-studio)

Version 2 replaces the original procedural 3D experience with **real generative footage**. The included videos were generated with Wan 2.2, not animated stills or a 3D renderer. First-frame artwork is original; no reference-channel footage is included.

## Try it immediately

1. Open the studio. The cat film has genuine footage ready to play.
2. Use **New film** to switch to the dog duo. Both presets contain one original 3.56-second clip.
3. In **Finish**, edit captions, trim, choose a soundtrack and aspect ratio.
4. Choose **Export film → Render film → Download MP4**.
5. Copy the X caption, open the composer, and attach the downloaded film yourself.

Editing, sample footage, imports, backups and exports need no account or GPU allocation. Export runs on the visitor's device. Current desktop Chrome or Edge is recommended.

## Generate new footage

1. Choose a scene from **Scene library**, or import a first-frame image.
2. Describe a location and one clear action for each animal.
3. **Reimagine frame** creates a new setting using the master duo reference (FLUX.2 Klein 4B).
4. **Generate video** animates the current frame (Wan 2.2 A14B + Lightx2v).
5. Arrange, trim and caption up to 32 shots, with a two-minute export limit. Previous takes remain available.

Each frame edit uses the original master duo image, reducing cumulative character drift. Identity and anatomy are still probabilistic; inspect each take.

**Free GPU inference is experimental, quota-limited capacity, not guaranteed production infrastructure.** Requests go directly to public Hugging Face Spaces. Anonymous allocation is small and shared by IP. Wan reserves 120 GPU seconds upfront; a prior image edit can leave too little allocation for a video even if some GPU time remains. Actual provider errors are shown, uncertain jobs are not retried automatically, and completed work is preserved.

An optional **free personal Hugging Face read token** uses the account's larger daily allocation. It is kept only in memory, never in browser storage, project backups, servers or the repository. `whoami-v2` must explicitly report a free personal account; PRO, organization and unknown billing status are rejected to avoid metered overage. No paid provider is enabled. Authenticated inference was not tested with an actual user token; the account guard and CORS were checked.

Keep the tab open during generation. Results are not durably replayable after disconnect. **Stop waiting** sends best-effort cancellation, but running GPU work and quota use may continue.

## Make it longer (v2.1)

- **Make it longer** adds a plan after your current sequence. Pick 15, 30 or 60 seconds, or extend up to two minutes.
- **Continue the scene** extracts the linked previous clip’s final frame at its trimmed out-point, then uses that image to generate the next clip. It does not repeat or slow down the old video. Continuity is model-dependent, not guaranteed.
- **New scenes** creates each first frame from the original character reference before animating it.
- **Story brief** offers 15/30/60-second outlines with 3/6/12 distinct story beats. These are editable local templates, not an LLM-generated script.
- **Generate remaining shots** reviews the workload, then runs sequentially. Each completed frame and clip is saved immediately. A quota/network error stops the queue. Reopening and starting again skips completed clips and retains prepared frames. An interrupted provider job itself is not resumable.
- The progress strip separates **footage ready** from **planned runtime**. A plan is not a completed video. Keep linked continuation shots in order; broken dependencies stop before GPU submission.

Existing v2 projects and backups remain compatible. Requested film lengths are targets: source availability and 24 fps rounding can slightly change the final duration. SRT timestamps use the same frame rounding as video export.

The 30-second and 60-second export paths were verified with repeated sample footage explicitly labeled as QA fixtures. Those files are not presented as new AI narratives. A fresh longer sample remains blocked by the exhausted free generation allowance; no paid service is enabled.

## Features

- Original cat and dog duos, detailed photoreal scenes, reference-based image editing and real video generation.
- New takes of 2, 3.5 or 5 seconds, editable actions and camera direction.
- 15/30/60-second story scaffolds, final-frame continuations, and a resumable sequence workflow that skips saved clips.
- Optional recent Hacker News headlines with source links; these are not X trends.
- First-frame/video imports, previous takes, shot ordering, duplication, trimming and exclusion.
- 9:16, 4:5, 1:1 and 16:9; captions with style/placement controls.
- Original synthesized instrumental soundtracks. Imported audio is replaced by the selected soundtrack.
- MP4/H.264/AAC and WebM/VP9/Opus at 720p or 1080p. Upscaling does not add source detail.
- Autosaved project library, IndexedDB media, portable `.pawcast` backups including generated/imported files.
- SRT, source clip, production-prompt and X-caption exports.
- Responsive layout, labeled controls, keyboard navigation, native dialogs and cancelable exports.

## Run locally

Use Node.js 22.12+ and npm.

```sh
git clone https://github.com/Jameslovecs/pawcast-studio.git
cd pawcast-studio
npm ci
npm run dev
```

Open the printed URL, normally `http://127.0.0.1:5179`. No environment file, server or owner API key is required.

```sh
npm test
npm run build
npm run preview
```

`ffmpeg-static` is development-only for independent output QA and is not shipped to browsers. The historical v1 renderer remains in source/tests but is not the v2 entry point or main bundle.

## Deploy for free

Upload `dist/` to an HTTPS static host. For a subdirectory, build with `npm run build -- --base=/your-path/`. HTTPS or localhost is needed for WebCodecs and clipboard APIs.

`.openai/hosting.json` identifies the owner's Sites project; forks must replace/remove that identity. The optional GitHub Pages workflow is manually dispatched and uses the repository's built-in `GITHUB_TOKEN`, with no personal secret. Production is hosted with Sites.

## Architecture

| File                      | Responsibility                                                                 |
| ------------------------- | ------------------------------------------------------------------------------ |
| `src/cinema/main.js`      | Interface, project management, preview and generation/export flows             |
| `src/cinema/model.js`     | Validated schema, presets, character/scene prompts, timing and story scaffolds |
| `src/cinema/providers.js` | Actual Gradio APIs, SSE, quota errors, cancellation, free-account guard        |
| `src/cinema/sequence.js`  | Saved sequential generation, continuation dependencies and recovery            |
| `src/cinema/storage.js`   | LocalStorage metadata, IndexedDB binaries, portable backups                    |
| `src/cinema/render.js`    | Media validation, aspect ratios and caption compositing                        |
| `src/cinema/export.js`    | Mediabunny frame decoding and WebCodecs MP4/WebM output                        |
| `src/audio.js`            | Original stereo synthesis                                                      |
| `docs/RESEARCH.md`        | Reference observations, real model experiments and limits                      |
| `docs/QA.md`              | Actual verification and untested boundaries                                    |
| `docs/ASSETS.md`          | Original asset provenance and prompts                                          |

Export decodes actual footage in timestamp order, applies trims/cropping/captions, then encodes at 24 fps with a synthesized soundtrack. It does not record the screen or replace motion with a slideshow.

## Privacy and persistence

No analytics or Pawcast servers hold project data. Fonts are local. Generation sends the chosen reference image and prompt to the named public Hugging Face Space; third-party retention and terms apply. The optional news feed contacts `hn.algolia.com` only on request.

Clearing browser data removes projects and media. Back up important work. Backups contain generated/imported media and references to bundled assets, never credentials. External composer and source links open only on user action. Nothing is posted automatically.

## Current boundaries

- Shared GPUs can sleep, change or exhaust quota. No paid capacity, uptime SLA, background generation or cloud sync.
- Included clips are independent short samples, not complete 15-second narratives. Longer films need additional generated/imported shots. Repeated footage is not presented as newly generated scenes.
- Free motion sources are 480 × 832 at 16 fps; larger exports do not invent source detail.
- Complex paw/prop interactions and character identity can drift; top commercial-model quality is not guaranteed.
- No voice generation, lip sync, source-audio mixing, automatic posting or social-trend scraping.
- Imports: 40 MB/90 seconds per video, 12 MB/8192 pixels per image. Portable custom-media backups: 80 MB.
- V1 data is retained separately; old JSON is not silently converted to v2.

A paid production lane would require server-side keys, per-user quotas and explicit spending approval. Do not embed a shared paid-provider key in this static site.

## License

Code and original synthesized music: MIT. Original generated samples are provided for editing/sharing without claims of exclusivity or third-party IP clearance. See [Third-party notices](THIRD_PARTY_NOTICES.md). Users must have rights to imported media.
