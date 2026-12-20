package com.gardengnome;

import java.util.LinkedHashSet;
import java.util.Set;

import com.mojang.serialization.Codec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import net.minecraft.core.BlockPos;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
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

import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.attachment.AttachmentType;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;
import net.neoforged.neoforge.registries.DeferredBlock;
import net.neoforged.neoforge.registries.DeferredHolder;
import net.neoforged.neoforge.registries.DeferredItem;
import net.neoforged.neoforge.registries.DeferredRegister;
import net.neoforged.neoforge.registries.NeoForgeRegistries;

import com.gardengnome.block.DecoyGnomeBlock;
import com.gardengnome.block.GnomeBlock;
import com.gardengnome.block.GnomeBlockEntity;
import com.gardengnome.block.GnomeLook;
import com.gardengnome.gameplay.Access;
import com.gardengnome.gameplay.Cheats;
import com.gardengnome.gameplay.FlightFallDamage;
import com.gardengnome.gameplay.GnomeInteractions;
import com.gardengnome.gameplay.Mischief;
import com.gardengnome.gameplay.Scheduler;
import com.gardengnome.net.GnomeCheatPayload;
import com.gardengnome.net.GnomeSettingPayload;
import com.gardengnome.net.OpenGnomeMenuPayload;
import com.gardengnome.recipe.GnomeRecipe;

@Mod(GardenGnome.MOD_ID)
public class GardenGnome {
	public static final String MOD_ID = "gardengnome";
	public static final Logger LOGGER = LoggerFactory.getLogger("Garden Gnome");

	private static final DeferredRegister.Blocks BLOCKS = DeferredRegister.createBlocks(MOD_ID);
	private static final DeferredRegister.Items ITEMS = DeferredRegister.createItems(MOD_ID);
	private static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES = DeferredRegister.create(Registries.BLOCK_ENTITY_TYPE, MOD_ID);
	private static final DeferredRegister<net.minecraft.world.item.crafting.RecipeSerializer<?>> RECIPE_SERIALIZERS = DeferredRegister.create(Registries.RECIPE_SERIALIZER, MOD_ID);
	private static final DeferredRegister<CreativeModeTab> CREATIVE_TABS = DeferredRegister.create(Registries.CREATIVE_MODE_TAB, MOD_ID);
	private static final DeferredRegister<AttachmentType<?>> ATTACHMENTS = DeferredRegister.create(NeoForgeRegistries.Keys.ATTACHMENT_TYPES, MOD_ID);

	/** The Garden Gnome (kept as "gnome" so gnomes placed with earlier versions stay put). */
	public static final ResourceKey<Block> GNOME_KEY = blockKey("gnome");
	public static final DeferredBlock<GnomeBlock> GNOME_BLOCK = BLOCKS.registerBlock("gnome",
			props -> new GnomeBlock(props, false), GardenGnome::gnomeProperties);
	public static final DeferredItem<BlockItem> GNOME_ITEM = ITEMS.registerItem("gnome",
			props -> new BlockItem(GNOME_BLOCK.get(), props), () -> new Item.Properties()
					.rarity(Rarity.RARE)
					.stacksTo(16));

	/** The Cheat Gnome: a Garden Gnome upgraded with a Nether Star. */
	public static final ResourceKey<Block> CHEAT_GNOME_KEY = blockKey("cheat_gnome");
	public static final DeferredBlock<GnomeBlock> CHEAT_GNOME_BLOCK = BLOCKS.registerBlock("cheat_gnome",
			props -> new GnomeBlock(props, true), GardenGnome::gnomeProperties);
	public static final DeferredItem<BlockItem> CHEAT_GNOME_ITEM = ITEMS.registerItem("cheat_gnome",
			props -> new BlockItem(CHEAT_GNOME_BLOCK.get(), props), () -> new Item.Properties()
					.rarity(Rarity.EPIC)
					.component(DataComponents.ENCHANTMENT_GLINT_OVERRIDE, true)
					.stacksTo(16));

	public static final ResourceKey<Block> DECOY_GNOME_KEY = blockKey("decoy_gnome");
	public static final DeferredBlock<DecoyGnomeBlock> DECOY_GNOME_BLOCK = BLOCKS.registerBlock("decoy_gnome",
			DecoyGnomeBlock::new, () -> BlockBehaviour.Properties.of()
					.instabreak()
					.sound(BlockSoundSets.STONE)
					.noOcclusion()
					.pushReaction(PushReaction.POPPED));

	public static final DeferredHolder<BlockEntityType<?>, BlockEntityType<GnomeBlockEntity>> GNOME_BLOCK_ENTITY = BLOCK_ENTITIES.register("gnome",
			() -> new BlockEntityType<>(GnomeBlockEntity::new, Set.of(GNOME_BLOCK.get(), CHEAT_GNOME_BLOCK.get())));

