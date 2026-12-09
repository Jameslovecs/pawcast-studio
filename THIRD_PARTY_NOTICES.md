# Third-party notices

Pawcast's code and synthesized music are MIT licensed. Original generated samples are provided for editing and sharing without claims of exclusivity or third-party IP clearance. Dependencies and model providers retain their own licenses:

- [Three.js](https://github.com/mrdoob/three.js), MIT. Copyright Three.js authors.
- [Mediabunny](https://github.com/Vanilagy/mediabunny), MPL-2.0. Copyright Vanilagy. The package source is unmodified; matching package source is available in the npm release and upstream repository. A copy of MPL-2.0 is in `public/licenses/mediabunny-LICENSE`.
- [Lucide](https://github.com/lucide-icons/lucide), ISC. License in `public/licenses/lucide-LICENSE`.
- [Vite](https://github.com/vitejs/vite), MIT. Development/build tool.
- [DM Sans](https://fonts.google.com/specimen/DM+Sans) and [Manrope](https://fonts.google.com/specimen/Manrope), SIL Open Font License 1.1. Font files are self-hosted. License text in `public/licenses/`.
- [ffmpeg-static](https://github.com/eugeneware/ffmpeg-static) is development-only and is not distributed in the site bundle. Its downloaded FFmpeg binary has its own license/build configuration. It is used for independent QA, not runtime encoding.

No third-party video, reference-channel character art, or commercial music is bundled.

## Generative providers

- [Wan2.2](https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B), Apache-2.0; the public runtime uses [prithivMLmods/Wan2.2-Fast](https://huggingface.co/spaces/prithivMLmods/Wan2.2-Fast) with Lightx2v acceleration. Model weights are not bundled.
- [FLUX.2 Klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), Apache-2.0; reference-image editing uses [Upsampler's Space](https://huggingface.co/spaces/Upsampler/flux-2-klein-4b). Weights are not bundled.
- Master first frames were created with OpenAI's built-in image-generation tool. Provenance and prompts are in `docs/ASSETS.md`.
- Runtime generation is subject to the named services' terms, quotas and availability. Pawcast is not affiliated with their maintainers.
