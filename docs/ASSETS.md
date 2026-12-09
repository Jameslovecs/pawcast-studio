# Original assets and generation prompts

All final assets are stored in `public/cinema/`. Built-in image generation was used for the three PNG first frames; no external image API key or paid video provider was used. The original generated files were copied into the repository, leaving the originals in Codex's generated-image directory.

| Asset                       | Origin                                      | Purpose                                                                  |
| --------------------------- | ------------------------------------------- | ------------------------------------------------------------------------ |
| `cats-midnight-noodles.png` | Built-in OpenAI image generation            | Original master cat duo and noodle-stall first frame                     |
| `cats-noodle-taste.png`     | Built-in image edit referencing the master  | Same duo, closer humorous food scene; a still, not footage               |
| `dogs-morning-bakery.png`   | Built-in OpenAI image generation            | Original master dog duo and bakery first frame                           |
| `cats-greenhouse.webp`      | FLUX.2 Klein 4B reference edit              | Runtime scene-change experiment; a still, not footage                    |
| `cats-noodles.mp4`          | Wan2.2 A14B + Lightx2v                      | Original 3.5625-second cat take, 480 × 832, 16 fps                       |
| `dogs-bakery.mp4`           | Wan2.2 A14B + Lightx2v                      | Original 3.5625-second dog take, same format                             |
| `cats-finished.mp4`         | Exported from the actual Pawcast browser UI | Cat take with caption and original synthesized music, 720 × 1280, 24 fps |
| `dogs-finished.mp4`         | Exported from the actual Pawcast browser UI | Dog take with caption and original synthesized music, same export format |

The original scene compositions deliberately differ from the reference channel. No channel media, logos, music or photographs are bundled. Repeated copies used during sequence QA are not included as additional generated samples.

## Cat master prompt

Use case: photorealistic-natural. Portrait first frame for an original cinematic pet video. Exactly TWO lifelike adult cats operating a tiny midnight noodle stall in a richly detailed rainy East Asian street market, realistic live-action still, not illustration or CGI. White shorthair with a small charcoal patch on one ear and pale green eyes on the left, wearing a sage linen apron; round ginger tabby with amber eyes on the right, wearing a faded terracotta apron. Realistic feline proportions, fur, whiskers and front paws, no human hands. White cat holds the handle of a wooden ladle resting in a steaming metal noodle pot; ginger cat steadies a blue ceramic ramen bowl, looking toward its companion. Eye-level medium-wide shot. Damp worn wood counter, bowls, scallions, shiitake mushrooms, chopsticks and bamboo basket in foreground; glowing stove and steam in midground; deep wet street, soft awnings, warm lanterns and layered bokeh behind. Natural rain reflections, uneven textures, subtle film grain, 35mm depth. Vertical 9:16. No text, logos, watermarks, extra cats, toy styling, caricature, human fingers or collage.

## Cat taste-test edit prompt

Use the cat master as the identity and location reference. New tighter angle: ginger tabby in terracotta apron on the right leans forward to sniff the blue bowl, with noodles comically dangling on its nose. White cat with the same charcoal ear patch, green eyes and sage apron on the left looks toward its companion with one paw touching the bowl. Both heads and paws visible. Detailed bowl, chopsticks, mushrooms, scallions, wet timber and steam; the same lantern-lit market behind. Preserve feline anatomy, exact coats, eye colors, aprons and scene continuity. Vertical 9:16, live-action 35mm frame. No text, extra animals, human hands, cartoon, CGI or watermark.

## Dog master prompt

Photorealistic original cinematic first frame, vertical 9:16. Exactly two realistic adult dogs working a neighborhood bakery at dawn: gentle golden retriever in a faded navy linen apron on the left; black-and-white border collie with upright ears in an ochre apron on the right. Real canine heads, fur, noses and paws, no human hands or CGI. Both at a flour-dusted wood workbench: retriever steadies a bowl of dough, collie leans toward a tray of imperfect croissants with a paw near a rolling pin. Foreground flour, rolling pin, towel, mugs, butter and rustic bread. Copper espresso machine, hanging pans, tiled walls, window onto a waking city, blurred bicyclists, early sunbeams, dust and soft steam. Layered eye-level 35mm live-action frame, natural colors, handmade food, cozy humorous mood. Both heads, torsos and paws visible. No text, logos, watermark, extra dogs, cartoon or toy styling.

## Actual motion prompts

Cat: A continuous cinematic live-action shot of exactly two realistic cats running a noodle stall in rain. The white cat slowly stirs noodles with the wooden ladle, moving its paw and forearm. The ginger cat slides the blue bowl slightly toward it, looks down, then looks at its companion. Natural blinking and ear twitches. Steam curls from the boiling pot, fire flickers beneath it, rain falls in the deep lantern-lit street. Gentle camera push forward. Preserve identities, realistic paws, fur, sage/terracotta aprons and detailed setting. Believable prop contact. No cuts, text or speech.

Dog: A continuous live-action shot of exactly two realistic dogs running a sunny bakery. The retriever slowly kneads dough with both front paws. The collie tilts its head toward the croissants, then nudges the rolling pin. Ears and noses move naturally; they glance at each other. Flour floats in sunlight, steam rises from the espresso machine, pedestrians move softly outside. Slow camera push. Preserve identities, markings, navy/ochre aprons, canine paws, bakery and food. No human fingers, text, speech or cuts.

Wan parameters: `steps=4`, `duration_seconds=3.5`, `guidance_scale=1`, `guidance_scale_2=1`, `seed=375912`, `randomize_seed=false`. Negative prompt excluded cartoons, plastic/toys, extra animals/limbs, deformed anatomy, subtitles, text, watermark and frozen/static imagery.

## Greenhouse reference edit

The same two cats from the master sit in a richly detailed greenhouse at sunrise with seedling trays, terracotta pots, dew-covered glass, wooden benches and gardening tools. Preserve faces, coats, proportions and aprons. The white cat waters a plant with a small metal watering can held by feline paws; the ginger cat paws a tomato. Warm natural light, realistic fur, detailed depth, exactly the two cats, no humans, extra animals, human hands, text or watermarks. Change the environment while retaining the duo. Vertical 9:16, medium-wide composition.

FLUX parameters: distilled mode, four steps, seed 375913, 576 × 1024, guidance 1. Visual inspection found the ear patch/aprons retained, with some face/proportion drift.
