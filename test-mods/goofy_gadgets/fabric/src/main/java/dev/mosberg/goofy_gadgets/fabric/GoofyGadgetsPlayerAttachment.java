package dev.mosberg.goofy_gadgets.fabric;

import dev.mosberg.goofy_gadgets.Constants;
import com.mojang.serialization.Codec;
import net.fabricmc.fabric.api.attachment.v1.AttachmentRegistry;
import net.fabricmc.fabric.api.attachment.v1.AttachmentType;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerPlayer;

/** Persistent per-player sample. Fabric exposes the new value immediately; dirty marking is automatic for attachment writes. */
public final class GoofyGadgetsPlayerAttachment {
    public static final AttachmentType<Integer> CRYSTAL_SCORE =
        AttachmentRegistry.<Integer>builder()
            .persistent(Codec.INT)
            .initializer(() -> 0)
            .copyOnDeath()
            .buildAndRegister(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_score"));

    public static int increment(ServerPlayer player) {
        int next = player.getAttachedOrElse(CRYSTAL_SCORE, 0) + 1;
        player.setAttached(CRYSTAL_SCORE, next);
        return next;
    }

    private GoofyGadgetsPlayerAttachment() {}
}
