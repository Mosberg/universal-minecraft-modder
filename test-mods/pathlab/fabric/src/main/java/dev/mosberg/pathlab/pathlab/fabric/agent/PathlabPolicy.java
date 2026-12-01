package dev.mosberg.pathlab.pathlab.fabric.agent;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public final class PathlabPolicy {
    public static final int GRID_SIZE = 5;
    public static final int CENTER = GRID_SIZE / 2;
    private static final JsonObject POLICY = loadPolicy();

    private PathlabPolicy() {}

    public static List<Cell> route(int startX, int startZ, int goalX, int goalZ) {
        if (!insideGrid(startX, startZ) || !insideGrid(goalX, goalZ)) {
            throw new IllegalArgumentException("RL route endpoints must be inside the 5x5 policy grid");
        }

        List<Cell> route = new ArrayList<>();
        int x = startX;
        int z = startZ;
        for (int step = 0; step < GRID_SIZE * GRID_SIZE; step++) {
            if (x == goalX && z == goalZ) {
                return List.copyOf(route);
            }

            String key = x + "," + z + "," + goalX + "," + goalZ;
            if (!POLICY.has(key)) {
                throw new IllegalStateException("RL policy is missing state " + key);
            }
            switch (POLICY.get(key).getAsString()) {
                case "N" -> z--;
                case "E" -> x++;
                case "S" -> z++;
                case "W" -> x--;
                default -> throw new IllegalStateException("RL policy contains an invalid action for " + key);
            }
            if (!insideGrid(x, z)) {
                throw new IllegalStateException("RL policy left the grid from state " + key);
            }
            route.add(new Cell(x, z));
        }
        throw new IllegalStateException("RL policy did not reach its goal within the step limit");
    }

    private static boolean insideGrid(int x, int z) {
        return x >= 0 && x < GRID_SIZE && z >= 0 && z < GRID_SIZE;
    }

    private static JsonObject loadPolicy() {
        try (InputStream input = PathlabPolicy.class.getResourceAsStream("/data/pathlab/policy.json")) {
            if (input == null) {
                throw new IllegalStateException("Missing trained RL policy resource: data/pathlab/policy.json");
            }
            JsonObject root = JsonParser.parseReader(new InputStreamReader(input, StandardCharsets.UTF_8))
                .getAsJsonObject();
            if (root.get("size").getAsInt() != GRID_SIZE) {
                throw new IllegalStateException("RL policy grid size does not match the mod");
            }
            return root.getAsJsonObject("policy");
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read the trained RL policy", exception);
        }
    }

    public record Cell(int x, int z) {}
}
