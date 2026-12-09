# Reference study and rendering decision

Reviewed December 8, 2026 (America/Los_Angeles).

## What was actually inspected

- [Maoziqi's supplied YouTube channel](https://www.youtube.com/@maoziqi59), opened in a browser. Its visible catalog includes farming, cooking, fishing, honey, hotpot, and a farmers-market short. The primary page had more videos than an older search index; no audience-size inference was used for product decisions.
- [“what are they cooking??”](https://www.youtube.com/shorts/lD62pHPrS3A), played in-browser and visually inspected at multiple points. Observed: a white cat and orange cat, realistic animal textures, everyday market surroundings, physical interaction, rapid scene changes, and exaggerated comic behavior. This was a visual sample, not a frame-by-frame audit of the whole channel.
- The channel's catalog links [“xiaobai & dahuang's farm life”](https://www.youtube.com/shorts/M6hDCcIY8L8) and [“Another day to cook a good meal”](https://www.youtube.com/shorts/n8_LU72-sR8) establish recurring everyday-life subjects. These were catalog observations, not claims of having watched those full videos.
- [A November 2026 critical review](https://tychyedinburgh.co.uk/2026/11/09/mao-ziqi-critiqued-and-considered/) discusses the duo, the associated Prometheu5 account, and audience reactions. This is commentary, not verified financial/production reporting; its speculation about ownership and revenue is not used here.

## What the product takes from the idea

A recognizable duo is more useful than generating unrelated animals each time. A four-beat short needs a hook, an attempt, a reversal, and a payoff. Mundane tasks provide immediately readable situations. The personality contrast creates reusable comedy. Caption-led reactions adapt that structure to a social timeline.

Pawcast uses original stylized characters and sets. It copies no reference footage, music, name, or exact character artwork. Gentle endings replace the reference sample's rougher slapstick. Two dogs are a first-class alternative, not a filter over a cat video.

## Why the shipped renderer is not a diffusion video model

The explicit constraints were: an immediately usable public website, free first, no paid service enabled without approval, and real downloadable video. A public GPU video service cannot be honestly promised as unlimited and free without a provisioned compute provider and budget.

The [Wan2.2 upstream project](https://github.com/Wan-Video/Wan2.2) is an open video model with GPU deployment requirements; open weights do not supply free hosted inference. The reviewed [fal Wan endpoint](https://fal.ai/models/fal-ai/wan/v2.2-a14b/image-to-video) is a separate hosted service, requires sign-in, and displayed an upcoming removal notice. No account, paid inference call, or credentials were created for it.

The stable free path is deterministic Three.js animation with WebCodecs and [Mediabunny](https://mediabunny.dev/guide/writing-media-files) for video encoding/muxing. This provides instant character consistency, deterministic revisions, cancellation, and a real MP4 on the visitor's device. The resulting style is visibly animated and is described that way throughout the app.

## Cinematic workflow supported today

1. Set the duo, story, and four shots in Pawcast.
2. Export the production pack, including the same character descriptions for every shot.
3. Generate or film clips separately using a tool and budget you select.
4. Attach one clip to each Pawcast scene. The editor crops, times, captions, scores, and exports the final movie.

The app does not connect directly to that external generation step. Prompt packs and importing clips are working features, not a claim of built-in photorealistic generation.

## Next integration boundary

A future generative backend should use server-only credentials, asynchronous jobs, character reference assets, per-user quotas, cancellation, retention controls, and a cost estimate before the first paid run. It should not rely on anonymous public demo endpoints or silently charge an owner key for unlimited visitors.
