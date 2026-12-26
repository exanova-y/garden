# Woodland asset sources

The elevations in `src/js/grove/columbia.js` and the ways in `src/js/grove/trails.js` contain information licensed under the
[Open Government Licence – Ontario](https://www.ontario.ca/page/open-government-licence-ontario).
Source data from the [Ontario Digital Terrain Model (Lidar-Derived)](https://ws.geoservices.lrc.gov.on.ca/arcgis5/rest/services/Elevation/Ontario_DTM_LidarDerived/ImageServer)
were averaged, rounded, compressed horizontally and reshaped for the garden; the ways were traced
from its relief by `examples/scripts/columbia-trails.py`.

| File | What | Source | Licence |
| ---- | ---- | ------ | ------- |
| gravel.webp, gravel-normal.webp | Road and beach, diffuse and OpenGL normal maps reduced to 512 px | [Poly Haven Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02) | CC0 1.0 |
| maple.glb | Maple in summer green (the download's red maple, Acer rubrum, standing in for the list's maples), three shapes: trees 01, 02 and 03 of the five in the scene | "Red Maple", obtained by the user (free from CGTrader, as the user recalls; the download names no source; a 3ds Max/Corona scene with FBX export: `Red+Maple-corona-FBX.rar`, maps in `map.rar`). Maps are the archive's own: two photographed leaves and a sawn end packed into one 1024 × 512 atlas at the size they came in, each cut out by its `_Opacity` map; `RedMapleBark.jpg` (512 × 2048) and `RedMapleBark_Normal.jpg`. Changed: each 16-triangle leaf made one flat card, 55 % of the leaves kept and grown 1.25× (12 % and 2.6× in the simplified level), bark pieces shorter than a twentieth of the tree left off and the rest simplified, the bole below the lowest bough drawn out 1.8× (to a fifth of the tree) with the bark map repeating up it, leaves that hang below that left off | **Unknown: ask the user** where it was obtained and under what terms. No readme or licence in the archives |
| aspen.glb | Quaking aspen (Populus tremuloides) in fall yellow, three shapes (.003, .004, .006 of the six; the others are saplings or nearly bare) | This work is based on "Quaking Aspen Trees" (https://sketchfab.com/3d-models/quaking-aspen-trees-4b5716cb8e3845928e94c93cac6dd526) by Jagobo (https://sketchfab.com/Jagobo) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). `quaking_aspen_trees.zip`; maps are the archive's own (`Default_OBJ.001_baseColor.jpeg`, `Default_OBJ.001_normal.png` with its green channel turned over, `foliage_baseColor.png`). Changed: as the maple, but for the bole and the leaves | CC BY 4.0, credit required |
| pine.glb | Eastern white pine (Pinus strobus), one shape | `PineTree.rar` ("Pine Tree G", a SpeedTree export; `Pine+Tree+G.fbx` is the same file as the one in the archive), obtained from CGTrader by the user. Bark and needle maps are the archive's own (`Textures/Bark Base Colour.jpg`, `Leaf Base Colour….png` cut out by `Opacity Pine 2.png`; that one photographed spray is recomposed into four, and each card varied, by `examples/scripts/woodland-needles.mjs`) | Royalty Free licence as reported by the user, not CC0 |
| spruce.glb | White spruce (Picea glauca), two shapes (Spruce_Young, Spruce_Old) | `Spruce(1).rar` (`Meshes/Spruce_Trees.fbx`), obtained from CGTrader by the user. Bark and bare-twig maps are the archive's own (`Bark006_2K_Color.jpg`, `Bark006_2K_NormalGL.jpg`, `branch06.png`). Its needle map was painted flat, so the needle cards show a spray assembled from the photographed twigs of Poly Haven "fir_tree_01", https://polyhaven.com/a/fir_tree_01 (`twig_diff`, `twig_alpha`, 2k), laid out stem to the same corner | Mesh, bark, twigs: Royalty Free licence as reported by the user, not CC0. Needles: CC0 1.0 |
| cedar.glb | Northern white cedar (Thuja occidentalis), three shapes | "Thuja Occidentalis Tree" by Gerhald, https://sketchfab.com/3d-models/thuja-occidentalis-tree-33bf4b5dec10498faa13fcdc9ead6d4d (`thuja-occidentalis-tree.zip`); maps are the archive's own (`Trunk_Diffuse_2K.png`, `Thuja_Bench_Diffuse.png` cut out by `Thuja_Bench_Mask.png`). Changed: 60 % of the frond cards kept and enlarged (30 % in the simplified level), maps shrunk | CC BY 4.0, credit required |
| meadow.glb | Cut grass, small plants, ferns, dandelions | Copied from `shenzhen-simulator/public/models/meadow.glb`; see that folder's SOURCES.md ("grass field" particle pack, 2018, no licence stated; the user reports the author is happy for it to be used) | not CC0 |
| dirt.webp, dirt-normal.webp | Forest dirt, colour 2048 px and relief 1024 px | Poly Haven "forest_ground_06", https://polyhaven.com/a/forest_ground_06 | CC0 1.0 |
| leaves/1–9.webp | Nine fallen maple leaves, 256 px | ambientCG "LeafSet027", https://ambientcg.com/view?id=LeafSet027 | CC0 1.0 |
| understory.glb: leaves | Patches of fallen leaves | leaves/1–9.webp above, near grey, arranged by `examples/scripts/woodland-understory-leaves.mjs` | CC0 1.0 |
| understory.glb: foxtail | Three clumps with curved stems and golden bristles | Geometry and texture generated by `examples/scripts/woodland-understory-foxtail.mjs` | Original project asset |
| understory.glb: grass, turf, panicle | Grass blades, pictures of clumps, seed heads | ambientCG "Foliage001", "Foliage002", "Foliage003", "Foliage006", https://ambientcg.com/view?id=Foliage001, straightened, paled and arranged by `examples/scripts/woodland-understory-blades.mjs` | CC0 1.0 |
| understory.glb: tall | Tall grass with seed heads, three clumps, second level of detail, paled | Quixel Megascans "Tall Grass" (rbEkP, `tall_grass_rbekp_high.zip`), obtained from Fab by the user | not CC0: Fab's licence as the user obtained it; the user says it is public (2026-12-24); terms not read here |
| understory.glb: tussock | Three clumps, green and dry, thinned | Poly Haven "grass_medium_02", https://polyhaven.com/a/grass_medium_02 | CC0 1.0 |
| understory.glb: rudbeckia | Black-eyed Susans built from one scanned flower head | "Rudbeckia Flower" by 3dhdscan, https://sketchfab.com/3d-models/rudbeckia-flower-eee1a1ebdb614f38a722b52e26ebe038. Changed: kitbashed and thinned | CC BY 4.0, credit required |
| understory.glb: dandelion, fern, debris, rock | Dandelions, ferns, a stump, a log and six mossy rocks, thinned | Poly Haven "dandelion_01", "fern_02", "tree_stump_01", "dead_tree_trunk", "rock_moss_set_01", https://polyhaven.com/models | CC0 1.0 |
| treehouse.glb | Tree house on eight trunks; backdrop and other trees left out, leaves recoloured for fall by `examples/scripts/woodland-treehouse.mjs` | "Tree House" by Grigorii Ischenko, https://sketchfab.com/3d-models/494788a17a7e4c6d9ea62b43e2730607 | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ |
| sky.webp | Sky with cirrus, upper half; turned and stretched so its sun stands where the woodland's does; below it in the same file, where it glows and where it stands clear of the trees on its own horizon | Poly Haven "Limpopo Golf Course", https://polyhaven.com/a/limpopo_golf_course | CC0 1.0 |
| litter.webp, litter-normal.webp (no longer used) | Fall leaf litter, colour and relief, 1024 px | Poly Haven "leaves_forest_ground", https://polyhaven.com/a/leaves_forest_ground | CC0 1.0 |
| goose.glb | Canada goose (Branta canadensis), rigged, nine standing, feeding and sitting loops, a walk and a run made to go on the spot; drawn 1.9× the source's size, which was about half life size | "Geese & Ducks" animation pack (`anim_goose_duck_fbx.zip`) by Astra, as reported by the user who bought it; the download itself names no author or store | The store's standard licence, as reported by the user (2026-12-24), who takes it to allow use on the site. Not CC. The pack's own README ends "Personal library - for private use only."; the store's terms govern. Source files are not in the repo |
| robin.glb | American robin (Turdus migratorius), perched, one 2.5 s head-turn loop | "American Robin" by osuecampus, https://sketchfab.com/3d-models/american-robin-fdf2bde2c7344787a7044a944ddc05a5 | CC BY 4.0 (credit required) |

The CGTrader and Thuja archives hold no readme or licence text; the two Jagobo archives
each hold a `license.txt`, whose credit line is quoted in the table.

No longer drawn, but still buildable (`woodland-source.mjs maple-fall` writes
`maple-fall.glb`): "Sugar Maple Tree in Fall 03",
https://cgtrader.com/3d-models/plant/other/sugar-maple-tree-in-fall-03, bought by the
user on CGTrader (Royalty Free licence, not CC, not redistributable as a source file);
its orange-red crown stood out from green conifers and yellow aspens.

No longer used: "Maple Trees" by Jagobo (CC BY 4.0,
https://sketchfab.com/3d-models/maple-trees-9f51e08e56cd4e44b35fd02a3ad8d3a6), whose
foliage atlas was painted.

Not used: "Maple tree" by atrodler (CC BY 4.0,
https://sketchfab.com/3d-models/maple-tree-4b27adcf92f644bdabf8ecc6c5bef399;
`maple_tree.zip`): one shape, 12k triangles in 2,070 SketchUp meshes, summer-green
leaves on a map without a cut-out. Nor, any longer, the CGTrader `Maple_Trees.obj`,
which came without maps and was dressed in scanned leaves.

Not used: "Pine Eastern White Sapling 05" by ASMA3D (CC BY 4.0,
https://sketchfab.com/3d-models/pine-eastern-white-sapling-05-0bc427a9849f43e19b8f4dc7633ae370).
It is the right species, but 352,352 triangles (needles 142k as single fascicles, twigs
114k, bark 54k, cones 43k) against a budget of 60k: needles that fine cannot be
simplified, only left out, and two thirds would have to go.

Tree files are built by `node examples/scripts/woodland-source.mjs <maple|maple-fall|aspen|pine|spruce|cedar>
[downloads folder] [scratch folder]`: the archive is unpacked into a scratch folder (RAR by node-unrar-js, ZIP by unzip), the
FBX or OBJ converted (assimp; glTF is read as it is), each tree's meshes gathered into one node and given
their maps (`woodland-sources.mjs` lists them per species), and `woodland-models.mjs`
writes the file. Maps are WebP: bark colour 2048 px and bark relief (normal map, green
up as glTF has it; the aspen's and cedar's were green down and are turned over) 1024 px;
leaves and needles colour only, 1024 px (aspen 512 px as downloaded; the maple's atlas is 1024 × 512 at source size),
with colour bled under the cut-out edge. Every tree is stored twice, in full (`<n>|0`) and
simplified to a quarter of its triangles (`<n>|1`). Leaf cards cannot be
simplified, so where a crown is all cards (maple, aspen, cedar) a share of them is left
out and the rest enlarged. The downloads are not committed.

| File | Triangles, all shapes: full / simplified |
| ---- | ---- |
| maple.glb | 108,984 / 19,728 (the download: 2,097,054 for its five trees) |
| aspen.glb | 69,363 / 23,084 |
| pine.glb | 18,848 / 9,116 |
| spruce.glb | 9,120 / 4,091 |
| cedar.glb | 39,768 / 21,197 |

Species come from the iNaturalist project
[Tree species of Waterloo Region](https://www.inaturalist.org/projects/tree-species-of-waterloo-region?tab=species)
(220 species; sugar maple 636 observations, eastern white pine 584, on 2026-12-24; white
and Norway spruce and northern white cedar are on the list too).

`reed.glb`: based on "Reed Plants Pack"
(https://sketchfab.com/3d-models/reed-plants-pack-bc77ea5218e44f2dbc23b2a4aef0c898) by
Nicholas-3D (https://sketchfab.com/Nicholas01), licensed under CC BY 4.0
(http://creativecommons.org/licenses/by/4.0/). Changed: its five stems are gathered into
four clumps of about 1,300 triangles, the stalks remade as plain tubes, the seed heads
recoloured tan, and the map cut to 1024 px. Built by
`node examples/scripts/woodland-reed.mjs [downloads folder] [scratch folder]`.

`geese.mp3`: 12:21 to 15:21 of "Feeding Canada goose at local park swans muscle in", a public
YouTube video; its author and licence are not recorded. Changed: the rumble below 220 Hz filtered
out, made louder, faded at both ends, 96 kbit/s.

`hiss.mp3`: "Waterfowl - White Chinese Goose; Hiss" by TheKingOfGeeks360
(https://freesound.org/s/844558/), CC0 1.0. Changed: cut from the site's MP3 preview to 1.4 s, the
rumble below 250 Hz filtered out, faded at both ends, 96 kbit/s.
