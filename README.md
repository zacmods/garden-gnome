# Garden Gnome

A throwback to the cheat gnome from The Sims. Craft a little **Garden Gnome** statue, put it somewhere and
right-click it for daily gifts, offerings and (if you let it) harmless pranks. Upgrade it with a Nether Star
into a **Cheat Gnome**, which adds a cheat menu.

- **Minecraft:** Java Edition 26.1
- **Loader:** Forge (this branch). The Fabric version is on `main` and its version branches, the NeoForge
  version on the `neoforge-*` branches.
- **Made for:** single-player (works on a LAN world too)
- **Bedrock Edition:** there's an add-on version too, in [`bedrock/`](bedrock/README.md)

![Gnome variants](docs/preview.png)

## Crafting

### Garden Gnome

A late-game trophy craft. The middle column builds the gnome itself; the corners are the price of admission.

| | | |
|---|---|---|
| Diamond | **Wool** (hat) | Diamond |
| Gold Ingot | **Terracotta** (coat and face) | Gold Ingot |
| Totem of Undying | **Wool** (beard) | Echo Shard |

### Cheat Gnome

Put a **Garden Gnome** and a **Nether Star** anywhere in a crafting grid. The Cheat Gnome keeps the same
hat, beard, coat and face, and gets a little gold star on its hat (plus an enchanted shimmer in your inventory).

![Garden Gnome and Cheat Gnome](docs/garden-vs-cheat.png)

Both recipes show up in the recipe book: the Garden Gnome once you've picked up a Totem of Undying or an Echo
Shard, and the Cheat Gnome once you have a Garden Gnome or a Nether Star.

### Dress your gnome

- **Top wool** sets the hat color. Any of the 16 colors.
- **Bottom wool** sets the beard color. White for a classic gnome, black or brown for a young one.
- **Terracotta** sets the coat and the face:
  - Plain or dyed terracotta gives a coat in that earthy terracotta tone with the classic **Friendly** face.
  - **Glazed terracotta** gives a bright coat in that dye color *and* its own face:

| Glazed | Face | Glazed | Face |
|---|---|---|---|
| White | Serene | Gray | Grumpy |
| Orange | Winking | Light Gray | Sleepy |
| Magenta | Lovestruck | Cyan | Spectacled |
| Light Blue | Teary | Purple | Pirate |
| Yellow | Starry-Eyed | Blue | Too Cool |
| Lime | Cheeky | Brown | Distinguished (monocle) |
| Pink | Blushing | Green | Mischievous |
| | | Red | Furious |
| | | Black | Spooky |

![All faces](docs/faces.png)

In Creative, every face, coat, hat and beard color (and a Cheat Gnome for every face) is in the
**Gnomes** inventory tab.

The gnome keeps its look when you pick it back up. Hover over it in your inventory to see its hat, beard,
coat and face.

**To pick a gnome up, sneak and break it.** Punching it without sneaking does nothing (except maybe annoy it).

## What they do

| | Garden Gnome | Cheat Gnome |
|---|---|---|
| Right-click, empty hand | Daily gift | Cheat menu |
| Right-click holding an offering | Offering | Offering |
| Sneak + right-click, empty hands | Settings (see below) | Settings (see below) |
| Mischief | Yes, if turned on | Yes, if turned on |

The Cheat Gnome works whether or not cheats are turned on in your world. The Nether Star is the price.

### Cheat menu

| Cheat | What it does |
|---|---|
| motherlode | A stack of 64 emeralds |
| Superpowers | 10 minutes of Night Vision, Water Breathing and Fire Resistance |
| Shoo Monsters | Hostile mobs within 32 blocks vanish (no drops; named mobs and bosses stay) |
| Make All Happy | Full health and hunger, clears effects, puts out fire |
| freerealestate | Planks, stone bricks, glass and torches |
| Max Skills | +30 experience levels |
| Daytime / Nighttime | Sets the time |
| Clear Skies / Make It Rain | Sets the weather |
| Toggle Flight | Creative-style flight in survival (you still take fall damage when not flying) |
| Take Us Home | Takes you to your bed (or the world spawn) and brings the gnome along; it lands beside you |
| Fix Everything | Repairs every damaged item in your inventory |
| Instant Harvest | Grows nearby crops to full size |
| Gnome Gift | A random gift from the gift table, no waiting |
| Settings | In-game settings |

### Garden gifts and offerings

- **Daily gift:** right-click a Garden Gnome with an empty hand once per Minecraft day (20 real minutes) for a
  random gift. The timer belongs to you, not the gnome, so moving the gnome or owning several doesn't give
  extra gifts.
- **Offerings:** right-click either gnome while holding something.
  - **Flowers** → garden goodies (bone meal, seeds, saplings, berries, rare seeds)
  - **Gold, emeralds, diamonds, amethyst** → something shiny (a Gold Block counts as nine offerings)
  - **Treats** (cookies, cake, pie, berries, honey, golden carrots, apples, bread, stew) → a random blessing
    like Speed, Haste or Luck, plus a little XP
  - **Rotten flesh, poisonous potatoes, spider eyes, bones or dirt** → the gnome is offended
  - Anything else: the gnome isn't interested and you keep the item.
