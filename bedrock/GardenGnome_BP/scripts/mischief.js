import { EntityComponentTypes, EquipmentSlot, ItemStack, system, world } from "@minecraft/server";
import { NEGLECT_DAYS, getConfig } from "./config.js";
import { above, particles, say, sound, tell, yawTowards } from "./fx.js";
import { GNOME_ENTITY, isDecoy, markDecoy } from "./look.js";
const PRANK_SETTING = {
    fakeBoom: "prankFakeBoom",
    wander: "prankWander",
    stare: "prankStare",
    chickens: "prankChickens",
    rainCloud: "prankRainCloud",
    pumpkinHead: "prankPumpkinHead",
    decoys: "prankDecoys",
    creeperHiss: "prankCreeperHiss",
    hiccups: "prankHiccups",
    serenade: "prankSerenade",
    switcheroo: "prankSwitcheroo",
};
const TICKS_PER_DAY = 24000;
const STARE_TICKS = 20 * 120;
const RAIN_CLOUD_TICKS = 20 * 30;
/** Gnomes currently staring, and the tick they stop. */
const staring = new Map();
/** Players followed by a rain cloud, and the tick it stops. */
const rainClouds = new Map();
// ---------------------------------------------------------------- gnome memory
export function now() {
    return world.getAbsoluteTime();
}
export function markVisited(gnome) {
    gnome.setDynamicProperty("gardengnome:last_visit", now());
}
function lastVisit(gnome) {
    const value = gnome.getDynamicProperty("gardengnome:last_visit");
    return typeof value === "number" ? value : now();
}
function lastPrank(gnome) {
    const value = gnome.getDynamicProperty("gardengnome:last_prank");
    return typeof value === "number" ? value : 0;
}
export function isNeglected(gnome) {
    return now() - lastVisit(gnome) > NEGLECT_DAYS * TICKS_PER_DAY;
}
export function prankedRecently(gnome, ticks) {
    return now() - lastPrank(gnome) < ticks;
}
// ---------------------------------------------------------------- choosing a prank
export function randomPrank(player, gnome) {
    const config = getConfig();
    let options = Object.keys(PRANK_SETTING).filter((prank) => config[PRANK_SETTING[prank]]);
    const helmet = player.getComponent(EntityComponentTypes.Equippable)?.getEquipment(EquipmentSlot.Head);
    // No point putting a pumpkin on someone already wearing a helmet.
    if (helmet) {
        options = options.filter((prank) => prank !== "pumpkinHead");
    }
    if (options.length === 0)
        return;
    gnome.setDynamicProperty("gardengnome:last_prank", now());
    play(options[Math.floor(Math.random() * options.length)], player, gnome);
}
function play(prank, player, gnome) {
    switch (prank) {
        case "fakeBoom": return fakeBoom(gnome.dimension, gnome.location);
        case "wander": return wander(player, gnome);
        case "stare": return stare(player, gnome);
        case "chickens": return chickens(player);
        case "rainCloud": return rainCloud(player);
        case "pumpkinHead": return pumpkinHead(player, gnome);
        case "decoys": return decoys(player, gnome);
        case "creeperHiss": return creeperHiss(player);
        case "hiccups": return hiccups(player);
        case "serenade": return serenade(player, gnome);
        case "switcheroo": return switcheroo(player, gnome);
    }
}
// ---------------------------------------------------------------- the pranks
/** A big bang and some smoke. */
function fakeBoom(dimension, location) {
    sound(dimension, "random.explode", location, 1, 1.1);
    particles(dimension, "minecraft:large_explosion", above(location, 0.6), 4, 0.6);
    particles(dimension, "minecraft:white_smoke_particle", above(location, 0.5), 20, 0.8);
    particles(dimension, "minecraft:totem_manual", above(location, 0.8), 1, 0);
}
function poof(dimension, location) {
    particles(dimension, "minecraft:white_smoke_particle", above(location, 0.5), 12, 0.35);
}
/** True if a gnome (or a player) can stand at this block position. */
function canStandAt(dimension, location) {
    try {
        const block = dimension.getBlock(location);
        const head = block?.above();
        const floor = block?.below();
        return !!block && !!head && !!floor && block.isAir && head.isAir && !floor.isAir && !floor.isLiquid;
    }
    catch {
        return false;
    }
}
function findSpotNear(dimension, origin, radius, height) {
    for (let attempt = 0; attempt < 40; attempt++) {
        const spot = {
            x: Math.floor(origin.x) + Math.floor(Math.random() * (radius * 2 + 1)) - radius,
            y: Math.floor(origin.y) + Math.floor(Math.random() * (height * 2 + 1)) - height,
            z: Math.floor(origin.z) + Math.floor(Math.random() * (radius * 2 + 1)) - radius,
        };
        if ((spot.x !== Math.floor(origin.x) || spot.z !== Math.floor(origin.z)) && canStandAt(dimension, spot)) {
            return { x: spot.x + 0.5, y: spot.y, z: spot.z + 0.5 };
        }
    }
    return undefined;
}
/** The gnome hops to a new spot nearby. */
function wander(player, gnome) {
    const spot = findSpotNear(gnome.dimension, gnome.location, 5, 2);
    if (!spot) {
        fakeBoom(gnome.dimension, gnome.location);
        return;
    }
    poof(gnome.dimension, gnome.location);
    gnome.teleport(spot, { rotation: { x: 0, y: yawTowards(spot, player.location) } });
    poof(gnome.dimension, spot);
    sound(gnome.dimension, "mob.shulker.teleport", spot, 1, 1.3);
    say(player, "§eHey, where did the gnome go?");
}
/** For two minutes the gnome turns to watch you wherever you go. */
function stare(player, gnome) {
    staring.set(gnome.id, { gnome, until: system.currentTick + STARE_TICKS });
    sound(player.dimension, "ambient.cave", player.location, 0.6, 1);
    say(player, "§8You feel watched...");
}
/** Five chickens pop out around the player. */
function chickens(player) {
    for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5 + Math.random() * 0.5;
        const spot = { x: player.location.x + Math.cos(angle) * 2, y: player.location.y + 0.5, z: player.location.z + Math.sin(angle) * 2 };
        try {
            player.dimension.spawnEntity("minecraft:chicken", spot);
            poof(player.dimension, spot);
        }
        catch {
            // Inside a wall or an unloaded spot: one fewer chicken.
        }
    }
    sound(player.dimension, "mob.chicken.plop", player.location);
    say(player, "§eBawk!");
}
/** A little rain cloud follows the player for 30 seconds. */
function rainCloud(player) {
    rainClouds.set(player.id, { player, until: system.currentTick + RAIN_CLOUD_TICKS });
    sound(player.dimension, "ambient.weather.rain", player.location, 0.5, 1.2);
    say(player, "§bA little cloud has decided to follow you.");
}
/** A carved pumpkin on the player's head, only if the helmet slot is empty. */
function pumpkinHead(player, gnome) {
    const equipment = player.getComponent(EntityComponentTypes.Equippable);
    if (!equipment || equipment.getEquipment(EquipmentSlot.Head)) {
        fakeBoom(gnome.dimension, gnome.location);
        return;
    }
    equipment.setEquipment(EquipmentSlot.Head, new ItemStack("minecraft:carved_pumpkin", 1));
    sound(player.dimension, "pumpkin.carve", player.location);
    say(player, "§6Pumpkin head!");
}
/** Fake gnomes appear nearby and vanish when touched (or after a minute). */
function decoys(player, gnome) {
    let placed = 0;
    for (let i = 0; i < 3; i++) {
        const spot = findSpotNear(gnome.dimension, gnome.location, 4, 1);
        if (!spot)
            continue;
        try {
            const decoy = gnome.dimension.spawnEntity(GNOME_ENTITY, spot);
            markDecoy(decoy);
            decoy.setRotation({ x: 0, y: yawTowards(spot, player.location) });
            poof(gnome.dimension, spot);
            placed++;
        }
        catch {
            // Couldn't place this one.
        }
    }
    if (placed === 0) {
        fakeBoom(gnome.dimension, gnome.location);
        return;
    }
    sound(gnome.dimension, "mob.evocation_illager.prepare_summon", gnome.location, 1, 1.2);
    say(player, "§dGnomes everywhere! Which one is real?");
}
export function popDecoy(decoy) {
    if (!isDecoy(decoy))
        return;
    poof(decoy.dimension, decoy.location);
    sound(decoy.dimension, "random.pop", decoy.location, 1, 1.4);
    decoy.remove();
}
/** A creeper hisses right behind the player. There is no creeper. */
function creeperHiss(player) {
    const view = player.getViewDirection();
    const behind = { x: player.location.x - view.x * 1.5, y: player.location.y + 1, z: player.location.z - view.z * 1.5 };
    sound(player.dimension, "random.fuse", behind, 1, 0.5);
    system.runTimeout(() => {
        if (player.isValid)
            say(player, "§a...made you look.");
    }, 40);
}
/** Six little hops over 20 seconds. Slow Falling keeps every landing soft. */
function hiccups(player) {
    player.addEffect("slow_falling", 24 * 20, { amplifier: 0, showParticles: false });
    say(player, "§e*hic!* The gnome gave you the hiccups.");
    let delay = 10;
    for (let i = 0; i < 6; i++) {
        delay += 50 + Math.floor(Math.random() * 30);
        system.runTimeout(() => {
            if (!player.isValid)
                return;
            player.addEffect("levitation", 10, { amplifier: 1, showParticles: false });
            sound(player.dimension, "random.burp", player.location, 0.9, 1.7);
            particles(player.dimension, "minecraft:basic_bubble_particle_manual", above(player.location, 1.5), 6, 0.2);
        }, delay);
    }
}
/** The gnome's own composition, played slightly off-key. */
function serenade(player, gnome) {
    const notes = [12, 16, 19, 24, 21, 19, 16, 17, 14, 11, 12, 7, 12, 16, 12];
    const gaps = [4, 4, 4, 8, 4, 4, 4, 8, 4, 4, 8, 4, 4, 4, 12];
    const dimension = gnome.dimension;
    const spot = above(gnome.location, 0.8);
    let delay = 5;
    notes.forEach((note, i) => {
        const pitch = Math.pow(2, (note - 12) / 12) * (0.95 + Math.random() * 0.1);
        const instrument = i % 4 === 3 ? "note.bit" : "note.bell";
        system.runTimeout(() => {
            sound(dimension, instrument, spot, 1.2, pitch);
            particles(dimension, "minecraft:note_particle", above(spot, 0.6), 1, 0.3);
        }, delay);
        delay += gaps[i];
    });
    say(player, "§bThe gnome clears its throat...");
}
/** The player and the gnome swap places. */
function switcheroo(player, gnome) {
    const playerSpot = { x: Math.floor(player.location.x) + 0.5, y: Math.floor(player.location.y), z: Math.floor(player.location.z) + 0.5 };
    const gnomeSpot = gnome.location;
    // The gnome needs room where the player stands, and the player needs headroom where the gnome stands.
    const headroom = gnome.dimension.getBlock(above(gnomeSpot, 1))?.isAir ?? false;
    if (player.dimension.id !== gnome.dimension.id || !canStandAt(player.dimension, playerSpot) || !headroom) {
        wander(player, gnome);
        return;
    }
    poof(player.dimension, player.location);
    poof(gnome.dimension, gnomeSpot);
    gnome.teleport(playerSpot, { rotation: { x: 0, y: yawTowards(playerSpot, gnomeSpot) } });
    player.teleport(gnomeSpot);
    sound(gnome.dimension, "mob.endermen.portal", gnomeSpot, 1, 1.4);
    say(player, "§dSwitcheroo!");
}
// ---------------------------------------------------------------- ongoing effects
/** Turns staring gnomes, rains on players with a cloud. Runs every 2 ticks. */
export function tickEffects() {
    const tick = system.currentTick;
    for (const [id, entry] of staring) {
        if (!entry.gnome.isValid || tick > entry.until) {
            staring.delete(id);
            continue;
        }
        const target = entry.gnome.dimension.getPlayers({ location: entry.gnome.location, maxDistance: 24, closest: 1 })[0];
        if (target) {
            entry.gnome.setRotation({ x: 0, y: yawTowards(entry.gnome.location, target.location) });
        }
    }
    if (tick % 4 !== 0)
        return;
    for (const [id, entry] of rainClouds) {
        if (!entry.player.isValid || tick > entry.until) {
            rainClouds.delete(id);
            continue;
        }
        const head = above(entry.player.location, 2.6);
        particles(entry.player.dimension, "minecraft:white_smoke_particle", head, 4, 0.45);
        particles(entry.player.dimension, "minecraft:water_drip_particle", above(head, -0.3), 3, 0.35);
    }
}
/** A neglected gnome now and then pranks whoever wanders by. Runs every 10 seconds. */
export function tickNeglect() {
    const config = getConfig();
    if (!config.mischief)
        return;
    for (const dimensionId of ["overworld", "nether", "the_end"]) {
        const dimension = world.getDimension(dimensionId);
        for (const gnome of dimension.getEntities({ type: GNOME_ENTITY })) {
            if (isDecoy(gnome) || !isNeglected(gnome) || prankedRecently(gnome, 20 * 90) || Math.random() > 0.25)
                continue;
            const player = dimension.getPlayers({ location: gnome.location, maxDistance: 10, closest: 1 })[0];
            if (player && player.getGameMode() !== "Spectator") {
                tell(player, "§5The gnome has been lonely...");
                randomPrank(player, gnome);
            }
        }
    }
}
