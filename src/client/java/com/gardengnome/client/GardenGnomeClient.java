package com.gardengnome.client;

import java.util.List;
import java.util.function.ToIntFunction;

import net.minecraft.client.Minecraft;
import net.minecraft.client.color.block.BlockTintSource;
import net.minecraft.client.renderer.block.BlockAndTintGetter;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.state.BlockState;

import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.client.event.RegisterColorHandlersEvent;
import net.neoforged.neoforge.client.network.event.RegisterClientPayloadHandlersEvent;

import com.gardengnome.GardenGnome;
import com.gardengnome.block.GnomeBlockEntity;
import com.gardengnome.block.GnomeLook;
import com.gardengnome.net.OpenGnomeMenuPayload;

@Mod(value = GardenGnome.MOD_ID, dist = Dist.CLIENT)
public class GardenGnomeClient {
	public GardenGnomeClient(IEventBus modBus) {
		modBus.addListener(GardenGnomeClient::registerTints);
		modBus.addListener(GardenGnomeClient::registerPayloadHandlers);
	}

	private static void registerTints(RegisterColorHandlersEvent.BlockTintSources event) {
		// Hat (tint 0), beard (tint 1) and coat (tint 2) colors come from each gnome's block entity.
		event.register(List.of(
				fromLook(GnomeLook::hatRgb),
				fromLook(GnomeLook::beardRgb),
				fromLook(GnomeLook::coatRgb)
		), GardenGnome.GNOME_BLOCK.get(), GardenGnome.CHEAT_GNOME_BLOCK.get());

		// Decoys always wear the classic outfit.
		event.register(List.of(
				constant(GnomeLook.DEFAULT.hatRgb()),
				constant(GnomeLook.DEFAULT.beardRgb()),
				constant(GnomeLook.DEFAULT.coatRgb())
		), GardenGnome.DECOY_GNOME_BLOCK.get());
	}

	private static void registerPayloadHandlers(RegisterClientPayloadHandlersEvent event) {
		event.register(OpenGnomeMenuPayload.TYPE, (payload, context) -> {
			if (payload.settingsOnly()) {
				Minecraft.getInstance().gui.setScreen(new GnomeSettingsScreen(null, payload));
			} else {
				Minecraft.getInstance().gui.setScreen(new CheatMenuScreen(payload));
			}
		});
	}

	private static BlockTintSource fromLook(ToIntFunction<GnomeLook> part) {
		return new BlockTintSource() {
			@Override
			public int color(BlockState state) {
				return 0xFF000000 | part.applyAsInt(GnomeLook.DEFAULT);
			}

			@Override
			public int colorInWorld(BlockState state, BlockAndTintGetter level, BlockPos pos) {
				GnomeLook look = level.getModelData(pos).get(GnomeBlockEntity.LOOK);
				return 0xFF000000 | part.applyAsInt(look != null ? look : GnomeLook.DEFAULT);
			}
		};
	}

	private static BlockTintSource constant(int rgb) {
		return new BlockTintSource() {
			@Override
			public int color(BlockState state) {
				return 0xFF000000 | rgb;
			}
		};
	}
}
