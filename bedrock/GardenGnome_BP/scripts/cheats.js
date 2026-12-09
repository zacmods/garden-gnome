import { EntityComponentTypes, ItemComponentTypes, ItemStack, TimeOfDay, WeatherType, system, world } from "@minecraft/server";
import { canUseWorldCheats } from "./access.js";
import { above, give, particles, say, sound, tell, yawTowards } from "./fx.js";
import { GNOME_ENTITY, getLook, isCheatGnome, makeGnomeItem, setCheatGnome, setLook } from "./look.js";
import { markVisited } from "./mischief.js";
import { dailyGift, describe } from "./rewards.js";
/** The cheat menu: id, button label, icon. Names are a nod to The Sims. */
export const CHEATS = [
    ["motherlode", "motherlode", "textures/items/emerald"],
    ["superpowers", "Superpowers", "textures/items/potion_bottle_nightVision"],
    ["shoo_monsters", "Shoo Monsters", "textures/items/diamond_sword"],
    ["make_all_happy", "Make All Happy", "textures/items/cake"],
    ["free_real_estate", "freerealestate", "textures/items/brick"],
    ["skill_boost", "Max Skills", "textures/items/experience_bottle"],
    ["day", "Daytime", "textures/items/clock_item"],
    ["night", "Nighttime", "textures/items/ender_eye"],
    ["clear_skies", "Clear Skies", "textures/items/feather"],
    ["rain", "Make It Rain", "textures/items/bucket_water"],
    ["go_home", "Take Us Home", "textures/items/bed_red"],
    ["fix_everything", "Fix Everything", "textures/items/iron_pickaxe"],
    ["instant_harvest", "Instant Harvest", "textures/items/wheat"],
    ["gnome_gift", "Gnome Gift", "textures/items/apple_golden"],
];
const BOSSES = new Set(["minecraft:wither", "minecraft:ender_dragon", "minecraft:warden", "minecraft:elder_guardian"]);
const CROPS = new Set([
    "minecraft:wheat", "minecraft:carrots", "minecraft:potatoes", "minecraft:beetroot", "minecraft:melon_stem",
    "minecraft:pumpkin_stem", "minecraft:sweet_berry_bush", "minecraft:torchflower_crop",
]);
/** Cheats that change things for everyone: operators only when other players are around. */
const WORLD_CHEATS = new Set(["shoo_monsters", "day", "night", "clear_skies", "rain", "instant_harvest"]);
export function isWorldCheat(id) {
    return WORLD_CHEATS.has(id);
}
export function runCheat(id, player, gnome) {
    const overworld = world.getDimension("overworld");
    if (isWorldCheat(id) && !canUseWorldCheats(player)) {
        say(player, "§cWith other players online, only operators can use cheats that change things for everyone.");
        return;
    }
    switch (id) {
        case "motherlode":
            give(player, new ItemStack("minecraft:emerald", 64));
            sound(player.dimension, "random.orb", player.location, 1, 0.8);
            break;
        case "superpowers":
            for (const effect of ["night_vision", "water_breathing", "fire_resistance"]) {
                player.addEffect(effect, 20 * 600, { amplifier: 0, showParticles: false });
            }
            break;
        case "shoo_monsters": {
            const count = shooMonsters(player, 32);
            say(player, `Shooed ${count} monster(s) away.`);
            break;
        }
        case "make_all_happy":
            for (const effect of player.getEffects()) {
                player.removeEffect(effect.typeId);
            }
            player.getComponent(EntityComponentTypes.Health)?.resetToMaxValue();
            player.addEffect("saturation", 20, { amplifier: 19, showParticles: false });
            player.extinguishFire();
            break;
        case "free_real_estate":
            give(player, new ItemStack("minecraft:oak_planks", 64));
            give(player, new ItemStack("minecraft:stone_bricks", 64));
            give(player, new ItemStack("minecraft:glass", 32));
            give(player, new ItemStack("minecraft:torch", 32));
            break;
        case "skill_boost":
            player.addLevels(30);
            break;
        case "day":
            world.setTimeOfDay(TimeOfDay.Day);
            break;
        case "night":
            world.setTimeOfDay(TimeOfDay.Night);
            break;
        case "clear_skies":
            overworld.setWeather(WeatherType.Clear);
            break;
        case "rain":
            overworld.setWeather(WeatherType.Rain);
            break;
        case "go_home":
            goHome(player, gnome);
            break;
        case "fix_everything": {
            const fixed = repairAll(player);
            say(player, `Repaired ${fixed} item(s).`);
            break;
        }
        case "instant_harvest": {
            const grown = growCrops(player, 8);
            say(player, `Grew ${grown} crop(s).`);
            break;
        }
        case "gnome_gift": {
            const gift = dailyGift();
            tell(player, `§aThe gnome hands you a gift: ${describe(gift)}`);
            give(player, gift);
            break;
        }
        default:
            return;
    }
    if (gnome.isValid) {
        markVisited(gnome);
        particles(gnome.dimension, "minecraft:enchanting_table_particle", { x: gnome.location.x, y: gnome.location.y + 1, z: gnome.location.z }, 20, 0.5);
        sound(gnome.dimension, "chime.amethyst_block", gnome.location, 1, 1.5);
    }
    const label = CHEATS.find((cheat) => cheat[0] === id)?.[1] ?? id;
    tell(player, `§7§oCheat used: ${label}`);
}
/** Hostile mobs near the player vanish without drops. Named mobs and bosses stay. */
function shooMonsters(player, radius) {
    let count = 0;
    for (const mob of player.dimension.getEntities({ location: player.location, maxDistance: radius, families: ["monster"] })) {
        if (BOSSES.has(mob.typeId) || mob.nameTag)
            continue;
        particles(mob.dimension, "minecraft:white_smoke_particle", { x: mob.location.x, y: mob.location.y + 0.8, z: mob.location.z }, 8, 0.3);
        mob.remove();
        count++;
    }
    return count;
}
/** Waits between tries at finding the gnome a spot at home: the area there may still be loading. */
const HOME_TRY_TICKS = 10;
const HOME_TRIES = 10;
/** World record of a gnome on its way home with a player, so quitting mid-trip doesn't lose it. */
const HOMEBOUND = "gardengnome:homebound:";
/**
 * Back to your bed (or the world spawn if you haven't slept in one), and the gnome comes too. The gnome is lifted
 * out of the world here and set down next to you once you've arrived and the area around you has loaded.
 */
