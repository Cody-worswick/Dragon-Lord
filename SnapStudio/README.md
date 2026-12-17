# Dragon Lord | Anatomy Studio

[Open the editor](Dragon-Lord-Anatomy-Studio.html) in Chrome or Edge with WebGL 2. Everything runs on this computer. The starter dragon and nine part families are procedural. This is a separate shape study, independent of the Ashcrown III and Frostline X breeding models.

## Build and edit

- Choose **Start from torso** for a bare body. Click a card, drag it onto the model or click an open socket. Select a piece in the 3D view or the parts panel. **Remove** and Delete detach it. The torso stays in place.
- The attachment point is determined by anatomy. Wings and front legs can be removed independently. Both members of a pair are edited together. A head can sit on the torso without a neck. Horns need a head and automatically attach one if needed.
- Each group has two shapes. Enter **50 to 200 percent** for overall size or for length, height and width independently. The values multiply. For example, 120 percent overall with 150 percent width gives 180 percent of the original width. **Stretch** shows draggable handles. Reset returns the selected dimensions to 100 percent.
- Orbit with a drag, pan with Shift-drag and zoom using the wheel. Undo and redo work with Ctrl+Z and Ctrl+Y. Click the dragon name to rename it. A single palette applies to the whole animal.
- The current design is stored in the browser, separately for each origin. **Save design** downloads a portable JSON and **Open** restores it. The [Examples](Examples) folder contains the complete Emberwing, blue Glacier, Fin, the elongated blue review build, the four-limbed Cirrus and a bare torso in both JSON and GLB formats.
- Use **Neutral clay** in the palette section to inspect geometry. Click again to restore color. The clay material is temporary. Exports retain the selected palette.
- Export a transparent PNG or a rigged GLB. Blender imports named meshes and one armature. Keep the JSON alongside the GLB for the percentage controls.

## Attachment rules

The independent recipes create a fresh control mesh for each change. The core retains the selected silhouette. The transition spans several sections of the receiving surface and the part. The boundary is a shared vertex loop. Subdivision and normal generation happen before separating draw ranges. GLB objects carry matching positions, normals, colors and weights along their shared cuts.

| Connection | Boundary and adaptation |
| --- | --- |
| Head, neck and torso | Twenty-four points per section follow two rails. The throat and back can take different paths through a bend. With the neck removed, a short torso transition reaches the skull. |
| Pelvis and tail | The final abdominal sections adjust to the tail and hindquarters. Successive tail sections narrow towards the tip. One distance measure drives the ventral detail and another governs spine spacing. A detached tail leaves a closed rump. |
| Shoulders and wings | Mirrored upper-chest openings at b1 through b4 connect to the wing arms. The inner hem uses b4 through b6 on the upper ribs. It interpolates positions and skin weights from this edge. Wide wings gain a modest upward angle as span exceeds height. |
| Hip and hind leg | The pelvis reaches over the outer thigh at b8 through b14. Its joint sits inside the flank. A broad upper fan feeds a forward knee, rearward hock and raised heel. |
| Chest and foreleg | The chest supplies the upper shoulder at b0 through b5, below the wing opening. A separate inner curve adapts to the rib depth and arm height. The arm tapers toward the elbow, then widens across the upper forearm. |
| Horns and spines | Horn bases use the same branch operation as the limbs. Dorsal details follow the smoothed back with interpolated weights. |

The nine editable groups and two variants each are unchanged. Four weights per vertex are supported on the shared 104-bone hierarchy. Rest pivots follow the selected dimensions. No animation clips were created.

## Spine and tail review

[Fin.dragon.json](Examples/Fin.dragon.json) restores the annotated blue design with the 200% Spade tail and 50% Spines. [Fin-comparison.png](Fin-comparison.png) shows the earlier version above the revision. The wings are hidden for the comparison.

- **Spines** controls the full row from neck to tail. **Fin** connects the spikes with one continuous membrane. **Ridge** leaves them separate. Removing Spines clears the whole row. The terminal Spade belongs to the tail.
- **Tail** changes the supporting surface. Along a longer path, more spikes fit at the same interval. Resizing the tail does not resize the spikes or the Spade. The Spade follows the last bend. Spike size, lean and width come from the Spines settings.
- The membrane follows the actual subdivided dorsal edge. Its other edge passes through each ray. In the eight fin pose cases the tests verify that both body and tail share anchors with the membrane during a tail bend.

## Leg review

[Shoulder comparison](Shoulder-comparison.png) uses the long blue model at the same scale and angle. Left is the approved hip build at 7b64743. Right is the new chest and foreleg transition. The shoulder opens from sectors 5 to 9, below the wing root at 1 to 4. At b2 on this build, the inner join moved from 67% to 90% of the distance from the top of the chest to the belly. The pectoral surface narrows toward the sternum. The back of the arm curves toward the elbow, leaving space below the armpit for motion.