	/** Remembers whether a player already got their free first-join gnome. */
	public static final DeferredHolder<AttachmentType<?>, AttachmentType<Boolean>> RECEIVED_GNOME = ATTACHMENTS.register("received_gnome",
			() -> AttachmentType.builder(() -> false).serialize(Codec.BOOL.fieldOf("value")).copyOnDeath().build());

	/** Game time of the player's last daily gift. Kept per player so picking up and re-placing a gnome doesn't reset it. */
	public static final DeferredHolder<AttachmentType<?>, AttachmentType<Long>> LAST_GIFT = ATTACHMENTS.register("last_gift",
			() -> AttachmentType.builder(() -> 0L).serialize(Codec.LONG.fieldOf("value")).copyOnDeath().build());

	/** Whether the player turned on flight from the cheat menu (used to keep fall damage working). */
	public static final DeferredHolder<AttachmentType<?>, AttachmentType<Boolean>> GNOME_FLIGHT = ATTACHMENTS.register("gnome_flight",
			() -> AttachmentType.builder(() -> false).serialize(Codec.BOOL.fieldOf("value")).copyOnDeath().build());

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

	public GardenGnome(IEventBus modBus) {
		GnomeConfig.load();

		// Blocks, items, block entity
		BLOCKS.register(modBus);
		ITEMS.register(modBus);
		BLOCK_ENTITIES.register(modBus);
		ATTACHMENTS.register(modBus);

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
		modBus.addListener(GardenGnome::registerPayloads);

		// First-join gnome
		NeoForge.EVENT_BUS.addListener((PlayerEvent.PlayerLoggedInEvent event) -> {
			ServerPlayer player = (ServerPlayer) event.getEntity();

			// Undo a shrink ray that was still running when the player left.
			Mischief.unshrink(player.level().getServer(), player);

			if (GnomeConfig.get().giveGnomeOnFirstJoin && !player.getData(RECEIVED_GNOME)) {
				player.setData(RECEIVED_GNOME, true);
				GnomeInteractions.give(player, GnomeLook.DEFAULT.toStack());
				player.sendSystemMessage(Component.translatable("gnome.gardengnome.first_join"));
			}
		});

		NeoForge.EVENT_BUS.addListener((ServerTickEvent.Post event) -> {
			Mischief.tickRainClouds(event.getServer());
			FlightFallDamage.tick(event.getServer());
			Scheduler.tick(event.getServer());
		});
		NeoForge.EVENT_BUS.addListener((ServerStoppedEvent event) -> {
			Scheduler.clear();
			Mischief.clearRainClouds();
			FlightFallDamage.clear();
		});

		LOGGER.info("The gnomes are ready. Psst... try right-clicking one.");
	}

	private static void registerPayloads(RegisterPayloadHandlersEvent event) {
		PayloadRegistrar registrar = event.registrar("1");

		// The client registers its handler in GardenGnomeClient.
		registrar.playToClient(OpenGnomeMenuPayload.TYPE, OpenGnomeMenuPayload.CODEC);

		registrar.playToServer(GnomeCheatPayload.TYPE, GnomeCheatPayload.CODEC, (payload, context) -> {
			ServerPlayer player = (ServerPlayer) context.player();
			ServerLevel level = (ServerLevel) player.level();
			BlockPos pos = payload.pos();

			// Cheats only come from a real Cheat Gnome the player is standing near and may use.
			if (!isNearGnome(player, level, pos, true)
					|| !(level.getBlockEntity(pos) instanceof GnomeBlockEntity gnome)
					|| !Access.canUseCheatMenu(player, gnome)) {
				return;
			}

			Cheats.run(payload.cheat(), player, level, pos);
		});

		registrar.playToServer(GnomeSettingPayload.TYPE, GnomeSettingPayload.CODEC, (payload, context) -> {
			ServerPlayer player = (ServerPlayer) context.player();

			// Settings are for operators (or anyone in their own single-player world).
			if (!Access.canEditSettings(player)) {
				return;
			}

			if (GnomeConfig.get().set(payload.key(), payload.value())) {
				GnomeConfig.save();
			}
		});
	}

	private static boolean isNearGnome(ServerPlayer player, ServerLevel level, BlockPos pos, boolean mustBeCheatGnome) {
		return level.getBlockState(pos).getBlock() instanceof GnomeBlock gnome
				&& (!mustBeCheatGnome || gnome.isCheat())
				&& player.distanceToSqr(pos.getX() + 0.5, pos.getY() + 0.5, pos.getZ() + 0.5) < 10 * 10;
	}
}
