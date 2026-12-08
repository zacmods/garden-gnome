import { ItemStack } from "@minecraft/server";
function roll(table) {
    const total = table.reduce((sum, entry) => sum + entry[3], 0);
    let pick = Math.random() * total;
    for (const [id, min, max, weight] of table) {
        pick -= weight;
        if (pick < 0) {
            return new ItemStack(id, min + Math.floor(Math.random() * (max - min + 1)));
        }
    }
    const [id, min] = table[0];
    return new ItemStack(id, min);
}
/** The once-a-day gift: mostly handy, sometimes great. */
const DAILY = [
    ["minecraft:emerald", 1, 3, 20],
    ["minecraft:bread", 2, 4, 10],
    ["minecraft:cookie", 3, 6, 10],
    ["minecraft:bone_meal", 4, 8, 12],
    ["minecraft:iron_ingot", 2, 4, 10],
    ["minecraft:gold_nugget", 6, 12, 8],
    ["minecraft:lapis_lazuli", 4, 8, 8],
    ["minecraft:experience_bottle", 2, 4, 8],
    ["minecraft:golden_carrot", 2, 3, 6],
    ["minecraft:oak_sapling", 1, 2, 3],
    ["minecraft:cherry_sapling", 1, 2, 3],
    ["minecraft:ender_pearl", 1, 2, 4],
    ["minecraft:name_tag", 1, 1, 3],
    ["minecraft:amethyst_shard", 2, 4, 4],
    ["minecraft:diamond", 1, 1, 2],
    ["minecraft:golden_apple", 1, 1, 2],
];
/** Flowers buy garden goodies. */
const NATURE = [
    ["minecraft:bone_meal", 1, 2, 30],
    ["minecraft:wheat_seeds", 2, 4, 12],
    ["minecraft:pumpkin_seeds", 1, 2, 8],
    ["minecraft:melon_seeds", 1, 2, 8],
    ["minecraft:beetroot_seeds", 2, 3, 8],
    ["minecraft:sweet_berries", 2, 4, 8],
    ["minecraft:glow_berries", 1, 3, 6],
    ["minecraft:honeycomb", 1, 2, 6],
    ["minecraft:moss_block", 2, 4, 6],
    ["minecraft:oak_sapling", 1, 1, 4],
    ["minecraft:birch_sapling", 1, 1, 4],
    ["minecraft:cherry_sapling", 1, 1, 3],
    ["minecraft:torchflower_seeds", 1, 1, 2],
    ["minecraft:pitcher_pod", 1, 1, 2],
];
/** Gold and gems buy shiny things. */
const SHINY = [
    ["minecraft:emerald", 1, 1, 30],
    ["minecraft:lapis_lazuli", 3, 6, 15],
    ["minecraft:redstone", 4, 8, 15],
    ["minecraft:quartz", 2, 4, 12],
    ["minecraft:iron_ingot", 1, 2, 12],
    ["minecraft:copper_ingot", 3, 6, 8],
    ["minecraft:amethyst_shard", 2, 3, 6],
    ["minecraft:diamond", 1, 1, 2],
];
export const dailyGift = () => roll(DAILY);
export const natureGift = () => roll(NATURE);
export const shinyGift = () => roll(SHINY);
/** Blessings for treats: effect id, seconds, display name. */
export const TREAT_EFFECTS = [
    ["speed", 180, "Speed"],
    ["haste", 180, "Haste"],
    ["regeneration", 30, "Regeneration"],
    ["jump_boost", 180, "Jump Boost"],
    ["night_vision", 240, "Night Vision"],
    ["absorption", 120, "Absorption"],
];
/** Readable name for a gift, like "3x Emerald". */
export function describe(item) {
    const name = item.typeId.replace("minecraft:", "").split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
    return `${item.amount}x ${name}`;
}
const FLOWERS = new Set([
    "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet", "red_tulip", "orange_tulip", "white_tulip",
    "pink_tulip", "oxeye_daisy", "cornflower", "lily_of_the_valley", "sunflower", "lilac", "rose_bush", "peony",
    "torchflower", "pitcher_plant", "pink_petals", "closed_eyeblossom", "open_eyeblossom", "cactus_flower", "wildflowers",
].map((id) => "minecraft:" + id));
const SHINY_ITEMS = new Set(["gold_ingot", "raw_gold", "gold_block", "emerald", "diamond", "amethyst_shard"].map((id) => "minecraft:" + id));
const TREATS = new Set([
    "cookie", "cake", "pumpkin_pie", "sweet_berries", "glow_berries", "honey_bottle", "golden_carrot",
    "golden_apple", "apple", "bread", "mushroom_stew",
].map((id) => "minecraft:" + id));
const INSULTS = new Set(["rotten_flesh", "poisonous_potato", "spider_eye", "bone", "dirt"].map((id) => "minecraft:" + id));
export function offeringKind(typeId) {
    if (FLOWERS.has(typeId))
        return "flower";
    if (SHINY_ITEMS.has(typeId))
        return "shiny";
    if (TREATS.has(typeId))
        return "treat";
    if (INSULTS.has(typeId))
        return "insult";
    return "none";
}
