package com.gardengnome.gameplay;

import java.util.List;
import java.util.Set;

import org.jspecify.annotations.Nullable;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.CropBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.portal.TeleportTransition;
import net.minecraft.world.phys.AABB;

import com.gardengnome.GardenGnome;
import com.gardengnome.block.GnomeBlock;
import com.gardengnome.block.GnomeBlockEntity;

/**
 * The cheat menu. Ids are sent by the client's buttons; names are a nod to The Sims.
 */
public final class Cheats {
	private Cheats() {
	}

	/** Cheat ids in menu order (four to a row). The client uses this list to build its buttons. */
	public static final String[] IDS = {
			"motherlode", "superpowers", "shoo_monsters", "make_all_happy",
			"free_real_estate", "skill_boost", "fix_everything", "gnome_gift",
			"day", "night", "clear_skies", "rain",
			"fly", "take_us_home", "instant_harvest", "settings"
	};

	/** Cheats that change things for everyone: operators only on servers. */
	private static final Set<String> WORLD_CHEATS = Set.of("shoo_monsters", "day", "night", "clear_skies", "rain", "instant_harvest");

	public static boolean isWorldCheat(String id) {
		return WORLD_CHEATS.contains(id);
	}

	public static void run(String cheat, ServerPlayer player, ServerLevel level, BlockPos gnomePos) {
		if (isWorldCheat(cheat) && !Access.canUseWorldCheats(player)) {
			Fx.say(player, Component.translatable("cheat.gardengnome.operators_only").withStyle(ChatFormatting.RED));
			return;
		}

		MinecraftServer server = level.getServer();
		String name = player.getScoreboardName();

		switch (cheat) {
			case "motherlode" -> money(player, level, gnomePos, 64);
			case "superpowers" -> {
				Fx.effect(player, "minecraft:night_vision", 600, 0);
				Fx.effect(player, "minecraft:water_breathing", 600, 0);
				Fx.effect(player, "minecraft:fire_resistance", 600, 0);
			}
			case "shoo_monsters" -> {
				int shooed = shooMonsters(level, player, 32);
				Fx.say(player, Component.translatable("cheat.gardengnome.shoo_monsters.done", shooed));
			}
			case "make_all_happy" -> {
				Fx.command(server, "effect clear " + name);
				Fx.effect(player, "minecraft:instant_health", 1, 9);
				Fx.effect(player, "minecraft:saturation", 1, 19);
				player.clearFire();
				player.setAirSupply(player.getMaxAirSupply());
			}
			case "free_real_estate" -> {
				GnomeInteractions.give(player, new ItemStack(Items.OAK_PLANKS, 64));
				GnomeInteractions.give(player, new ItemStack(Items.STONE_BRICKS, 64));
				GnomeInteractions.give(player, new ItemStack(Items.GLASS, 32));
				GnomeInteractions.give(player, new ItemStack(Items.TORCH, 32));
			}
			case "skill_boost" -> player.giveExperienceLevels(30);
			case "day" -> Fx.command(server, "time set day");
			case "night" -> Fx.command(server, "time set night");
			case "clear_skies" -> Fx.command(server, "weather clear");
			case "rain" -> Fx.command(server, "weather rain");
			case "fly" -> {
				boolean canFly = !player.getAbilities().mayfly;
				player.getAbilities().mayfly = canFly;

				if (!canFly) {
					player.getAbilities().flying = false;
				}

				player.onUpdateAbilities();
				player.setAttached(GardenGnome.GNOME_FLIGHT, canFly);
				Fx.say(player, Component.translatable(canFly ? "cheat.gardengnome.fly.on" : "cheat.gardengnome.fly.off"));
			}
			case "take_us_home" -> takeUsHome(player, level, gnomePos);
			case "fix_everything" -> {
				int fixed = repairAll(player.getInventory());
				Fx.say(player, Component.translatable("cheat.gardengnome.fix_everything.done", fixed));
			}
			case "instant_harvest" -> {
				int grown = growCrops(level, player.blockPosition(), 8);
				Fx.say(player, Component.translatable("cheat.gardengnome.instant_harvest.done", grown));
			}
			case "gnome_gift" -> {
				ItemStack gift = Rewards.dailyGift(level.getRandom());
				Component giftName = GnomeInteractions.describe(gift);
				GnomeInteractions.give(player, gift);
				Fx.tell(player, Component.translatable("gnome.gardengnome.gift", giftName).withStyle(ChatFormatting.GREEN));
			}
			default -> {
				return;
			}
		}

		if (level.getBlockEntity(gnomePos) instanceof GnomeBlockEntity gnome) {
			gnome.markVisited(level.getGameTime());
		}

		Fx.particles(level, "minecraft:enchant", gnomePos.getX() + 0.5, gnomePos.getY() + 1.0, gnomePos.getZ() + 0.5, 0.4, 20, 0.5);
		Fx.sound(level, "minecraft:block.amethyst_block.chime", gnomePos.getX() + 0.5, gnomePos.getY() + 0.5, gnomePos.getZ() + 0.5, 1.0F, 1.5F);
		Fx.tell(player, Component.translatable("cheat.gardengnome.used", Component.translatable("cheat.gardengnome." + cheat))
				.withStyle(ChatFormatting.GRAY)
				.withStyle(style -> style.withItalic(true)));
	}

