package com.example.examplemod.fabric.network;

import com.example.examplemod.Constants;
import com.example.examplemod.network.CrystalLampRequest;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;
import org.jspecify.annotations.NonNull;

import java.util.Objects;

public final class ExampleModNetworking {
    public record CrystalLampPayload(CrystalLampRequest request) implements CustomPacketPayload {
        public static final @NonNull Type<CrystalLampPayload> TYPE =
            Objects.requireNonNull(CustomPacketPayload.createType(
                Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_lamp_request").toString()));
        public static final @NonNull StreamCodec<RegistryFriendlyByteBuf, CrystalLampPayload> CODEC =
            Objects.requireNonNull(StreamCodec.composite(
                ByteBufCodecs.stringUtf8(64),
                payload -> payload.request().message(),
                message -> new CrystalLampPayload(new CrystalLampRequest(message))));

        @Override
        public @NonNull Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.serverboundPlay().register(CrystalLampPayload.TYPE, CrystalLampPayload.CODEC);
        ServerPlayNetworking.registerGlobalReceiver(CrystalLampPayload.TYPE, (payload, context) ->
            context.server().execute(() -> {
                if (!payload.request().isPing()) return;
            }));
    }

    private ExampleModNetworking() {}
}