[Rear comparison](Hip-comparison.png) shows the saved long build at the same camera angle and scale. Left is the prior attachment at 4e2132b. Right is the revised attachment. The hip now wraps down to sector 9 of the 24-point torso section. At b11 the middle of the inner edge moves from 70% to 92% of the distance from back to belly on this build. A side view or a watertightness test alone missed the earlier groove.


Use **Open** with [Long.dragon.json](Examples/Long.dragon.json) to recover the blue model with wings removed, a 200% neck and the heavy hind legs from the latest review. [Glacier.dragon.json](Examples/Glacier.dragon.json) restores the earlier wide-wing design. The editor continues to load the last design saved on its local address.

- The torso owns the hip and chest foundation and the first two bands of each branch. The selected leg drives foundation volume, stance width and the remaining sections, including the original feet and talons.
- The proximal bands use separate lateral and medial curves so the outside can rise onto the flank while the inside clears the belly. Short forelegs hold their width until they clear the chest. The upper bands blend pelvis or chest weights into the proximal leg. Knee and elbow weights start before the lower leg.
- The side profile draws on the pelvis and thigh paths of the [Komodo dragon](https://www.mdpi.com/2076-2615/15/1/35), [Nile crocodile](https://onlinelibrary.wiley.com/doi/10.1111/joa.13431) and [Tyrannosaurus](https://pubmed.ncbi.nlm.nih.gov/12125061/). The [clouded leopard](https://anatomypubs.onlinelibrary.wiley.com/doi/abs/10.1002/ar.22418) and [tiger](https://onlinelibrary.wiley.com/doi/10.1111/joa.13636) informed the broad hip and shoulder masses. The proportions are artistic choices for a six-limbed dragon.

The long-neck case limits the throat offset by the skull length so stretching cannot reverse the first neck ring. A deeper tail on a shallow body reserves a little more taper at the root to accommodate the existing belly relief.

## Checks and limits

- [Attachment checks](audit.json) cover 134 states. Each of four builds uses the full set of eight combinations. The prefixes are `limbs-` for standard proportions, `glacier-` for the wide-wing blue model, `review-` for the long model and `reattach-` for the same model with wings reattached. The three digits select torso, forelegs and hind legs in that order. The first choice in each pair is 0. The standard and wide-wing matrices received side views, with additional top, front and rear views for the blue model. The long model was inspected with wings removed.
- Eight additional cases use the saved Fin design with Spade or Whip at 50%, 100%, 150% and 200% tail size. The other 94 checks cover the earlier body, tail and wing matrix with standard, stretched and wide profiles, 16 overall size limits, 18 isolated axis limits, four narrow torso combinations, 16 short and tall foreleg cases with and without wings and eight removals. The main skin stayed closed and consistently oriented. No nonadjacent skin intersections, wing-to-hind-leg intersections, degenerate faces, taper reversals or differences in shared positions, normals and weights were detected. Clearance is sampled at wing vertices.
- [Pose checks](poses.json) cover 59 GLBs in Blender 5.3.1. Each receives seven isolated transforms including both wing directions, a tail bend, hip, shoulder, knee and elbow. On models with a part removed, that transform verifies the remaining assembly. The tests compare shared points, check for drift in independent groups including wing movement during shoulder and elbow rotations, and test wing-to-hind-leg contacts. Limits include combined slider extremes, full animation cycles, foot planting and the separate toe, claw and spur surfaces.
- The [Unreal import record](UE_check.json) and [native asset](../UE59/Content/AnatomyStudio) are from the preceding version. This pass keeps the 104-bone order and parents, with updated bind locations. Blender checked the revised GLBs and exported a rest-pose FBX. Native UE 5.9 import and animation retargeting remain unverified for this mesh.

## Rebuild locally

Run from the repository root with Python, Node.js and Blender 5.3. The offline viewer needs only a WebGL 2 browser. The server is optional.

```powershell
python SnapStudio/build.py
node SnapStudio/check.js
node SnapStudio/check_spines.js
node SnapStudio/fit_check.js
blender -b --factory-startup --python-exit-code 1 -P SnapStudio/audit_blender.py
blender -b --factory-startup --python-exit-code 1 -P SnapStudio/check_blender.py -- --matrix --fbx
python SnapStudio/serve.py
```

The first Node test exercises 141 mesh states, exports and JSON round trips. The spine test checks 66 cases for uniform geometry, spacing and membrane connectivity. The fit test produces the mesh inputs and matrix for Blender. Temporary output stays in work/refine and work/snap. The checked-in examples are local snapshots.
