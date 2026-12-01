package dev.mosberg.goofy_gadgets.fabric.network;

import dev.mosberg.goofy_gadgets.Constants;
import dev.mosberg.goofy_gadgets.network.CrystalLampRequest;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;

public final class GoofyGadgetsNetworking {
    public record CrystalLampPayload(CrystalLampRequest request) implements CustomPacketPayload {
        public static final Type<CrystalLampPayload> TYPE =
            CustomPacketPayload.createType("crystal_lamp_request");
        public static final StreamCodec<RegistryFriendlyByteBuf, CrystalLampPayload> CODEC =
            StreamCodec.composite(
                ByteBufCodecs.stringUtf8(64),
                payload -> payload.request().message(),
                message -> new CrystalLampPayload(new CrystalLampRequest(message)));

        @Override
        public Type<? extends CustomPacketPayload> type() {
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

    private GoofyGadgetsNetworking() {}
}
