import { EntityComponentTypes, ItemComponentTypes, ItemStack, TimeOfDay, WeatherType, world } from "@minecraft/server";
import { canUseWorldCheats } from "./access.js";
import { give, particles, say, sound, tell } from "./fx.js";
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
    ["go_home", "Go Home", "textures/items/bed_red"],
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
            goHome(player);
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
/** Back to your bed, or to the world spawn if you haven't slept in one. */
function goHome(player) {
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
