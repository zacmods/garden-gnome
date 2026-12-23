package com.gardengnome.block;

import java.util.UUID;

import org.jspecify.annotations.Nullable;

import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.storage.ValueInput;
import net.minecraft.world.level.storage.ValueOutput;

import net.minecraftforge.client.model.data.ModelData;
import net.minecraftforge.client.model.data.ModelProperty;

import com.gardengnome.GardenGnome;
import com.gardengnome.gameplay.Mischief;

/** Remembers how the gnome looks and when it last saw a friendly face. */
public class GnomeBlockEntity extends BlockEntity {
	/** Carries the look to the client's tint code, which runs on the chunk-meshing thread. */
	public static final ModelProperty<GnomeLook> LOOK = new ModelProperty<>();

	private GnomeLook look = GnomeLook.DEFAULT;
	/** Game time of the last interaction of any kind. */
	private long lastVisitTick = 0;
	/** Game time until which the gnome turns to stare at the nearest player. */
	private long stareUntilTick = 0;
	/** Game time of the last prank, so a lonely gnome doesn't prank non-stop. */
	private long lastPrankTick = 0;
	/** Who placed the gnome. Cheat Gnomes only open their cheat menu for the owner (and operators). */
	private @Nullable UUID owner;
	private String ownerName = "";

	public GnomeBlockEntity(BlockPos pos, BlockState state) {
		super(GardenGnome.GNOME_BLOCK_ENTITY.get(), pos, state);
	}

	public GnomeLook getLook() {
		return look;
	}

	public void setLook(GnomeLook look) {
		this.look = look;
		this.sync();
	}

	public long getLastVisitTick() {
		return lastVisitTick;
	}

	public void markVisited(long tick) {
		this.lastVisitTick = tick;
		this.setChanged();
	}

	public void startStaring(long untilTick) {
		this.stareUntilTick = untilTick;
		this.setChanged();
	}

	public boolean isStaring(long now) {
		return now < stareUntilTick;
	}

	public long getLastPrankTick() {
		return lastPrankTick;
	}

	public void setLastPrankTick(long tick) {
		this.lastPrankTick = tick;
		this.setChanged();
	}

	public boolean hasOwner() {
		return owner != null;
	}

	public boolean isOwner(UUID player) {
		return player.equals(owner);
	}

	public String getOwnerName() {
		return ownerName;
	}

	public void setOwner(UUID player, String name) {
		this.owner = player;
		this.ownerName = name;
		this.setChanged();
	}

	/** Copies everything except position from another gnome (used when the gnome wanders off). */
	public void copyFrom(GnomeBlockEntity other) {
		this.look = other.look;
		this.lastVisitTick = other.lastVisitTick;
		this.stareUntilTick = other.stareUntilTick;
		this.lastPrankTick = other.lastPrankTick;
		this.owner = other.owner;
		this.ownerName = other.ownerName;
		this.sync();
	}

	private void sync() {
		this.setChanged();

		if (this.level != null) {
			BlockState state = this.getBlockState();
			this.level.sendBlockUpdated(this.worldPosition, state, state, Block.UPDATE_ALL);
		}
	}

	public static void serverTick(Level level, BlockPos pos, BlockState state, GnomeBlockEntity gnome) {
		if (level instanceof ServerLevel serverLevel) {
			Mischief.tickGnome(serverLevel, pos, state, gnome);
		}
	}

	// ---------------------------------------------------------------------
	// Saving and syncing
	// ---------------------------------------------------------------------

	@Override
	protected void saveAdditional(ValueOutput output) {
		super.saveAdditional(output);
		output.putInt("hat", look.hat());
		output.putInt("beard", look.beard());
		output.putInt("terracotta", look.terracotta());
		output.putLong("last_visit", lastVisitTick);
		output.putLong("stare_until", stareUntilTick);
		output.putLong("last_prank", lastPrankTick);
		output.putString("owner", owner == null ? "" : owner.toString());
		output.putString("owner_name", ownerName);
	}

	@Override
	protected void loadAdditional(ValueInput input) {
		super.loadAdditional(input);
		GnomeLook oldLook = this.look;
		this.look = new GnomeLook(
				input.getIntOr("hat", GnomeLook.DEFAULT.hat()),
				input.getIntOr("beard", GnomeLook.DEFAULT.beard()),
				input.getIntOr("terracotta", GnomeLook.DEFAULT.terracotta())
		);
		this.lastVisitTick = input.getLongOr("last_visit", 0L);
		this.stareUntilTick = input.getLongOr("stare_until", 0L);
		this.lastPrankTick = input.getLongOr("last_prank", 0L);
		this.ownerName = input.getStringOr("owner_name", "");

		try {
			String ownerText = input.getStringOr("owner", "");
			this.owner = ownerText.isEmpty() ? null : UUID.fromString(ownerText);
		} catch (IllegalArgumentException e) {
			this.owner = null;
		}

		// On the client, redraw the statue when its colors arrive.
		if (this.level != null && this.level.isClientSide() && !oldLook.equals(this.look)) {
			this.requestModelDataUpdate();
			BlockState state = this.getBlockState();
			this.level.sendBlockUpdated(this.worldPosition, state, state, Block.UPDATE_ALL);
		}
	}

	@Override
	public CompoundTag getUpdateTag(HolderLookup.Provider registries) {
		return this.saveCustomOnly(registries);
	}

	@Override
	public @Nullable Packet<ClientGamePacketListener> getUpdatePacket() {
		return ClientboundBlockEntityDataPacket.create(this);
	}

	/** Read by the client's tint code from the chunk-meshing thread. */
	@Override
	public ModelData getModelData() {
		return ModelData.builder().with(LOOK, look).build();
	}
}
