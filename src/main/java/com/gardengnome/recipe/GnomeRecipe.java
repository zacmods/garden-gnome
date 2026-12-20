package com.gardengnome.recipe;

import java.util.List;

import com.mojang.serialization.MapCodec;
import org.jspecify.annotations.Nullable;

import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.tags.TagKey;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.ItemStackTemplate;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.crafting.CraftingInput;
import net.minecraft.world.item.crafting.CustomRecipe;
import net.minecraft.world.item.crafting.Ingredient;
import net.minecraft.world.item.crafting.PlacementInfo;
import net.minecraft.world.item.crafting.RecipeSerializer;
import net.minecraft.world.item.crafting.display.RecipeDisplay;
import net.minecraft.world.item.crafting.display.ShapedCraftingRecipeDisplay;
import net.minecraft.world.item.crafting.display.SlotDisplay;
import net.minecraft.world.level.Level;

import com.gardengnome.GardenGnome;
import com.gardengnome.block.GnomeLook;

/**
 * The Garden Gnome recipe. The wool colors become the hat and beard, the terracotta becomes the coat and face.
 *
 * <pre>
 *   Diamond           Wool (hat)        Diamond
 *   Gold Ingot        Terracotta        Gold Ingot
 *   Totem of Undying  Wool (beard)      Echo Shard
 * </pre>
 *
 * <p>Combine the result with a Nether Star to get a Cheat Gnome (data/gardengnome/recipe/cheat_gnome_upgrade.json).
 *
 * <p>The colors of the wool and terracotta carry over to the gnome, which a plain shaped recipe can't do, so this is a
 * custom recipe. It still shows in the recipe book: it describes its layout and ingredients below.
 */
public class GnomeRecipe extends CustomRecipe {
	/** Any wool, and any plain, dyed or glazed terracotta (data/gardengnome/tags/item). */
	private static final TagKey<Item> GNOME_WOOL = TagKey.create(Registries.ITEM, GardenGnome.id("gnome_wool"));
	private static final TagKey<Item> GNOME_TERRACOTTA = TagKey.create(Registries.ITEM, GardenGnome.id("gnome_terracotta"));

	public static final GnomeRecipe INSTANCE = new GnomeRecipe();
	public static final MapCodec<GnomeRecipe> CODEC = MapCodec.unit(INSTANCE);
	public static final StreamCodec<RegistryFriendlyByteBuf, GnomeRecipe> STREAM_CODEC = StreamCodec.unit(INSTANCE);
	public static final RecipeSerializer<GnomeRecipe> SERIALIZER = new RecipeSerializer<>(CODEC, STREAM_CODEC);

	@Override
	public boolean matches(CraftingInput input, Level level) {
		return readLook(input) != null;
	}

	@Override
	public ItemStack assemble(CraftingInput input) {
		GnomeLook look = readLook(input);
		return look == null ? ItemStack.EMPTY : look.toStack();
	}

	private static @Nullable GnomeLook readLook(CraftingInput input) {
		if (input.width() != 3 || input.height() != 3) {
			return null;
		}

		List<ItemStack> items = input.items();

		if (items.size() != 9) {
			return null;
		}

		if (!items.get(0).is(Items.DIAMOND) || !items.get(2).is(Items.DIAMOND)
				|| !items.get(3).is(Items.GOLD_INGOT) || !items.get(5).is(Items.GOLD_INGOT)
				|| !items.get(6).is(Items.TOTEM_OF_UNDYING) || !items.get(8).is(Items.ECHO_SHARD)) {
			return null;
		}

		int hat = GnomeLook.woolColor(items.get(1));
		int terracotta = GnomeLook.terracottaValue(items.get(4));
		int beard = GnomeLook.woolColor(items.get(7));

		if (hat < 0 || beard < 0 || terracotta < 0) {
			return null;
		}

		return new GnomeLook(hat, beard, terracotta);
	}

	/** Shown in the recipe book (special recipes are hidden). */
	@Override
	public boolean isSpecial() {
		return false;
	}

	/** The nine slots in reading order, used to fill the grid when the recipe is clicked in the book. */
	private static List<Ingredient> ingredients() {
		Ingredient diamond = Ingredient.of(Items.DIAMOND);
		Ingredient wool = Ingredient.of(BuiltInRegistries.ITEM.getOrThrow(GNOME_WOOL));
		Ingredient gold = Ingredient.of(Items.GOLD_INGOT);
		Ingredient terracotta = Ingredient.of(BuiltInRegistries.ITEM.getOrThrow(GNOME_TERRACOTTA));
		return List.of(
				diamond, wool, diamond,
				gold, terracotta, gold,
				Ingredient.of(Items.TOTEM_OF_UNDYING), wool, Ingredient.of(Items.ECHO_SHARD)
		);
	}

	@Override
	public PlacementInfo placementInfo() {
		return PlacementInfo.create(ingredients());
	}

	@Override
	public List<RecipeDisplay> display() {
		return List.of(new ShapedCraftingRecipeDisplay(
				3, 3,
				ingredients().stream().map(Ingredient::display).toList(),
				new SlotDisplay.ItemStackSlotDisplay(new ItemStackTemplate(GardenGnome.GNOME_ITEM.get())),
				new SlotDisplay.ItemStackSlotDisplay(new ItemStackTemplate(Items.CRAFTING_TABLE))
		));
	}

	@Override
	public RecipeSerializer<? extends CustomRecipe> getSerializer() {
		return SERIALIZER;
	}
}
