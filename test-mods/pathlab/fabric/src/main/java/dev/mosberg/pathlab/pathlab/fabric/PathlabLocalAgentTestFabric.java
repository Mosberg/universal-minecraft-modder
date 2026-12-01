package dev.mosberg.pathlab.pathlab.fabric;

import dev.mosberg.pathlab.pathlab.CommonClass;
import dev.mosberg.pathlab.pathlab.fabric.agent.PathlabSession;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;

public final class PathlabLocalAgentTestFabric implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        CommonClass.init();
        PathlabSession session = new PathlabSession();
        PathlabCommands.register(session);
        ClientTickEvents.END_CLIENT_TICK.register(session::tick);
    }
}
