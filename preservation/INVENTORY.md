# Pre-implementation inventory and integration boundary

Engine: Vite ES modules, Three.js scene/AnimationMixer, WebGL2 plus rasterized Canvas LOD, Rapier WASM or portable equivalent, positional Web Audio plus bundled bilingual audio. Player motion, camera, input, collision, ray occlusion, recovery renderer and animation were functioning before the campaign replacement.

Before modifying the project the original GLBs, compact doubles and cast scripts were fingerprinted in `cast.sha256`. Kept original assets in place. `animation.js` now additionally admits the new commander without replacing a legacy rig. Legacy script references are retained here for provenance, not loaded as campaign content.

| Existing identity | Source and dependencies | Integration |
|---|---|---|
| Arman | `arman.glb`, RPM clips, Player + physics, costume, wrist rig | Sole main-campaign controller |
| Navid | separately costumed instance of Arman's source, cap and satchel, same clips | Roya’s brother; dispatch clerk and former driver |
| Leila | `leila-original.glb`, bespoke twenty-joint skeleton, native authored clips | Adult companion |
| Nika / Sami | `nika-original.glb`, `sami-original.glb`, original clothes, UV heads, jaw/hand attachments and native clips | Roya's children. Sami is the older sibling in this story. No resizing or face swaps. |
| Farhad | Navid rig variant, spectacles, original set asset in `sets.js` | Neighborhood civilian at the clinic |
| Patrol + five soldiers | `patrol.glb`, supplied animation, exchange AI and attached props | Southern command garrison; an independent instance supplies the staff officer |

New: Kiarash has a separate GLB with a tailored uniform, swept split forelock, hand-built angular face, amber eyes, skinned jaw and blink/brow morphs. Uses native clips and bundled geometry in compatibility mode. Roya's portrait and recollected voice are archival only, never a living present-day NPC. Memorial prints are rendered from the actual Arman and Navid models.
