package com.gardengnome.gameplay;

import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.Permissions;

import com.gardengnome.block.GnomeBlockEntity;

/**
 * Who may do what. In your own single-player world you can do everything; on a server (or a LAN world with
 * friends online) Cheat Gnomes belong to whoever placed them, and settings and world-changing cheats are for
 * operators.
 */
public final class Access {
	private Access() {
	}

	/** Operator, or "Allow Cheats" in a single-player world. */
	public static boolean isOperator(ServerPlayer player) {
		return player.permissions().hasPermission(Permissions.COMMANDS_GAMEMASTER);
	}

	/** A single-player world with nobody else online. */
	public static boolean isSolo(MinecraftServer server) {
		return !server.isDedicatedServer() && server.getPlayerCount() <= 1;
	}

	public static boolean canEditSettings(ServerPlayer player) {
		return isOperator(player) || isSolo(player.level().getServer());
	}

	/** Time, weather, Shoo Monsters and Instant Harvest change things for everyone nearby. */
	public static boolean canUseWorldCheats(ServerPlayer player) {
		return isOperator(player) || isSolo(player.level().getServer());
	}

	/** The cheat menu: the gnome's owner, an operator, or anyone if the gnome has no owner yet. */
	public static boolean canUseCheatMenu(ServerPlayer player, GnomeBlockEntity gnome) {
		return !gnome.hasOwner() || gnome.isOwner(player.getUUID()) || isOperator(player);
	}

	/** Picking a gnome up: its owner, an operator, or anyone if it has no owner. */
	public static boolean canPickUp(ServerPlayer player, GnomeBlockEntity gnome) {
		return canUseCheatMenu(player, gnome);
	}
}
