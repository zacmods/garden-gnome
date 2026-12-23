package com.gardengnome.client;

import java.util.List;
import java.util.function.ToIntFunction;

import net.minecraft.client.Minecraft;
import net.minecraft.client.color.block.BlockTintSource;
import net.minecraft.client.renderer.block.BlockAndTintGetter;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.state.BlockState;

import net.minecraftforge.client.event.RegisterColorHandlersEvent;
import net.minecraftforge.client.model.data.ModelData;
import net.minecraftforge.client.model.data.ModelDataManager;

import com.gardengnome.GardenGnome;
import com.gardengnome.block.GnomeBlockEntity;
import com.gardengnome.block.GnomeLook;
import com.gardengnome.net.OpenGnomeMenuPayload;

/** Client-only setup. Only called on the client, from GardenGnome and GnomeNetwork. */
public final class GardenGnomeClient {
	private GardenGnomeClient() {
	}

	public static void init() {
		RegisterColorHandlersEvent.Block.BUS.addListener(GardenGnomeClient::registerTints);
	}

	private static void registerTints(RegisterColorHandlersEvent.Block event) {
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

	/** The server asked to open the cheat menu (or straight to the settings page). */
	public static void openMenu(OpenGnomeMenuPayload payload) {
		if (payload.settingsOnly()) {
			Minecraft.getInstance().gui.setScreen(new GnomeSettingsScreen(null, payload));
		} else {
			Minecraft.getInstance().gui.setScreen(new CheatMenuScreen(payload));
		}
	}

	private static BlockTintSource fromLook(ToIntFunction<GnomeLook> part) {
		return new BlockTintSource() {
			@Override
			public int color(BlockState state) {
				return 0xFF000000 | part.applyAsInt(GnomeLook.DEFAULT);
			}

			@Override
			public int colorInWorld(BlockState state, BlockAndTintGetter level, BlockPos pos) {
				// The chunk-meshing region is a BlockGetter, which Forge gives the client level's model data manager.
				// (Forge's own chunk meshing reads it from this thread too.)
				ModelDataManager manager = level instanceof BlockGetter getter ? getter.getModelDataManager() : null;
				ModelData data = manager != null ? manager.getAt(pos) : null;
				GnomeLook look = data != null ? data.get(GnomeBlockEntity.LOOK) : null;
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
