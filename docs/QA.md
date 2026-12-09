# Release verification

Tested December 8, 2026, on macOS with Chrome. This record describes actual checks, not a promise of compatibility with every browser.

## Automated checks

`npm test`: nine tests passed, covering all story starters, topic routing, exact shot boundaries, even codec dimensions for every aspect ratio/resolution, Unicode shared-link round trips, malformed imports/unsafe source schemes, SRT timing, production prompts, and facial/model bounds across both species and all nine actions.

`npm run build`: production static bundle built successfully. Rollup reports non-blocking annotation warnings from the upstream Mediabunny package and a chunk-size advisory for Three.js.

`npm audit`: zero known vulnerabilities at release installation. CI also checks production dependencies.

## End-to-end browser checks

- Opened studio, inspected actual cats in the desk set, and inspected dogs in the garden set.
- Generated the default four-scene script; changed templates, species, settings and aspect ratio.
- Exported and downloaded a **720 × 1280, 16-second cat MP4**. Browser reported a playable 16.064-second container, 720 × 1280 video, readyState 4 and no decode error. Played it in the built-in result player.
- Independently decoded the downloaded file with FFmpeg with no errors. Metadata: **H.264 High / yuv420p, 24 fps, AAC-LC stereo at 48 kHz**. Small audio padding accounts for the container being slightly longer than the 16-second visual track.
- Exported/downloaded the dog film as **720 × 720 MP4** and **720 × 720 WebM**. Both were independently decoded with FFmpeg without errors. WebM uses VP9/Opus.
- Attached an original sample MP4 to scene 1 using the native file picker. The app displayed its filename and media controls.
- Exported the mixed imported/animated sequence as **1080 × 1080 MP4**, about 10.1 MB, with no browser errors.
- Saved the project, reloaded, and confirmed its attached clip restored from IndexedDB.
- Started another export, clicked Cancel, and observed “Export cancelled. Your project is safe.”
- Checked live headline retrieval: dated Hacker News stories, point counts, source links, and “Use idea” buttons rendered.
- Checked a **390 × 844** viewport: page scrollWidth equaled viewport width (390), with the preview and editor stacked and controls accessible. Reset viewport after the check.
- Saved a project to the library and observed persistence across reload. Shared project encode/decode is covered by automated tests; the UI presents the link explicitly.

## Defects found and fixed during QA

- A mouth-animation scale assignment replaced the mesh's base scale and obscured the character face. Fixed the relative scaling and added an animation-bounds regression test.
- Explicit hardware-only VP9 selection failed on the test device. Changed to browser-selected hardware/software encoding and successfully re-exported WebM.
- Format selection could be overwritten while codec probes were pending. Format controls are now disabled until probing completes.
- Fonts were initially fetched from Google. They are now bundled locally.
- Increased interface label sizes and contrast; fixed an oversized desktop canvas layout.
- Result-video playback now pauses when the dialog closes.

## Verification limits

Safari, Firefox, physical Android/iOS devices, and low-memory devices were not individually tested. Availability checks gate exports, but cannot guarantee every device can finish a large 1080p job. Use 720p in current desktop Chrome or Edge as the fallback.

The extension's automated file-chooser API required an unenabled file-URL permission; the native macOS picker was used instead. No browser permission was changed.

No photorealistic generative model or external paid API was invoked. The reference-like cinematic workflow is import/edit/export of separately produced footage, not built-in image-to-video inference. No X post was sent.
