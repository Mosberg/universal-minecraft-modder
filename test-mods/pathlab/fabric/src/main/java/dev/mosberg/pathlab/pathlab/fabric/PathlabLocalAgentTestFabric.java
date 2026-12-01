package dev.mosberg.pathlab.pathlab.fabric;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.loader.api.FabricLoader;
import dev.mosberg.pathlab.pathlab.fabric.agent.PathlabSession;
import dev.mosberg.pathlab.pathlab.fabric.agent.PathlabBridge;

public final class PathlabLocalAgentTestFabric implements ClientModInitializer {
    private static PathlabBridge bridge;

    @Override
    public void onInitializeClient() {
        if (!FabricLoader.getInstance().isModLoaded("baritone-fork")) {
            return;
        }
        PathlabSession session = new PathlabSession();
        PathlabCommands.register(session);
        ClientTickEvents.END_CLIENT_TICK.register(session::tick);
        bridge = new PathlabBridge(session);
        bridge.start();
        ClientLifecycleEvents.CLIENT_STOPPING.register(client -> {
            if (bridge != null) bridge.stop();
        });
    }
}