function goHome(player, gnome) {
    const traveler = gnome.isValid ? packGnome(gnome) : undefined;
    const spawn = player.getSpawnPoint();
    particles(player.dimension, "minecraft:white_smoke_particle", player.location, 15, 0.5);
    if (spawn) {
        player.teleport({ x: spawn.x + 0.5, y: spawn.y + 0.6, z: spawn.z + 0.5 }, { dimension: spawn.dimension });
        say(player, "Home sweet home.");
    }
    else {
        const world_spawn = world.getDefaultSpawnLocation();
        // The world spawn's height isn't stored, so let the game find the ground there.
        world.getDimension("overworld").runCommand(`spreadplayers ${Math.floor(world_spawn.x)} ${Math.floor(world_spawn.z)} 0 1 "${player.name}"`);
        say(player, "No bed found, so here's the world spawn.");
    }
    sound(player.dimension, "mob.endermen.portal", player.location, 1, 1.2);
    // Only now that the player is on their way does the gnome leave, so a failed trip leaves it where it was.
    if (traveler && gnome.isValid) {
        traveler.record = `${HOMEBOUND}${player.id}:${gnome.id}`;
        world.setDynamicProperty(traveler.record, JSON.stringify({ look: traveler.look, cheat: traveler.cheat }));
        particles(gnome.dimension, "minecraft:white_smoke_particle", above(gnome.location, 0.5), 12, 0.35);
        gnome.remove();
        system.runTimeout(() => bringGnome(player, traveler, 1), HOME_TRY_TICKS);
    }
}
/** Everything a gnome is and remembers: its look, whether it's a Cheat Gnome, its owner and its timers. */
function packGnome(gnome) {
    const memory = {};
    for (const id of gnome.getDynamicPropertyIds()) {
        memory[id] = gnome.getDynamicProperty(id);
    }
    return { look: getLook(gnome), cheat: isCheatGnome(gnome), memory };
}
/** Sets the travelling gnome down next to the player, or puts it in their pocket if there's no room. */
function bringGnome(player, traveler, attempt) {
    // The player left the game: the world record hands the gnome back when they return.
    if (!player.isValid)
        return;
    const spot = spotNextTo(player);
    if (!spot && attempt < HOME_TRIES) {
        system.runTimeout(() => bringGnome(player, traveler, attempt + 1), HOME_TRY_TICKS);
        return;
    }
    if (spot) {
        try {
            const gnome = player.dimension.spawnEntity(GNOME_ENTITY, spot);
            setLook(gnome, traveler.look);
            setCheatGnome(gnome, traveler.cheat);
            for (const [id, value] of Object.entries(traveler.memory)) {
                gnome.setDynamicProperty(id, value);
            }
            gnome.setRotation({ x: 0, y: yawTowards(spot, player.location) });
            markVisited(gnome);
            particles(gnome.dimension, "minecraft:white_smoke_particle", above(spot, 0.5), 12, 0.35);
            sound(gnome.dimension, "mob.shulker.teleport", spot, 1, 1.3);
            world.setDynamicProperty(traveler.record, undefined);
            return;
        }
        catch {
            // Couldn't set it down after all: fall through to the pocket.
        }
    }
    give(player, makeGnomeItem(traveler.look, traveler.cheat));
    world.setDynamicProperty(traveler.record, undefined);
    tell(player, "§eThere wasn't room for the gnome next to you, so it rode home in your pocket.");
}
/** Hands back a gnome whose trip home was cut short by the player leaving the game. Call when a player joins. */
export function deliverHomeboundGnome(player) {
    const prefix = `${HOMEBOUND}${player.id}:`;
    for (const key of world.getDynamicPropertyIds()) {
        if (!key.startsWith(prefix))
            continue;
        const raw = world.getDynamicProperty(key);
        world.setDynamicProperty(key, undefined);
        try {
            const { look, cheat } = JSON.parse(String(raw));
            give(player, makeGnomeItem(look, cheat === true));
            tell(player, "§eYour gnome caught up with you. It's in your pocket.");
        }
        catch {
            // A broken record: nothing sensible to hand back.
        }
    }
}
/** The nearest free spot beside the player (never on the bed), working outwards up to three blocks. */
function spotNextTo(player) {
    const dimension = player.dimension;
    const x = Math.floor(player.location.x);
    const y = Math.floor(player.location.y);
    const z = Math.floor(player.location.z);
    for (let r = 1; r <= 3; r++) {
        for (const dy of [0, 1, -1]) {
            for (let dx = -r; dx <= r; dx++) {
                for (let dz = -r; dz <= r; dz++) {
                    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r)
                        continue;
                    const spot = { x: x + dx, y: y + dy, z: z + dz };
                    if (roomForGnome(dimension, spot)) {
                        return { x: spot.x + 0.5, y: spot.y, z: spot.z + 0.5 };
                    }
                }
            }
        }
    }
    return undefined;
}
function roomForGnome(dimension, location) {
    try {
        const block = dimension.getBlock(location);
        const head = block?.above();
        const floor = block?.below();
        return !!block && !!head && !!floor && block.isAir && head.isAir && !floor.isAir && !floor.isLiquid
            && !floor.typeId.endsWith("bed");
    }
    catch {
        // Not loaded yet.
        return false;
    }
}
function repairAll(player) {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!container)
        return 0;
    let fixed = 0;
    for (let slot = 0; slot < container.size; slot++) {
        const item = container.getItem(slot);
        const durability = item?.getComponent(ItemComponentTypes.Durability);
        if (item && durability && durability.damage > 0) {
            durability.damage = 0;
            container.setItem(slot, item);
            fixed++;
        }
    }
    return fixed;
}
/** Grows every crop around the player to full size. */
function growCrops(player, radius) {
    const dimension = player.dimension;
    const origin = player.location;
    let grown = 0;
    for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
            for (let dy = -3; dy <= 3; dy++) {
                let block;
                try {
                    block = dimension.getBlock({ x: Math.floor(origin.x) + dx, y: Math.floor(origin.y) + dy, z: Math.floor(origin.z) + dz });
                }
                catch {
                    continue;
                }
                if (!block || !CROPS.has(block.typeId))
                    continue;
                const current = block.permutation.getState("growth");
                if (typeof current !== "number")
                    continue;
                // Crops top out at different stages, so step down from 7 until one is accepted.
                for (let stage = 7; stage > current; stage--) {
                    try {
                        const next = block.permutation.withState("growth", stage);
                        block.setPermutation(next);
                        particles(dimension, "minecraft:crop_growth_emitter", block.center(), 1, 0);
                        grown++;
                        break;
                    }
                    catch {
                        // Not a valid stage for this crop; try the next one down.
                    }
                }
            }
        }
    }
    return grown;
}
