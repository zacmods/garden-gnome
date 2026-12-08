import { CommandPermissionLevel, PlayerPermissionLevel, world } from "@minecraft/server";
/**
 * Who may do what. In your own single-player world you can do everything; with other players around, Cheat
 * Gnomes belong to whoever placed them, and settings and world-changing cheats are for operators.
 */
const OWNER_ID = "gardengnome:owner_id";
const OWNER_NAME = "gardengnome:owner_name";
export function isOperator(player) {
    return player.playerPermissionLevel === PlayerPermissionLevel.Operator
        || player.commandPermissionLevel >= CommandPermissionLevel.GameDirectors;
}
/** Nobody else is online. */
export function isSolo() {
    return world.getAllPlayers().length <= 1;
}
export function canEditSettings(player) {
    return isOperator(player) || isSolo();
}
/** Time, weather, Shoo Monsters and Instant Harvest change things for everyone nearby. */
export function canUseWorldCheats(player) {
    return isOperator(player) || isSolo();
}
export function hasOwner(gnome) {
    return typeof gnome.getDynamicProperty(OWNER_ID) === "string";
}
export function ownerName(gnome) {
    const name = gnome.getDynamicProperty(OWNER_NAME);
    return typeof name === "string" ? name : "someone";
}
export function setOwner(gnome, player) {
    gnome.setDynamicProperty(OWNER_ID, player.id);
    gnome.setDynamicProperty(OWNER_NAME, player.name);
}
/** The gnome's owner, an operator, or anyone if the gnome has no owner yet. */
export function canUseCheatMenu(player, gnome) {
    return !hasOwner(gnome) || gnome.getDynamicProperty(OWNER_ID) === player.id || isOperator(player);
}
/** Picking a gnome up follows the same rule. */
export const canPickUp = canUseCheatMenu;