	/**
	 * Sends the player to their bed (or respawn anchor, or the world spawn if they have neither) and brings the gnome
	 * along: it's set down on a free spot beside them, from any dimension, keeping its look, owner and timers. With no
	 * room there, it goes into their inventory instead.
	 */
	private static void takeUsHome(ServerPlayer player, ServerLevel level, BlockPos gnomePos) {
		// Doesn't use up a respawn anchor's charge. Falls back to the world spawn when the bed or anchor is gone,
		// or when the player has never set one.
		boolean noBed = player.getRespawnConfig() == null;
		TeleportTransition home = player.findRespawnPositionAndUseSpawnBlock(false, TeleportTransition.DO_NOTHING);
		noBed |= home.missingRespawnBlock();
		Fx.particles(level, "minecraft:poof", player.getX(), player.getY() + 1.0, player.getZ(), 0.4, 15, 0.02);

		if (player.teleport(home) == null) {
			// The trip didn't happen, so the gnome stays put.
			return;
		}

		ServerLevel homeLevel = player.level();
		Fx.sound(homeLevel, "minecraft:entity.enderman.teleport", player.getX(), player.getY(), player.getZ(), 1.0F, 1.2F);
		Fx.say(player, Component.translatable(noBed ? "cheat.gardengnome.take_us_home.no_bed" : "cheat.gardengnome.take_us_home.done"));

		// The gnome's old spot is still loaded this tick. The home area is loaded by looking at it.
		if (!(level.getBlockEntity(gnomePos) instanceof GnomeBlockEntity gnome)) {
			return;
		}

		BlockState state = level.getBlockState(gnomePos);
		GnomeBlockEntity traveler = new GnomeBlockEntity(gnomePos, state);
		traveler.copyFrom(gnome);
		boolean cheat = state.getBlock() instanceof GnomeBlock block && block.isCheat();
		BlockPos spot = spotBeside(homeLevel, player.blockPosition());

		Fx.particles(level, "minecraft:poof", gnomePos.getX() + 0.5, gnomePos.getY() + 0.5, gnomePos.getZ() + 0.5, 0.3, 15, 0.02);
		level.removeBlock(gnomePos, false);

		if (spot == null) {
			GnomeInteractions.give(player, traveler.getLook().toStack(cheat));
			Fx.tell(player, Component.translatable("cheat.gardengnome.take_us_home.pocket").withStyle(ChatFormatting.YELLOW));
			return;
		}

		homeLevel.setBlock(spot, state.setValue(GnomeBlock.FACING, facing(spot, player)), Block.UPDATE_ALL);

		if (homeLevel.getBlockEntity(spot) instanceof GnomeBlockEntity moved) {
			moved.copyFrom(traveler);
			moved.markVisited(homeLevel.getGameTime());
		}

		Fx.particles(homeLevel, "minecraft:poof", spot.getX() + 0.5, spot.getY() + 0.5, spot.getZ() + 0.5, 0.3, 15, 0.02);
		Fx.sound(homeLevel, "minecraft:entity.fox.teleport", spot.getX() + 0.5, spot.getY() + 0.5, spot.getZ() + 0.5, 1.0F, 1.3F);
	}

