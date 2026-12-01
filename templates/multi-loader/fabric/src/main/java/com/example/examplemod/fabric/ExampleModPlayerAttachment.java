package com.example.examplemod.fabric;

import com.example.examplemod.Constants;
import com.mojang.serialization.Codec;
import net.fabricmc.fabric.api.attachment.v1.AttachmentRegistry;
import net.fabricmc.fabric.api.attachment.v1.AttachmentType;
import net.minecraft.resources.Identifier;
import net.minecraft.server.level.ServerPlayer;
import org.jspecify.annotations.NonNull;

import java.util.Objects;

/** Persistent per-player sample. Fabric exposes the new value immediately; dirty marking is automatic for attachment writes. */
public final class ExampleModPlayerAttachment {
    public static final @NonNull AttachmentType<Integer> CRYSTAL_SCORE =
        Objects.requireNonNull(AttachmentRegistry.create(
            Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_score"),
            builder -> builder
                .persistent(Objects.requireNonNull(Codec.INT))
                .initializer(() -> 0)
                .copyOnDeath()));

    public static int increment(ServerPlayer player) {
        int next = player.getAttachedOrElse(CRYSTAL_SCORE, 0) + 1;
        player.setAttached(CRYSTAL_SCORE, next);
        return next;
    }

    private ExampleModPlayerAttachment() {}
}
