package com.gardengnome;

import java.util.LinkedHashSet;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Rarity;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.sounds.BlockSoundSets;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.material.PushReaction;

import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.event.server.ServerStoppedEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.fml.loading.FMLEnvironment;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.RegistryObject;

import com.gardengnome.client.GardenGnomeClient;
import com.gardengnome.block.DecoyGnomeBlock;
import com.gardengnome.block.GnomeBlock;
import com.gardengnome.block.GnomeBlockEntity;
import com.gardengnome.block.GnomeLook;
import com.gardengnome.gameplay.FlightFallDamage;
import com.gardengnome.gameplay.GnomeInteractions;
import com.gardengnome.gameplay.Mischief;
import com.gardengnome.gameplay.Scheduler;
import com.gardengnome.net.GnomeNetwork;
import com.gardengnome.recipe.GnomeRecipe;

@Mod(GardenGnome.MOD_ID)
public class GardenGnome {
	public static final String MOD_ID = "gardengnome";
	public static final Logger LOGGER = LoggerFactory.getLogger("Garden Gnome");

	private static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(Registries.BLOCK, MOD_ID);
	private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(Registries.ITEM, MOD_ID);
	private static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(Registries.BLOCK_ENTITY_TYPE, MOD_ID);
	private static final DeferredRegister<net.minecraft.world.item.crafting.RecipeSerializer<?>> RECIPE_SERIALIZERS = DeferredRegister.create(Registries.RECIPE_SERIALIZER, MOD_ID);
	private static final DeferredRegister<CreativeModeTab> CREATIVE_TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, MOD_ID);

	/** The Garden Gnome (kept as "gnome" so gnomes placed with earlier versions stay put). */
	public static final ResourceKey<Block> GNOME_KEY = blockKey("gnome");
	public static final RegistryObject<GnomeBlock> GNOME_BLOCK = BLOCKS.register("gnome",
			() -> new GnomeBlock(gnomeProperties().setId(BLOCKS.key("gnome")), false));
	public static final RegistryObject<BlockItem> GNOME_ITEM = ITEMS.register("gnome",
			() -> new BlockItem(GNOME_BLOCK.get(), new Item.Properties()
					.setId(ITEMS.key("gnome"))
					.rarity(Rarity.RARE)
					.stacksTo(16)));

	/** The Cheat Gnome: a Garden Gnome upgraded with a Nether Star. */
	public static final ResourceKey<Block> CHEAT_GNOME_KEY = blockKey("cheat_gnome");
	public static final RegistryObject<GnomeBlock> CHEAT_GNOME_BLOCK = BLOCKS.register("cheat_gnome",
			() -> new GnomeBlock(gnomeProperties().setId(BLOCKS.key("cheat_gnome")), true));
	public static final RegistryObject<BlockItem> CHEAT_GNOME_ITEM = ITEMS.register("cheat_gnome",
			() -> new BlockItem(CHEAT_GNOME_BLOCK.get(), new Item.Properties()
					.setId(ITEMS.key("cheat_gnome"))
					.rarity(Rarity.EPIC)
					.component(DataComponents.ENCHANTMENT_GLINT_OVERRIDE, true)
					.stacksTo(16)));

	public static final ResourceKey<Block> DECOY_GNOME_KEY = blockKey("decoy_gnome");
	public static final RegistryObject<DecoyGnomeBlock> DECOY_GNOME_BLOCK = BLOCKS.register("decoy_gnome",
			() -> new DecoyGnomeBlock(BlockBehaviour.Properties.of()
					.instabreak()
					.sound(BlockSoundSets.STONE)
					.noOcclusion()
					.pushReaction(PushReaction.POPPED)
					.setId(BLOCKS.key("decoy_gnome"))));

	public static final RegistryObject<BlockEntityType<GnomeBlockEntity>> GNOME_BLOCK_ENTITY = BLOCK_ENTITIES.register("gnome",
			() -> new BlockEntityType<>(GnomeBlockEntity::new, Set.of(GNOME_BLOCK.get(), CHEAT_GNOME_BLOCK.get())));

	public static final ResourceKey<CreativeModeTab> CREATIVE_TAB_KEY = ResourceKey.create(Registries.CREATIVE_MODE_TAB, id("gnomes"));

	public static Identifier id(String path) {
		return Identifier.fromNamespaceAndPath(MOD_ID, path);
	}

	private static BlockBehaviour.Properties gnomeProperties() {
		return BlockBehaviour.Properties.of()
				.strength(1.0F, 1200.0F)
				.sound(BlockSoundSets.STONE)
				.noOcclusion()
				.pushReaction(PushReaction.IMMOVEABLE);
	}

	private static ResourceKey<Block> blockKey(String path) {
		return ResourceKey.create(Registries.BLOCK, id(path));
	}

	public GardenGnome(FMLJavaModLoadingContext modContext) {
		var modBus = modContext.getModBusGroup();
		GnomeConfig.load();

		// Blocks, items, block entity
		BLOCKS.register(modBus);
		ITEMS.register(modBus);
		BLOCK_ENTITIES.register(modBus);

		// Recipe: the Garden Gnome statue. (The Nether Star upgrade is a vanilla "transmute" recipe in data/.)
		RECIPE_SERIALIZERS.register("gnome_statue", () -> GnomeRecipe.SERIALIZER);
		RECIPE_SERIALIZERS.register(modBus);

		// Creative inventory: a tab with every face, coat, hat and beard color
		CREATIVE_TABS.register(CREATIVE_TAB_KEY.identifier().getPath(), () -> CreativeModeTab.builder()
				.title(Component.translatable("itemGroup.gardengnome.gnomes"))
				.icon(() -> GnomeLook.DEFAULT.toStack())
				.displayItems((context, entries) -> {
					Set<GnomeLook> looks = new LinkedHashSet<>();
					looks.add(GnomeLook.DEFAULT);

					// Every face: glazed terracotta in its matching hat color
					for (int color = 0; color < 16; color++) {
						looks.add(new GnomeLook(GnomeLook.RED, GnomeLook.WHITE, 17 + color));
					}

					// Every dyed terracotta coat (classic face)
					for (int color = 0; color < 16; color++) {
						looks.add(new GnomeLook(GnomeLook.RED, GnomeLook.WHITE, 1 + color));
					}

					// Every hat color, then every beard color
					for (int color = 0; color < 16; color++) {
						looks.add(new GnomeLook(color, GnomeLook.WHITE, 0));
					}

					for (int color = 0; color < 16; color++) {
						looks.add(new GnomeLook(GnomeLook.RED, color, 0));
					}

					for (GnomeLook look : looks) {
						entries.accept(look.toStack(false));
					}

					// Cheat Gnomes: one for every face
					entries.accept(GnomeLook.DEFAULT.toStack(true));

					for (int color = 0; color < 16; color++) {
						entries.accept(new GnomeLook(GnomeLook.RED, GnomeLook.WHITE, 17 + color).toStack(true));
					}
				})
				.build());
		CREATIVE_TABS.register(modBus);

		// Networking
		GnomeNetwork.init();

		// First-join gnome
		PlayerEvent.PlayerLoggedInEvent.BUS.addListener(event -> {
			ServerPlayer player = (ServerPlayer) event.getEntity();

			// Undo a shrink ray that was still running when the player left.
			Mischief.unshrink(player.level().getServer(), player);

			if (GnomeConfig.get().giveGnomeOnFirstJoin && !PlayerData.receivedGnome(player)) {
				PlayerData.setReceivedGnome(player);
				GnomeInteractions.give(player, GnomeLook.DEFAULT.toStack());
				player.sendSystemMessage(Component.translatable("gnome.gardengnome.first_join"));
			}
		});

		TickEvent.ServerTickEvent.Post.BUS.addListener(event -> {
			Mischief.tickRainClouds(event.server());
			FlightFallDamage.tick(event.server());
			Scheduler.tick(event.server());
		});
		ServerStoppedEvent.BUS.addListener(event -> {
			Scheduler.clear();
			Mischief.clearRainClouds();
			FlightFallDamage.clear();
		});

		// Client: block tints (the client classes are never loaded on a dedicated server)
		if (FMLEnvironment.dist == Dist.CLIENT) {
			GardenGnomeClient.init();
		}

		LOGGER.info("The gnomes are ready. Psst... try right-clicking one.");
	}
}