	/** The nearest spot beside the player where the gnome can stand (not on the bed), up to three blocks out. */
	private static @Nullable BlockPos spotBeside(ServerLevel level, BlockPos feet) {
		for (int r = 1; r <= 3; r++) {
			for (int dy : new int[] {0, 1, -1}) {
				for (int dx = -r; dx <= r; dx++) {
					for (int dz = -r; dz <= r; dz++) {
						if (Math.max(Math.abs(dx), Math.abs(dz)) != r) {
							continue;
						}

						BlockPos pos = feet.offset(dx, dy, dz);
						BlockPos below = pos.below();

						if (level.getBlockState(pos).isAir()
								&& level.getBlockState(pos.above()).isAir()
								&& level.getBlockState(below).isFaceSturdy(level, below, Direction.UP)) {
							return pos;
						}
					}
				}
			}
		}

		return null;
	}

	/** The horizontal direction from {@code pos} towards the player. */
	private static Direction facing(BlockPos pos, ServerPlayer player) {
		double dx = player.getX() - (pos.getX() + 0.5);
		double dz = player.getZ() - (pos.getZ() + 0.5);

		if (Math.abs(dx) > Math.abs(dz)) {
			return dx > 0 ? Direction.EAST : Direction.WEST;
		}

		return dz > 0 ? Direction.SOUTH : Direction.NORTH;
	}

	private static void money(ServerPlayer player, ServerLevel level, BlockPos gnomePos, int emeralds) {
		GnomeInteractions.give(player, new ItemStack(Items.EMERALD, emeralds));
		Fx.sound(level, "minecraft:entity.experience_orb.pickup", gnomePos.getX() + 0.5, gnomePos.getY() + 0.5, gnomePos.getZ() + 0.5, 1.0F, 0.8F);
	}

	/** Removes hostile mobs near the player, without drops. Named mobs and bosses are left alone. */
	private static int shooMonsters(ServerLevel level, ServerPlayer player, double radius) {
		AABB area = player.getBoundingBox().inflate(radius);
		List<Mob> monsters = level.getEntitiesOfClass(Mob.class, area, mob -> mob instanceof Enemy && mob.isAlive() && !mob.hasCustomName());
		int shooed = 0;

		for (Mob mob : monsters) {
			String type = BuiltInRegistries.ENTITY_TYPE.getKey(mob.getType()).getPath();

			if (type.equals("wither") || type.equals("ender_dragon") || type.equals("warden") || type.equals("elder_guardian")) {
				continue;
			}

			Fx.particles(level, "minecraft:poof", mob.getX(), mob.getY() + mob.getBbHeight() / 2, mob.getZ(), 0.3, 12, 0.02);
			mob.discard();
			shooed++;
		}

		return shooed;
	}

	private static int repairAll(Inventory inventory) {
		int fixed = 0;

		for (int i = 0; i < inventory.getContainerSize(); i++) {
			ItemStack stack = inventory.getItem(i);

			if (!stack.isEmpty() && stack.isDamageableItem() && stack.getDamageValue() > 0) {
				stack.setDamageValue(0);
				fixed++;
			}
		}

		return fixed;
	}

	/** Grows every crop around the player to full size. */
	private static int growCrops(ServerLevel level, BlockPos center, int radius) {
		int grown = 0;

		for (BlockPos pos : BlockPos.betweenClosed(center.offset(-radius, -3, -radius), center.offset(radius, 3, radius))) {
			BlockState state = level.getBlockState(pos);

			if (state.getBlock() instanceof CropBlock crop && !crop.isMaxAge(state)) {
				level.setBlock(pos, crop.getStateForAge(crop.getMaxAge()), 2);
				Fx.particles(level, "minecraft:happy_villager", pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5, 0.3, 4, 0.0);
				grown++;
			}
		}

		return grown;
	}
}
