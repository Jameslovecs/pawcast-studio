# Version 2 verification

Tested December 8, 2026 Pacific, on macOS/Chrome. This records observed behavior, not a compatibility guarantee.

## Actual generative inference

- Generated the original cat and dog MP4s with the documented Wan2.2-Fast API, anonymously and without payment. Each completed in approximately 21 seconds.
- Generated a new greenhouse scene from the original cat reference with FLUX.2 Klein 4B in approximately 10 seconds. Visually inspected identities, paws, props, lighting and environment.
- Independently inspected changing frames in the cat footage: paw/ladle/head positions change; the scene is not an animated still. Played and visually inspected the dog footage in the browser.
- Confirmed actual free-quota rejection. No automatic retry or quota bypass occurred.
- Confirmed CORS from the public Pawcast origin for generation, uploads, generated image retrieval, and authorization/content-type preflights.

## Browser flow

- Opened the rebuilt studio on genuine cat footage, played it, edited captions and added another shot.
- Exported/downloaded single-shot cat and dog films at 720 × 1280 as MP4.
- Exported a two-shot test sequence with different captions; independently inspected frames from both sections. This reused source footage only for editor QA, not as a claimed new generated narrative.
- Detected a trim field that did not update project state on immediate export; changed it to update on input, then verified the duration changed from 7.1s to 6.1s and the resulting visual output was 6.2s at 24 fps.
- Verified the original cat and dog exports independently with FFmpeg: H.264 High/yuv420p, 24 fps, AAC-LC stereo/48 kHz, no decode errors. Small AAC padding accounts for the container being slightly longer than the visual track.
- Checked actual quota-error handling through the browser: the message was shown and both existing clips remained ready/exportable.
- Refreshed and recovered the saved project, duplicate shots and edited captions.
- Switched to a new dog project while retaining the cat project in the library.
- Downloaded a `.pawcast` backup and inspected its format, species and shot metadata.
- Created a new three-shot story scaffold; verified it contains first frames, no fabricated footage, and export is blocked until clips exist or unfinished shots are excluded.
- Checked a 390 × 844 responsive viewport: preview, captions, editor fields and navigation remained usable. Reset the viewport afterward.
- Checked landscape preview sizing and corrected its aspect-ratio constraints.
- Browser console checks showed no runtime errors during these flows.

## Automated checks

17 tests cover eight new Cinema cases plus nine historical v1 regressions. New checks cover real bundled MP4 signatures, both casts, imported URL/secret exclusion, trim boundaries, excluded shots, prior-take references, oversized projects, explicitly ungenerated storyboards, SSE parsing and quota classification, and rejection of PRO/unknown billing status before accepting a free token.

Production build succeeded. The upstream Mediabunny package emits non-blocking Rollup annotation warnings. Production dependency audit reported zero vulnerabilities.

## Verification boundaries

- The anonymous GPU allocation was exhausted after the real CLI/API experiments. The browser's real failure path was exercised; a completed new generation through the final browser UI could not be repeated within that allocation.
- Optional authenticated generation was not exercised with an actual user token. Account classification was tested with isolated responses, and authorization CORS was verified.
- Version 2 custom media import/backup restoration was not exercised through the automated browser file picker; that extension permission was unavailable in the earlier session. V1's native file-picker workaround was tested, but is not treated as v2 verification. V2 schema and asset handling have automated coverage.
- Safari, Firefox, physical iOS/Android, low-memory hardware and the v2 WebM path were not separately exercised. Codec checks report unsupported output; use current desktop Chrome/Edge and MP4/720p as the baseline.
- Samples are short independent takes, not completed 15-second stories. Longer consistent films need additional model allocation and visual review.
- No paid generation, subscription, X post or automatic social publishing occurred.

Original ready-to-share sample exports are in `public/cinema/cats-finished.mp4` and `public/cinema/dogs-finished.mp4`. The raw model outputs remain separately available.
