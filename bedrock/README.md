# Garden Gnome for Bedrock Edition

The Bedrock Edition add-on: the same Garden Gnome and Cheat Gnome as the Java mod, built with add-on packs
and the Script API instead of Fabric.

- **Minecraft:** Bedrock Edition 1.26.60 or newer
- **Version:** 1.1.0
- **Packs:** `GardenGnome_BP` (behavior: the gnome, items, recipes and scripts) and `GardenGnome_RP`
  (resources: model, textures and text). Each needs the other.

## How it differs from the Java mod

| | Java | Bedrock |
|---|---|---|
| The gnome | A block | An entity that stands still and can't be hurt or pushed |
| Cheat Gnome | Craft a Garden Gnome with a Nether Star | Use a Nether Star on a placed Garden Gnome |
| Dressing | Chosen in the crafting grid | Use wool on a placed gnome for the hat (sneak for the beard), terracotta for the coat and face |
| Picking up | Sneak and break it | Sneak and hit it |
| Settings | Sneak + right-click, or `config/gardengnome.json` | Sneak + right-click, the Cheat Gnome's Settings button, or `/gardengnome:gnomesettings`; saved in the world |
| Flight cheat | Toggle Flight | None: Bedrock add-ons can't give survival flight |
| Home cheat | None | Take Us Home |
| Pranks | Includes Shrink Ray and Spotlight | No Shrink Ray or Spotlight |

### Take Us Home

Sends you to your bed (or the world spawn if you haven't slept in one) and the Cheat Gnome comes too, from any
dimension. It lands on a free spot beside you, facing you, and keeps its look, owner and timers. If there's no
room within three blocks, it goes into your inventory instead. If you leave the game before it lands, you get it
back as an item the next time you join.

## Packaging

An `.mcaddon` is a zip of the two pack folders. Every push builds one: open the **Actions** tab, click the
latest run and download **garden-gnome-mcaddon** at the bottom. GitHub wraps it in a `.zip`; the `.mcaddon` is
inside.

To make one by hand, from this folder:

```sh
zip -r GardenGnome.mcaddon GardenGnome_BP GardenGnome_RP
```

On Windows, select both folders, choose **Send to > Compressed (zipped) folder**, and rename the `.zip` to
`.mcaddon`.

## Releasing an update

Raise the version in both `manifest.json` files: the `header` version, each module's version, and the version
each pack lists for the other under `dependencies`. All of them must match. Bedrock caches packs by version,
so an update that keeps the old number may not load.

## History

- **1.1.0:** Go Home is now Take Us Home and brings the Cheat Gnome along.
- **1.0.0:** First release on CurseForge.
