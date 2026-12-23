package com.gardengnome.net;

import net.minecraft.core.BlockPos;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;

import net.minecraftforge.network.Channel;
import net.minecraftforge.network.ChannelBuilder;
import net.minecraftforge.network.PacketDistributor;

import com.gardengnome.GardenGnome;
import com.gardengnome.GnomeConfig;
import com.gardengnome.block.GnomeBlock;
import com.gardengnome.block.GnomeBlockEntity;
import com.gardengnome.client.GardenGnomeClient;
import com.gardengnome.gameplay.Access;
import com.gardengnome.gameplay.Cheats;

/** The mod's network channel: the server opens the cheat menu, the client sends cheats and settings back. */
public final class GnomeNetwork {
	private static final int PROTOCOL = 1;

	private static Channel<CustomPacketPayload> channel;

	private GnomeNetwork() {
	}

	public static void init() {
		channel = ChannelBuilder.named(GardenGnome.id("main"))
				.networkProtocolVersion(PROTOCOL)
				.payloadChannel()
				.play()
				.clientbound()
				// A lambda, not a method reference: GardenGnomeClient must not be loaded on a dedicated server.
				.addMain(OpenGnomeMenuPayload.TYPE, OpenGnomeMenuPayload.CODEC, (payload, context) -> GardenGnomeClient.openMenu(payload))
				.serverbound()
				.addMain(GnomeCheatPayload.TYPE, GnomeCheatPayload.CODEC, (payload, context) -> onCheat(payload, context.getSender()))
				.addMain(GnomeSettingPayload.TYPE, GnomeSettingPayload.CODEC, (payload, context) -> onSetting(payload, context.getSender()))
				.build();
	}

	public static void sendToPlayer(ServerPlayer player, CustomPacketPayload payload) {
		channel.send(payload, PacketDistributor.PLAYER.with(player));
	}

	public static void sendToServer(CustomPacketPayload payload) {
		channel.send(payload, PacketDistributor.SERVER.noArg());
	}

	private static void onCheat(GnomeCheatPayload payload, ServerPlayer player) {
		if (player == null) {
			return;
		}

		ServerLevel level = (ServerLevel) player.level();
		BlockPos pos = payload.pos();

		// Cheats only come from a real Cheat Gnome the player is standing near and may use.
		if (!isNearGnome(player, level, pos, true)
				|| !(level.getBlockEntity(pos) instanceof GnomeBlockEntity gnome)
				|| !Access.canUseCheatMenu(player, gnome)) {
			return;
		}

		Cheats.run(payload.cheat(), player, level, pos);
	}

	private static void onSetting(GnomeSettingPayload payload, ServerPlayer player) {
		// Settings are for operators (or anyone in their own single-player world).
		if (player == null || !Access.canEditSettings(player)) {
			return;
		}

		if (GnomeConfig.get().set(payload.key(), payload.value())) {
			GnomeConfig.save();
		}
	}

	private static boolean isNearGnome(ServerPlayer player, ServerLevel level, BlockPos pos, boolean mustBeCheatGnome) {
		return level.getBlockState(pos).getBlock() instanceof GnomeBlock gnome
				&& (!mustBeCheatGnome || gnome.isCheat())
				&& player.distanceToSqr(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5) < 10 * 10;
	}
}
