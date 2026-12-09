import { CommandPermissionLevel, CustomCommandStatus, Direction, ItemStack, Player, system, world, } from "@minecraft/server";
import { canEditSettings, canPickUp, canUseCheatMenu, hasOwner, ownerName, setOwner } from "./access.js";
import { GIFT_COOLDOWN_TICKS, getConfig } from "./config.js";
import { above, consumeHeld, give, isCreative, particles, say, sound, tell } from "./fx.js";
import { CHEAT_GNOME_ITEM, COLOR_NAMES, DEFAULT_LOOK, FACE_NAMES, GNOME_ENTITY, faceIndex, getLook, isCheatGnome, isDecoy, isGnome, lookFromItem, makeGnomeItem, setCheatGnome, setLook, terracottaName, terracottaValue, woolColor, } from "./look.js";
import { isNeglected, markVisited, now, popDecoy, prankedRecently, randomPrank, tickEffects, tickNeglect } from "./mischief.js";
import { TREAT_EFFECTS, describe, dailyGift, natureGift, offeringKind, shinyGift } from "./rewards.js";
import { showCheatMenu, showSettings } from "./ui.js";
import { deliverHomeboundGnome } from "./cheats.js";
// ===================================================================== startup: item placing and the settings command
const FACE_OFFSET = {
    [Direction.Up]: { x: 0, y: 1, z: 0 },
    [Direction.Down]: { x: 0, y: -1, z: 0 },
    [Direction.North]: { x: 0, y: 0, z: -1 },
    [Direction.South]: { x: 0, y: 0, z: 1 },
    [Direction.East]: { x: 1, y: 0, z: 0 },
    [Direction.West]: { x: -1, y: 0, z: 0 },
};
system.beforeEvents.startup.subscribe((event) => {
    // Using a gnome item on a block places the statue there, keeping its look.
    event.itemComponentRegistry.registerCustomComponent("gardengnome:gnome_placer", {
        onUseOn(use) {
            const player = use.source;
            if (!(player instanceof Player))
                return;
            const offset = FACE_OFFSET[use.blockFace];
            const target = { x: use.block.x + offset.x, y: use.block.y + offset.y, z: use.block.z + offset.z };
            const look = lookFromItem(use.itemStack);
            const cheat = use.itemStack.typeId === CHEAT_GNOME_ITEM;
            system.run(() => placeGnome(player, target, look, cheat));
        },
    });
    // /gardengnome:gnomesettings opens the settings for anyone with cheats on.
    event.customCommandRegistry.registerCommand({
        name: "gardengnome:gnomesettings",
        description: "Open the Garden Gnome settings",
        permissionLevel: CommandPermissionLevel.GameDirectors,
        cheatsRequired: true,
    }, (origin) => {
        const player = origin.initiator ?? origin.sourceEntity;
        if (player instanceof Player) {
            system.run(() => showSettings(player));
            return { status: CustomCommandStatus.Success };
        }
        return { status: CustomCommandStatus.Failure, message: "Only players can open the gnome settings." };
    });
});
function placeGnome(player, target, look, cheat) {
    const dimension = player.dimension;
    const block = dimension.getBlock(target);
    if (!block || !block.isAir || !block.above()?.isAir) {
        say(player, "There isn't room for the gnome there.");
        return;
    }
    const spot = { x: target.x + 0.5, y: target.y, z: target.z + 0.5 };
    const gnome = dimension.spawnEntity(GNOME_ENTITY, spot);
    setLook(gnome, look);
    setCheatGnome(gnome, cheat);
    gnome.setRotation({ x: 0, y: player.getRotation().y + 180 });
    setOwner(gnome, player);
    markVisited(gnome);
    consumeHeld(player);
    sound(dimension, "dig.stone", spot, 1, 1);
    // The Nether Star upgrade isn't a crafting recipe on Bedrock, so tell each player about it once.
    if (!cheat && player.getDynamicProperty("gardengnome:upgrade_tip") !== true) {
        player.setDynamicProperty("gardengnome:upgrade_tip", true);
        tell(player, "§7Tip: use wool or terracotta on your gnome to dress it, and a §dNether Star§7 to turn it into a §dCheat Gnome§7.");
    }
}
/**
 * Opens the cheat menu if this player may use this Cheat Gnome; an unowned gnome is claimed by its first user.
 * Someone else's Cheat Gnome acts like a Garden Gnome for them, so this returns false.
 */
