# Reference study and technical decision

## Observed reference

The supplied [Maoziqi channel](https://www.youtube.com/@maoziqi59) and several Shorts were inspected directly in the browser. No reference footage was downloaded or reused.

- [Fishing/boat story](https://www.youtube.com/shorts/vlP3-uiXd0g): recurring white and ginger cats, patterned shirts, realistic boat/water, shore vegetation and detailed food preparation; varied shot scales and locations.
- [Cooking story](https://www.youtube.com/shorts/n8_LU72-sR8): textured courtyard, stove/pot, steam, bowls, close paw-and-prop action, then a two-character serving moment.
- [Market story](https://www.youtube.com/shorts/lD62pHPrS3A): layered market stalls and props, realistic depth, recurring duo and physical comedy.

The pattern is **recognizable duo → concrete activity → complication → visual payoff**. Rich locations and actual motion are essential. V1's simple procedural 3D mascots did not satisfy this requirement and were replaced as the main experience.

## Original direction

Miso (white cat, charcoal ear patch, sage apron) and Mochi (ginger tabby, terracotta apron) run a rainy midnight noodle stall. Maple (golden retriever, navy apron) and Scout (border collie, ochre apron) work in a dawn bakery. Images and footage are original; reference-channel characters, music and assets are not copied.

Master first frames were created with the built-in OpenAI image tool. Each new scene references the master duo image rather than chaining previous edits. Short, specific physical actions are more reliable than asking five seconds of footage to perform a whole plot.

## Real experiments — December 8, 2026 Pacific

| Experiment                                                   | Result                                                                                    |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Cat noodle stall / Wan2.2 A14B + Lightx2v                    | Success in 20.76s; H.264, 480 × 832, 16 fps, 3.5625s                                      |
| Dog bakery / same model                                      | Success in 20.95s; same dimensions, rate and duration                                     |
| Cat duo moved to greenhouse / FLUX.2 Klein 4B reference edit | Success in 10.03s; 576 × 1024 WebP; markings/apron colors retained, some proportion drift |
| Third Wan request                                            | Quota rejection: 120s requested, 45s left; no automatic retry                             |
| Browser request after quota exhaustion                       | Explicit run-limit error; existing footage retained and exportable                        |

Contact frames showed actual changing cat paw/ladle/head positions and environmental motion. The greenhouse is explicitly a still first frame, not video.

## Free inference path

- [Wan2.2-Fast Space](https://huggingface.co/spaces/prithivMLmods/Wan2.2-Fast): documented base64 image-to-video API.
- [Upsampler FLUX.2 Klein 4B](https://huggingface.co/spaces/Upsampler/flux-2-klein-4b): upload plus reference-image edit API.
- [Spaces API documentation](https://huggingface.co/docs/hub/spaces-api-endpoints), [ZeroGPU allocations](https://huggingface.co/docs/hub/spaces-zerogpu).

Both accepted the public Pawcast origin through CORS, including authorization headers. Direct browser requests use visitor allocations. No account/IP rotation, quota evasion or automatic retries are used. Optional free-account credentials stay in memory; PRO/unknown billing plans are rejected.

These are community research demos with no production uptime guarantee. Wan's fixed 120s reservation may reject another request despite much shorter actual execution. SSE results are consumptive: a disconnected browser cannot reliably resume. Cancellation is best effort; completed assets are saved immediately.

## Product implications

Included real footage remains editable/exportable without inference. Users can import media, preserve takes, arrange/trim/caption a sequence and export a standard MP4. First frames and finished footage are distinguished; unfinished shots cannot silently become a final video.

Repeatable high-quality multi-shot production still needs commercial or owned GPU capacity. No paid path has been activated. The owner was asked separately about a one-time capped paid experiment; absent approval, this release remains free.
