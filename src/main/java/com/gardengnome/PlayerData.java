package com.gardengnome;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerPlayer;

/**
 * Per-player data. Forge keeps a player's {@code PlayerPersisted} tag across deaths and dimension changes,
 * so this lives there (the NeoForge version uses data attachments, the Fabric version Fabric's).
 */
public final class PlayerData {
	private static final String RECEIVED_GNOME = GardenGnome.MOD_ID + ":received_gnome";
	private static final String LAST_GIFT = GardenGnome.MOD_ID + ":last_gift";
	private static final String GNOME_FLIGHT = GardenGnome.MOD_ID + ":gnome_flight";

	private PlayerData() {
	}

	private static CompoundTag data(ServerPlayer player) {
		CompoundTag forgeData = player.getPersistentData();
		CompoundTag persisted = forgeData.getCompoundOrEmpty(ServerPlayer.PERSISTED_NBT_TAG);

		if (!forgeData.contains(ServerPlayer.PERSISTED_NBT_TAG)) {
			forgeData.put(ServerPlayer.PERSISTED_NBT_TAG, persisted);
		}

		return persisted;
	}

	/** Whether a player already got their free first-join gnome. */
	public static boolean receivedGnome(ServerPlayer player) {
		return data(player).getBooleanOr(RECEIVED_GNOME, false);
	}

	public static void setReceivedGnome(ServerPlayer player) {
		data(player).putBoolean(RECEIVED_GNOME, true);
	}

	/** Game time of the player's last daily gift, or null if they never got one. */
	public static Long lastGift(ServerPlayer player) {
		CompoundTag data = data(player);
		return data.contains(LAST_GIFT) ? data.getLongOr(LAST_GIFT, 0L) : null;
	}

	public static void setLastGift(ServerPlayer player, long gameTime) {
		data(player).putLong(LAST_GIFT, gameTime);
	}

	/** Whether the player turned on flight from the cheat menu (used to keep fall damage working). */
	public static boolean gnomeFlight(ServerPlayer player) {
		return data(player).getBooleanOr(GNOME_FLIGHT, false);
	}

	public static void setGnomeFlight(ServerPlayer player, boolean flying) {
		data(player).putBoolean(GNOME_FLIGHT, flying);
	}
}
