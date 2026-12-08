import { ItemStack } from "@minecraft/server";
/** Colors in vanilla dye order. */
export const COLOR_NAMES = [
    "White", "Orange", "Magenta", "Light Blue", "Yellow", "Lime", "Pink", "Gray",
    "Light Gray", "Cyan", "Purple", "Blue", "Brown", "Green", "Red", "Black",
];
const COLOR_IDS = [
    "white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray",
    "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black",
];
/** Face names: index 0 is the classic face, 1-16 match the glazed terracotta colors. */
export const FACE_NAMES = [
    "Friendly",
    "Serene", "Winking", "Lovestruck", "Teary", "Starry-Eyed", "Cheeky", "Blushing", "Grumpy",
    "Sleepy", "Spectacled", "Pirate", "Too Cool", "Distinguished", "Mischievous", "Furious", "Spooky",
];
export const GNOME_ENTITY = "gardengnome:gnome";
export const GARDEN_GNOME_ITEM = "gardengnome:garden_gnome";
export const CHEAT_GNOME_ITEM = "gardengnome:cheat_gnome";
const P_HAT = "gardengnome:hat";
const P_BEARD = "gardengnome:beard";
const P_TERRACOTTA = "gardengnome:terracotta";
const P_CHEAT = "gardengnome:cheat";
const P_DECOY = "gardengnome:decoy";
export const DEFAULT_LOOK = { hat: 14, beard: 0, terracotta: 0 };
function clamp(value, min, max, fallback) {
    return typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
}
export function faceIndex(look) {
    return look.terracotta >= 17 ? look.terracotta - 16 : 0;
}
export function terracottaName(t) {
    if (t === 0)
        return "Terracotta";
    if (t <= 16)
        return `${COLOR_NAMES[t - 1]} Terracotta`;
    return `${COLOR_NAMES[t - 17]} Glazed Terracotta`;
}
// ---------------------------------------------------------------- entities
export function isGnome(entity) {
    return !!entity && entity.isValid && entity.typeId === GNOME_ENTITY;
}
export function getLook(gnome) {
    return {
        hat: clamp(gnome.getProperty(P_HAT), 0, 15, DEFAULT_LOOK.hat),
        beard: clamp(gnome.getProperty(P_BEARD), 0, 15, DEFAULT_LOOK.beard),
        terracotta: clamp(gnome.getProperty(P_TERRACOTTA), 0, 32, DEFAULT_LOOK.terracotta),
    };
}
export function setLook(gnome, look) {
    gnome.setProperty(P_HAT, look.hat);
    gnome.setProperty(P_BEARD, look.beard);
    gnome.setProperty(P_TERRACOTTA, look.terracotta);
}
export function isCheatGnome(gnome) {
    return gnome.getProperty(P_CHEAT) === true;
}
export function setCheatGnome(gnome, cheat) {
    gnome.setProperty(P_CHEAT, cheat);
}
export function isDecoy(gnome) {
    return gnome.getProperty(P_DECOY) === true;
}
export function markDecoy(gnome) {
    gnome.setProperty(P_DECOY, true);
    gnome.triggerEvent("gardengnome:become_decoy");
}
// ---------------------------------------------------------------- items
/** Builds a gnome item that remembers its look (gnome items don't stack, so they can hold data). */
export function makeGnomeItem(look, cheat) {
    const item = new ItemStack(cheat ? CHEAT_GNOME_ITEM : GARDEN_GNOME_ITEM, 1);
    item.setDynamicProperty("hat", look.hat);
    item.setDynamicProperty("beard", look.beard);
    item.setDynamicProperty("terracotta", look.terracotta);
    item.setLore([
        `§7Hat: ${COLOR_NAMES[look.hat]}`,
        `§7Beard: ${COLOR_NAMES[look.beard]}`,
        `§7Coat: ${terracottaName(look.terracotta)}`,
        `§7Face: ${FACE_NAMES[faceIndex(look)]}`,
        ...(cheat ? [] : ["§8Use a Nether Star on it to make a Cheat Gnome"]),
    ]);
    return item;
}
export function lookFromItem(item) {
    return {
        hat: clamp(item.getDynamicProperty("hat"), 0, 15, DEFAULT_LOOK.hat),
        beard: clamp(item.getDynamicProperty("beard"), 0, 15, DEFAULT_LOOK.beard),
        terracotta: clamp(item.getDynamicProperty("terracotta"), 0, 32, DEFAULT_LOOK.terracotta),
    };
}
// ---------------------------------------------------------------- dressing
/** Wool color index of an item id, or -1. */
export function woolColor(typeId) {
    if (!typeId.startsWith("minecraft:") || !typeId.endsWith("_wool"))
        return -1;
    return COLOR_IDS.indexOf(typeId.slice("minecraft:".length, -"_wool".length));
}
/** Terracotta value (0-32) of an item id, or -1. */
export function terracottaValue(typeId) {
    if (typeId === "minecraft:hardened_clay")
        return 0;
    if (!typeId.startsWith("minecraft:"))
        return -1;
    const path = typeId.slice("minecraft:".length);
    if (path.endsWith("_glazed_terracotta")) {
        const color = path.slice(0, -"_glazed_terracotta".length);
        const index = COLOR_IDS.indexOf(color === "silver" ? "light_gray" : color);
        return index < 0 ? -1 : 17 + index;
    }
    if (path.endsWith("_terracotta")) {
        const index = COLOR_IDS.indexOf(path.slice(0, -"_terracotta".length));
        return index < 0 ? -1 : 1 + index;
    }
    return -1;
}
