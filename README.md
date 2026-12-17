# Dragon Lord

## Anatomy Studio · fin test

Download and extract this branch, then open [Dragon-Lord-Anatomy-Studio.html](SnapStudio/Dragon-Lord-Anatomy-Studio.html) locally in Chrome or Edge. In the editor, choose **Open** and load [Fin.dragon.json](SnapStudio/Examples/Fin.dragon.json).

Resize the tail to check that the spikes keep their dimensions. Switch **Spines** between **Fin** and **Ridge** to change the full crest from neck through tail. See the [studio guide](SnapStudio/README.md) for controls and test coverage.

![Fin comparison](SnapStudio/Fin-comparison.png)

This checkpoint includes the editor, sources, examples and the Unreal import project. The older native assets referenced in the studio guide are excluded. This revision has not been verified in Unreal.

## Ember Cave

A playable dragon breeding study inside Ember Cave.

[Download the Unreal 5.9 project](https://github.com/Cody-worswick/Dragon-Lord/releases/download/v0.3.0/Dragon-Lord-Unreal-5.9.zip) | [Browse all checkpoints](https://github.com/Cody-worswick/Dragon-Lord/releases/tag/v0.3.0)

![Ember Cave, rendered in Unreal Engine 5.9](Ember-Cave-Unreal.png)

## How to play

Extract the entire project and open **DragonLord.uproject** in Unreal 5.9. Press Play and click in the viewport. Use WASD and the mouse to explore the cave. Press **E** to hatch from the founding pair, **R** for a wild dragon, and **B** to bring back the egg.

Stop Play and open the **Dragon Lord** menu to inspect inheritance and select new parents. The editor records the family tree. Play mode rolls are temporary. The two adults are static models of the founders.

## Version archive

The release contains the six snapshots and a recoverable Git history. The commit IDs below belong to the development history inside the Git bundle.

| Commit | Iteration | Archive |
| --- | --- | --- |
| 75acc70 | Original breeding prototype | 01-Original.zip |
| 317013a | Wild generator | 02-Wild.zip |
| 5d75a54 | Browser cave | 03-Ember-Cave.zip |
| 9566083 | First native Unreal map | 04-Unreal-First-Map.zip |
| 1c03a9c | Compiled materials and working Play controls | 05-Unreal-Playtest.zip |
| bccf56e | Playable Unreal cave with balanced lighting | Dragon-Lord-Unreal-5.9.zip |

To restore the complete development history, extract **Dragon-Lord-Git-History.zip** and run:

~~~sh
git clone -b main Dragon-Lord.bundle Dragon-Lord
~~~

The release assets include the playable projects. GitHub's automatic source download contains the release index and preview.
