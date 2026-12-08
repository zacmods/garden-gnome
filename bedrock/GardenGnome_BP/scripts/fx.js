import { EntityComponentTypes } from "@minecraft/server";
/** A short line above the hotbar, in the gnome's voice. */
export function say(player, text) {
    try {
        player.onScreenDisplay.setActionBar(text);
    }
    catch {
        player.sendMessage(text);
    }
}
/** A line in chat. */
export function tell(player, text) {
    player.sendMessage(text);
}
export function sound(dimension, id, location, volume = 1, pitch = 1) {
    try {
        dimension.playSound(id, location, { volume, pitch });
    }
    catch {
        // Unloaded area or unknown sound: not worth breaking anything over.
    }
}
/** Spawns {@code count} copies of a particle scattered within {@code spread} blocks of a point. */
export function particles(dimension, id, location, count = 1, spread = 0) {
    for (let i = 0; i < count; i++) {
        try {
            dimension.spawnParticle(id, {
                x: location.x + (Math.random() * 2 - 1) * spread,
                y: location.y + (Math.random() * 2 - 1) * spread,
                z: location.z + (Math.random() * 2 - 1) * spread,
            });
        }
        catch {
            return;
        }
    }
}
/** Puts the item in the player's inventory, dropping whatever doesn't fit at their feet. */
export function give(player, item) {
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    const leftover = container ? container.addItem(item) : item;
    if (leftover) {
        player.dimension.spawnItem(leftover, player.location);
    }
}
export function isCreative(player) {
    return player.getGameMode() === "Creative";
}
/** Takes one of the item the player is holding (nothing in Creative). */
export function consumeHeld(player) {
    if (isCreative(player))
        return;
    const container = player.getComponent(EntityComponentTypes.Inventory)?.container;
    if (!container)
        return;
    const slot = player.selectedSlotIndex;
    const held = container.getItem(slot);
    if (!held)
        return;
    if (held.amount <= 1) {
        container.setItem(slot, undefined);
    }
    else {
        held.amount -= 1;
        container.setItem(slot, held);
    }
}
export function center(location) {
    return { x: Math.floor(location.x) + 0.5, y: Math.floor(location.y), z: Math.floor(location.z) + 0.5 };
}
export function above(location, dy) {
    return { x: location.x, y: location.y + dy, z: location.z };
}
/** Yaw (degrees) for something at {@code from} to face {@code to}. */
export function yawTowards(from, to) {
    return (Math.atan2(-(to.x - from.x), to.z - from.z) * 180) / Math.PI;
}
