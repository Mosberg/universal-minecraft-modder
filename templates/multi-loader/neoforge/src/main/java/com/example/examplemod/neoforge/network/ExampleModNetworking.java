package com.example.examplemod.neoforge.network;

import com.example.examplemod.Constants;
import com.example.examplemod.network.CrystalLampRequest;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

public final class ExampleModNetworking {
    public record CrystalLampPayload(CrystalLampRequest request) implements CustomPacketPayload {
        public static final Type<CrystalLampPayload> TYPE =
            CustomPacketPayload.createType(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_lamp_request").toString());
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

    public static void register(RegisterPayloadHandlersEvent event) {
        event.registrar(Constants.MOD_ID)
            .playToServer(CrystalLampPayload.TYPE, CrystalLampPayload.CODEC, (payload, context) ->
                context.enqueueWork(() -> {
                    if (!payload.request().isPing()) {
                        context.disconnect(Component.literal("Invalid crystal lamp request"));
                    }
                }));
    }

    private ExampleModNetworking() {}
}
