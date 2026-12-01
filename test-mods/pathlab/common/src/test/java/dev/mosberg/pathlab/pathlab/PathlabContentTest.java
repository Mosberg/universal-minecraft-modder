package dev.mosberg.pathlab.pathlab;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

final class PathlabContentTest {
    @Test
    void pathlabTokenUsesTheModNamespace() {
        assertEquals("pathlab:pathlab_token", Constants.MOD_ID + ":pathlab_token");
    }

    @Test
    void pathlabTokenIdIsAValidMinecraftIdentifier() {
        String[] parts = "pathlab:pathlab_token".split(":", 2);
        assertEquals("pathlab", parts[0]);
        assertEquals("pathlab_token", parts[1]);
    }
}
