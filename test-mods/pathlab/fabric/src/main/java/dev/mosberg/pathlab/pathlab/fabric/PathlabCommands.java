package dev.mosberg.pathlab.pathlab.fabric;

import dev.mosberg.pathlab.pathlab.fabric.agent.PathlabSession;
import net.fabricmc.fabric.api.client.command.v2.ClientCommandRegistrationCallback;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;

import java.util.Objects;

import static com.mojang.brigadier.arguments.StringArgumentType.getString;
import static com.mojang.brigadier.arguments.StringArgumentType.greedyString;
import static net.fabricmc.fabric.api.client.command.v2.ClientCommands.argument;
import static net.fabricmc.fabric.api.client.command.v2.ClientCommands.literal;

public final class PathlabCommands {
    private PathlabCommands() {}

    public static void register(PathlabSession session) {
        ClientCommandRegistrationCallback.EVENT.register((dispatcher, registryAccess) ->
            dispatcher.register(literal("pathlab")
                .then(literal("route")
                    .then(argument("request", Objects.requireNonNull(greedyString()))
                        .executes(context -> {
                            session.requestRoute(Minecraft.getInstance(), getString(context, "request"));
                            return 1;
                        })))
                .then(literal("stop").executes(context -> {
                    session.stop(Minecraft.getInstance(), "Stopped by user.");
                    return 1;
                }))
                .then(literal("status").executes(context -> {
                    session.reportStatus(Minecraft.getInstance());
                    return 1;
                }))));
    }

    public static void tell(Minecraft client, String message) {
        if (client.player != null) {
            client.player.sendSystemMessage(Component.literal("[Pathlab] " + message));
        }
    }
}