- Sneak while holding a block to place it against the gnome as normal.

### Mischief (off by default)

Turn on **Mischief** in the settings and a gnome may prank you when you punch it, insult it with a bad
offering, or leave it alone for three days or more. Nothing here breaks blocks, hurts you, or takes items:

- **Fake Boom:** a big bang and smoke, no damage
- **Wandering:** the gnome hops to a new spot nearby
- **Creepy Stare:** it turns to face you wherever you go for two minutes
- **Chickens:** five chickens pop out around you
- **Rain Cloud:** a little cloud rains on you for 30 seconds
- **Pumpkin Head:** a carved pumpkin on your head (only if you're not wearing a helmet)
- **Decoy Gnomes:** fake gnomes appear and vanish in a puff when touched
- **Creeper Hiss:** a creeper hisses right behind you. There is no creeper.
- **Shrink Ray:** you're half-size for 30 seconds
- **Hiccups:** little hops for 20 seconds, with Slow Falling so landings are safe
- **Spotlight:** you glow for a minute, visible through walls
- **Serenade:** the gnome plays you a slightly off-key tune
- **Switcheroo:** you and the gnome swap places

Each prank can be turned on or off on its own.

## Playing on a server

Everything works the same in your own single-player world. With other players around:

- **A Cheat Gnome belongs to whoever placed it.** Only its owner (and operators) get the cheat menu; for anyone
  else it acts like a Garden Gnome (gifts and offerings). A Cheat Gnome placed before this rule existed is
  claimed by the first person to use it.
- **Only the owner (or an operator) can pick a gnome up.**
- **Cheats that change things for everyone** (Daytime, Nighttime, Clear Skies, Make It Rain, Shoo Monsters,
  Instant Harvest) are for operators. They're greyed out for everyone else.
- **Settings are for operators.**

The mod has to be installed on the server and on every player's game.

## Settings

Open the settings from a Cheat Gnome's **Settings** button or by sneak + right-clicking any gnome with empty
hands. In single-player that's always allowed; on a server it's for operators. Or edit `config/gardengnome.json`
(on a server, the server's copy):

| Setting | Default | |
|---|---|---|
| `giveGnomeOnFirstJoin` | `false` | Every player gets one Garden Gnome the first time they join a world |
| `dailyGift` | `true` | |
| `giftCooldownTicks` | `24000` | 24000 ticks = one Minecraft day |
| `offerings` | `true` | |
| `mischief` | `false` | Master switch for pranks |
| `neglectDays` | `3` | Days without a visit before a lonely gnome starts pranking; 0 turns this off |
| `prankFakeExplosion` … `prankSwitcheroo` | `true` | Individual pranks |

## Building

The repository includes a GitHub Actions workflow (`.github/workflows/build.yml`). Every push builds the
mod. Open the **Actions** tab, click the latest run, and download **garden-gnome-forge-jar** at the bottom.
The `.jar` inside goes in your `mods` folder or up to CurseForge.

To build locally instead, install Java 25 and run `./gradlew build` (`gradlew.bat build` on Windows).
The jar ends up in `build/libs/`.

## License

MIT

## Minecraft versions

Each jar works with one Minecraft version (and that version's hotfixes, like 26.1.1). The jar name ends in the version it's for.

| Minecraft | Fabric branch | NeoForge branch | Forge branch | Jar name ends in |
|---|---|---|---|---|
| 26.4 | `main` | `neoforge-26.4` | `forge-26.4` | `+26.4.jar` |
| 26.3 | `26.3` | `neoforge-26.3` | `forge-26.3` | `+26.3.jar` |
| 26.2 | `26.2` | `neoforge-26.2` | `forge-26.2` | `+26.2.jar` |
| 26.1 | `26.1` | `neoforge-26.1` | `forge-26.1` | `+26.1.jar` |

NeoForge jars are named `garden-gnome-neoforge-…`, Forge jars `garden-gnome-forge-…`, Fabric jars `garden-gnome-…`. To build another version, run the
build on its branch (Actions tab → pick the branch), or check it out and run `./gradlew build`.

Gameplay changes made on a Fabric branch need copying to the matching NeoForge and Forge branches by hand. Only these files
differ between the loaders: `build.gradle`, `settings.gradle`, `gradle.properties`, the mod metadata
(`fabric.mod.json` / `src/main/templates/META-INF/neoforge.mods.toml` / `src/main/resources/META-INF/mods.toml`), the CI workflows, `GardenGnome.java`,
`GardenGnomeClient.java`, on Forge `GnomeNetwork.java` and `PlayerData.java`, and the few lines that send packets, read per-player data or tint the statue.