function tryCheatMenu(player, gnome) {
    if (!canUseCheatMenu(player, gnome)) {
        say(player, `§7This Cheat Gnome belongs to ${ownerName(gnome)}, so it treats you like a Garden Gnome.`);
        return false;
    }
    if (!hasOwner(gnome)) {
        setOwner(gnome, player);
        tell(player, "§dThis Cheat Gnome is now yours. Only you (and operators) can use its cheat menu.");
    }
    markVisited(gnome);
    showCheatMenu(player, gnome);
    return true;
}
function notYours(player, gnome) {
    say(player, `§7This gnome belongs to ${ownerName(gnome)}.`);
}
// ===================================================================== right-click
world.beforeEvents.playerInteractWithEntity.subscribe((event) => {
    if (!isGnome(event.target))
        return;
    event.cancel = true;
    const player = event.player;
    const gnome = event.target;
    const heldId = event.itemStack?.typeId;
    system.run(() => {
        if (player.isValid && gnome.isValid)
            onInteract(player, gnome, heldId);
    });
});
function onInteract(player, gnome, heldId) {
    if (isDecoy(gnome)) {
        popDecoy(gnome);
        return;
    }
    const cheat = isCheatGnome(gnome);
    if (!heldId) {
        if (player.isSneaking) {
            if (canEditSettings(player)) {
                showSettings(player);
            }
            else {
                say(player, "Sneak + hit the gnome to pick it up.");
            }
            return;
        }
        if (!cheat || !tryCheatMenu(player, gnome)) {
            dailyGiftFor(player, gnome);
        }
        return;
    }
    // Dressing: wool on the hat (sneak for the beard), terracotta for the coat and face.
    const wool = woolColor(heldId);
    if (wool >= 0) {
        if (!canPickUp(player, gnome))
            return notYours(player, gnome);
        const look = getLook(gnome);
        const part = player.isSneaking ? "beard" : "hat";
        setLook(gnome, { ...look, [part]: wool });
        consumeHeld(player);
        markVisited(gnome);
        sound(gnome.dimension, "dig.cloth", gnome.location, 1, 1.2);
        particles(gnome.dimension, "minecraft:villager_happy", above(gnome.location, 0.9), 5, 0.3);
        say(player, `${part === "hat" ? "Hat" : "Beard"}: ${COLOR_NAMES[wool]}${part === "hat" ? " §7(sneak to dye the beard)" : ""}`);
        return;
    }
    const terracotta = terracottaValue(heldId);
    if (terracotta >= 0) {
        if (!canPickUp(player, gnome))
            return notYours(player, gnome);
        const look = { ...getLook(gnome), terracotta };
        setLook(gnome, look);
        consumeHeld(player);
        markVisited(gnome);
        sound(gnome.dimension, "dig.stone", gnome.location, 1, 1.2);
        particles(gnome.dimension, "minecraft:villager_happy", above(gnome.location, 0.9), 5, 0.3);
        say(player, `Coat: ${terracottaName(terracotta)}, face: ${FACE_NAMES[faceIndex(look)]}`);
        return;
    }
    // Upgrade: a Nether Star turns a Garden Gnome into a Cheat Gnome.
    if (heldId === "minecraft:nether_star") {
        if (cheat) {
            say(player, "This gnome is already a Cheat Gnome.");
            return;
        }
        if (!canPickUp(player, gnome))
            return notYours(player, gnome);
        if (!hasOwner(gnome))
            setOwner(gnome, player);
        setCheatGnome(gnome, true);
        consumeHeld(player);
        markVisited(gnome);
        sound(gnome.dimension, "random.totem", gnome.location, 0.8, 1.2);
        particles(gnome.dimension, "minecraft:totem_manual", above(gnome.location, 0.8), 1, 0);
        tell(player, "§dThe gnome is now a Cheat Gnome! §7Right-click it with an empty hand for the cheat menu.");
        return;
    }
    if (getConfig().offerings && offeringKind(heldId) !== "none") {
        makeOffering(player, gnome, heldId);
        return;
    }
    if (!cheat || !tryCheatMenu(player, gnome)) {
        say(player, "The gnome doesn't seem interested in that.");
    }
}
function dailyGiftFor(player, gnome) {
    const config = getConfig();
    if (!config.dailyGift) {
        markVisited(gnome);
        say(player, config.offerings ? "The gnome eyes your empty hands. Maybe bring it something?" : "The gnome smiles at you.");
        particles(gnome.dimension, "minecraft:villager_happy", above(gnome.location, 0.8), 5, 0.3);
        return;
    }
    // A gnome left alone for days may get its prank in before handing over a gift.
    if (config.mischief && isNeglected(gnome) && Math.random() < 0.5) {
        tell(player, "§5The gnome has been lonely...");
        randomPrank(player, gnome);
    }
    markVisited(gnome);
    const time = now();
    const last = player.getDynamicProperty("gardengnome:last_gift");
    // The timer belongs to the player, so moving a gnome or owning several doesn't give extra gifts.
    const readyAt = typeof last === "number" && last <= time ? last + GIFT_COOLDOWN_TICKS : time;
    if (time >= readyAt) {
        const gift = dailyGift();
        tell(player, `§aThe gnome hands you a gift: ${describe(gift)}`);
        give(player, gift);
        player.setDynamicProperty("gardengnome:last_gift", time);
        celebrate(gnome);
    }
    else {
        const minutes = Math.max(1, Math.ceil((readyAt - time) / 1200));
        say(player, `You've had your gift for today. Come back in about ${minutes} min.`);
        particles(gnome.dimension, "minecraft:note_particle", above(gnome.location, 1.1), 1, 0.2);
    }
}
function makeOffering(player, gnome, heldId) {
    const kind = offeringKind(heldId);
    const name = describe(new ItemStack(heldId, 1)).replace(/^1x /, "");
    consumeHeld(player);
    markVisited(gnome);
    switch (kind) {
        case "flower": {
            const gift = natureGift();
            tell(player, `§aThe gnome sniffs the ${name} happily and gives you ${describe(gift)}.`);
            give(player, gift);
            particles(gnome.dimension, "minecraft:heart_particle", above(gnome.location, 1), 3, 0.3);
            sound(gnome.dimension, "item.bone_meal.use", gnome.location, 1, 1.2);
            break;
        }
        case "shiny": {
            const rolls = heldId === "minecraft:gold_block" ? 9 : 1;
            for (let i = 0; i < rolls; i++)
                give(player, shinyGift());
            tell(player, rolls > 1
                ? `§6The gnome's eyes go wide at the ${name}! It empties its pockets for you.`
                : `§6The gnome pockets the ${name} and slips you something shiny.`);
            celebrate(gnome);
            break;
        }
        case "treat": {
            const [effect, seconds, label] = TREAT_EFFECTS[Math.floor(Math.random() * TREAT_EFFECTS.length)];
            player.addEffect(effect, seconds * 20, { amplifier: 0 });
            player.addExperience(5);
            tell(player, `§dThe gnome munches the ${name}. You feel a little blessed: ${label}!`);
            particles(gnome.dimension, "minecraft:heart_particle", above(gnome.location, 1), 4, 0.3);
            sound(gnome.dimension, "random.eat", gnome.location, 1, 1.3);
            break;
        }
        case "insult":
            say(player, "§cThe gnome is deeply offended.");
            particles(gnome.dimension, "minecraft:villager_angry", above(gnome.location, 1), 3, 0.3);
            sound(gnome.dimension, "mob.villager.no", gnome.location, 1, 1.5);
            if (getConfig().mischief)
                randomPrank(player, gnome);
            break;
        default:
            break;
    }
}
function celebrate(gnome) {
    particles(gnome.dimension, "minecraft:villager_happy", above(gnome.location, 0.9), 10, 0.35);
    sound(gnome.dimension, "chime.amethyst_block", gnome.location, 1, 1.2);
    sound(gnome.dimension, "random.orb", gnome.location, 0.6, 1);
}
// ===================================================================== hitting: sneak to pick up, otherwise it might get cranky
world.afterEvents.entityHitEntity.subscribe((event) => {
    const player = event.damagingEntity;
    const gnome = event.hitEntity;
    if (!(player instanceof Player) || !isGnome(gnome))
        return;
    if (isDecoy(gnome)) {
        popDecoy(gnome);
        return;
    }
    if (player.isSneaking) {
        if (!canPickUp(player, gnome)) {
            say(player, `§7This gnome belongs to ${ownerName(gnome)}. Only they (or an operator) can pick it up.`);
            return;
        }
        const item = makeGnomeItem(getLook(gnome), isCheatGnome(gnome));
        particles(gnome.dimension, "minecraft:white_smoke_particle", above(gnome.location, 0.5), 8, 0.3);
        sound(gnome.dimension, "random.pop", gnome.location, 1, 1);
        gnome.remove();
        give(player, item);
        return;
    }
    if (getConfig().mischief && !isCreative(player) && !prankedRecently(gnome, 100) && Math.random() < 0.5) {
        say(player, "§cThe gnome remembers that.");
        randomPrank(player, gnome);
    }
    else {
        say(player, "The gnome doesn't budge. (Sneak + hit to pick it up.)");
        sound(gnome.dimension, "dig.stone", gnome.location, 1, 1.4);
    }
});
// ===================================================================== join gift and timers
// A gnome whose trip home was cut short when its player left the game.
world.afterEvents.playerSpawn.subscribe((event) => {
    if (event.initialSpawn)
        deliverHomeboundGnome(event.player);
});
world.afterEvents.playerSpawn.subscribe((event) => {
    if (!event.initialSpawn || !getConfig().giveGnomeOnFirstJoin)
        return;
    const player = event.player;
    if (player.getDynamicProperty("gardengnome:received") === true)
        return;
    player.setDynamicProperty("gardengnome:received", true);
    give(player, makeGnomeItem(DEFAULT_LOOK, false));
    tell(player, "A little garden gnome has found its way into your pockets.");
});
system.runInterval(tickEffects, 2);
system.runInterval(tickNeglect, 200);
