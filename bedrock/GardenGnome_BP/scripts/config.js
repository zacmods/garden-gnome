import { world } from "@minecraft/server";
export const DEFAULT_CONFIG = {
    dailyGift: true,
    offerings: true,
    giveGnomeOnFirstJoin: false,
    mischief: false,
    prankFakeBoom: true,
    prankWander: true,
    prankStare: true,
    prankChickens: true,
    prankRainCloud: true,
    prankPumpkinHead: true,
    prankDecoys: true,
    prankCreeperHiss: true,
    prankHiccups: true,
    prankSerenade: true,
    prankSwitcheroo: true,
};
/** Labels and help text for the settings form, in display order. */
export const SETTING_LABELS = [
    ["dailyGift", "Daily Gift", "Garden Gnomes give a random gift once per Minecraft day."],
    ["offerings", "Offerings", "Give a gnome flowers, gold or treats for rewards."],
    ["giveGnomeOnFirstJoin", "Join Gift", "Every player gets one Garden Gnome the first time they join this world."],
    ["mischief", "Mischief", "Harmless pranks when you punch a gnome, insult it, or leave it alone for 3+ days."],
    ["prankFakeBoom", "Prank: Fake Boom", "A loud bang and smoke. No damage."],
    ["prankWander", "Prank: Wandering", "The gnome hops to a new spot nearby."],
    ["prankStare", "Prank: Creepy Stare", "The gnome turns to watch you for two minutes."],
    ["prankChickens", "Prank: Chickens", "Five chickens pop out around you."],
    ["prankRainCloud", "Prank: Rain Cloud", "A little rain cloud follows you for 30 seconds."],
    ["prankPumpkinHead", "Prank: Pumpkin Head", "A carved pumpkin on your head (only if you're not wearing a helmet)."],
    ["prankDecoys", "Prank: Decoy Gnomes", "Fake gnomes appear and vanish when touched."],
    ["prankCreeperHiss", "Prank: Creeper Hiss", "A creeper hisses right behind you. There is no creeper."],
    ["prankHiccups", "Prank: Hiccups", "Little hops for 20 seconds, with Slow Falling so landings are safe."],
    ["prankSerenade", "Prank: Serenade", "The gnome plays you a slightly off-key tune."],
    ["prankSwitcheroo", "Prank: Switcheroo", "You and the gnome swap places."],
];
const KEY = "gardengnome:config";
let cached;
export function getConfig() {
    if (!cached) {
        cached = { ...DEFAULT_CONFIG };
        const raw = world.getDynamicProperty(KEY);
        if (typeof raw === "string") {
            try {
                const saved = JSON.parse(raw);
                for (const key of Object.keys(DEFAULT_CONFIG)) {
                    if (typeof saved[key] === "boolean")
                        cached[key] = saved[key];
                }
            }
            catch {
                // Broken settings: keep the defaults.
            }
        }
    }
    return cached;
}
export function saveConfig(config) {
    cached = { ...config };
    world.setDynamicProperty(KEY, JSON.stringify(cached));
}
/** Days without a visit before a lonely gnome starts pranking. */
export const NEGLECT_DAYS = 3;
/** Ticks between daily gifts: one Minecraft day. */
export const GIFT_COOLDOWN_TICKS = 24000;
