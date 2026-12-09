import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { canEditSettings, canUseWorldCheats } from "./access.js";
import { CHEATS, isWorldCheat, runCheat } from "./cheats.js";
import { SETTING_LABELS, getConfig, saveConfig } from "./config.js";
import { say } from "./fx.js";
/** The Cheat Gnome's menu. */
export function showCheatMenu(player, gnome) {
    const form = new ActionFormData().title("§lCheat Gnome").body("§atestingcheats true");
    const worldOk = canUseWorldCheats(player);
    for (const [id, label, icon] of CHEATS) {
        form.button(isWorldCheat(id) && !worldOk ? `${label}\n§8(operators only)` : label, icon);
    }
    form.button("Settings", "textures/items/comparator");
    form.show(player).then((response) => {
        if (response.canceled || response.selection === undefined || !player.isValid)
            return;
        if (response.selection === CHEATS.length) {
            if (canEditSettings(player)) {
                showSettings(player);
            }
            else {
                say(player, "§7With other players online, only operators can change gnome settings.");
            }
            return;
        }
        const cheat = CHEATS[response.selection];
        if (cheat && gnome.isValid) {
            runCheat(cheat[0], player, gnome);
        }
        else if (cheat) {
            say(player, "The gnome has wandered off.");
        }
    }).catch(() => {
        // The form couldn't open (for example the player is in another menu).
    });
}
/** On/off settings for the gnomes, saved in this world. */
export function showSettings(player) {
    const config = getConfig();
    const form = new ModalFormData().title("Gnome Settings");
    for (const [key, label, help] of SETTING_LABELS) {
        form.toggle(label, { defaultValue: config[key], tooltip: help });
    }
    form.submitButton("Save");
    form.show(player).then((response) => {
        if (response.canceled || !response.formValues)
            return;
        const updated = { ...config };
        SETTING_LABELS.forEach(([key], i) => {
            const value = response.formValues?.[i];
            if (typeof value === "boolean")
                updated[key] = value;
        });
        saveConfig(updated);
        say(player, "§aGnome settings saved.");
    }).catch(() => {
        // Ignore: the form couldn't be shown.
    });
}
