# Soft 3D v2 · plush: pre-rendered sprite pipeline

**Status:** Design Lab experiment. It is selectable next to flat Concept A (the default) and Soft 3D v1 (clay), which are kept for comparison:

- Concept A Evolution: `?style=plush`, or Design Lab → *Visual style*.
- `podi.html`: Rendering → *Soft 3D v2 · plush*.

Nothing here is approved. Final character art still needs owner-supplied or commissioned originals, and the brand decision must be recorded in `DECISIONS.md`. `PROGRESS.md` and `DECISIONS.md` were not updated in this pass, because it was limited to `design/mockups/`.

## Visual direction

The look takes its cues from the style reference `reference/podi_style_reference.*`:

- plush, velvet material
- soft rounded volumes
- ambient occlusion where parts meet
- tiny glossy bead eyes and a minimal face
- no outlines

Only the visual language is borrowed. Podi stays POD's own teal dinosaur with yellow plates. Nothing of the reference character is copied: not the shape, the leaf sprout, the ears or the colour.

## How it works

The look is not made by adding gradients to flat shapes. Each part is baked once, at build time, from its vector shape. The phone then only draws small WebP images, and runs no SVG filters at runtime.

The baker is `bake.js`. For each part it:

1. Builds a height map from the blurred silhouette, dithered with fibre noise so 8-bit terracing does not show.
2. Lights it with diffuse light plus a broad, soft specular from the top left, with ambient lift.
3. Adds a velvet rim sheen inside the silhouette, plus occlusion on the shadow side.
4. Adds fine fibre fuzz and slightly fibrous edges.
5. Adds a masked ambient-occlusion cast shadow. It falls only on the part underneath (for example head → body, hair → forehead, roof → wall) and never spills onto the background.
6. Gives some sprites extra puffs (one per canopy blob, or roof and wall separately) and a baked depth-of-field blur (the cinematic foreground).

Two kinds of sprite:

| kind | used for | why |
|---|---|---|
| `colour` | Podi, all of Podi's accessories (including the 3 medal tiers), houses, trees, landmarks, checkpoint plinths, the bridge, clouds, the cinematic town, bridge and foreground | Fixed colours, so the finished art is baked once |
| `shade` | Avatar parts; cinematic hills, grass and bank | Colour-neutral light and shade (white highlights, navy shadow) over live vector fills. Every avatar colour and style option, and every seasonal, snow or night recolour, keeps working without a sprite per combination |

The rigs keep their groups, classes and pivots, so every animation still works: breathe, blink, wave, walk, point, celebrate, the scarf flutter, the umbrella and the avatar's walk. The face stays live vector (bead eyes, stitched mouth, blush), so expressions change instantly. Sprites for parts animated around a `fill-box` pivot (avatar arms, scarf tail, umbrella) use boxes that match the vector part exactly.

## Rebuild (headless Chrome + coreutils, no dependencies)

```sh
cd design/mockups
bash shared/plush/build.sh              # everything (≈130 sprites)
bash shared/plush/build.sh podi-,av-    # only names with these prefixes
```

To inspect sprites visually, open `shared/plush/build.html?preview&only=podi-` in Chrome. The sources are:

- Podi: `PODI.plushDefs()` in `shared/podi.js`
- the avatar: `AVATAR.plushDefs()` in `shared/avatar.js`
- scene sprites: `concept-a-evolution/plush/scene-src.js`

## Weight and performance

- Total size is about 1.5 MB across about 130 WebP files. Most map and character sprites are 2–16 KB. The cinematic's larger terrain and town layers are 25–55 KB and load only when the cinematic opens.
- Runtime cost is `<image>` elements plus transform and opacity animations. Shot B keeps the static 1.4 px background blur already used by clay v1.
- **Production:**
  - pack the sprites into atlases
  - serve 1× and 2× sizes (Podi is baked at 3 px per unit, which is crisp up to about 180 CSS px at 2× DPR)
  - lazy-load the cinematic set
  - profile on low-end Android and older iPhones
- **Limitations:**
  - Sprites are baked for one light direction. Night, dusk and weather are tints and overlays, not re-lighting.
  - The map ground (fields, paths, river) is still flat vector under plush props.
  - Very large displays upscale the cinematic terrain overlays; they are soft by nature.
  - Podi has no back view, so in the over-the-shoulder shot Podi turns toward the learner.
