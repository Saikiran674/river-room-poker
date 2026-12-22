# Summit Run assets

All source assets below are CC0 and bundled locally. No reference-video artwork, characters, UI or course is included.

| File | Source | Adaptation |
| --- | --- | --- |
| snow-color.webp, snow-normal.webp | [Snow 02, Rob Tuytel](https://polyhaven.com/a/snow_02) | 1024 px WebP diffuse and OpenGL normals |
| rock-color.webp | [Rocky Terrain, Amal Kumar](https://polyhaven.com/a/rocky_terrain) | 1024 px WebP diffuse |
| sky/golden-hour.hdr | [Evening Road 01 PureSky, Jarod Guest and Sergej Majboroda](https://polyhaven.com/a/evening_road_01_puresky) | 1K HDR environment |
| sky/alpine-daylight.hdr | [Kloppenheim 05 PureSky, Greg Zaal and Jarod Guest](https://polyhaven.com/a/kloppenheim_05_puresky) | 1K CC0 daylight HDR, active sky and environment |
| models/alpine-fir.glb, fir-distance.webp | [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) | Instanced near model, snow shader, reduced complete foliage clusters; distant image baked from the full CC0 model |
| models/alpine-boulder.glb | [Boulder 01, Rico Cilliers](https://polyhaven.com/a/boulder_01) | Welded and reduced to about 2,200 triangles, 512 px maps, runtime snow coverage |
| models/summit-rider.glb | [Quaternius Universal Base Characters, free Standard edition](https://quaternius.com/packs/universalbasecharacters.html) | Male base mesh and skeleton with reshaped winter clothing, original helmet, goggles, backpack, seams and straps |

All GLBs use Meshopt compression. The rider uses runtime two-bone IK for knees, feet and arms, with carving, crouching, grabs, landing compression and spins. No motion-capture animation is claimed. Snowboard, course geometry, carved tracks, atmospheric effects, particles and synthesized audio are original game code.

Licenses: [Poly Haven CC0 policy](https://polyhaven.com/license), [Quaternius pack page](https://quaternius.com/packs/universalbasecharacters.html), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

Models load only with the lazy-loaded Snowboarding module. High, Balanced and Low adjust resolution, shadows, tree LOD, snowfall, bloom and speed blur. Auto steps down after sustained slow frames. Reduced-motion preferences disable camera shake and speed blur. Real-device frame-rate targets require hardware testing; headless software rendering is not a laptop or phone benchmark.
