package dev.mosberg.pathlab.pathlab.fabric.agent;

import baritone.api.BaritoneAPI;
import baritone.api.IBaritone;
import baritone.api.pathing.goals.GoalBlock;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import dev.mosberg.pathlab.pathlab.fabric.PathlabCommands;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Screenshot;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.BindException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/** Development-only localhost bridge for Pathlab state, frame and bounded Baritone actions. */
public final class PathlabBridge {
    private static final int PORT = 8765;
    private static final int MAX_BODY = 64 * 1024;
    private static final int FRAME_WIDTH = 768;

    private final PathlabSession session;
    private HttpServer server;
    private String episodeId = UUID.randomUUID().toString();

    public PathlabBridge(PathlabSession session) {
        this.session = session;
    }

    public void start() {
        if (!FabricLoader.getInstance().isDevelopmentEnvironment()) {
            return;
        }
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", PORT), 0);
            server.createContext("/health", exchange -> get(exchange, this::health));
            server.createContext("/state", exchange -> get(exchange, this::state));
            server.createContext("/frame", exchange -> get(exchange, this::frame));
            server.createContext("/episode/reset", exchange -> post(exchange, this::reset));
            server.createContext("/episode/stop", exchange -> post(exchange, this::stopEpisode));
            server.createContext("/command", exchange -> post(exchange, this::command));
            server.start();
        } catch (BindException exception) {
            server = null;
        } catch (IOException exception) {
            throw new IllegalStateException("Could not start the Pathlab localhost bridge", exception);
        }
    }

    public void stop() {
        if (server != null) {
            server.stop(0);
            server = null;
        }
    }

    private void get(HttpExchange exchange, JsonObjectSupplier supplier) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            respond(exchange, 405, jsonError("GET required"));
            return;
        }
        respond(exchange, 200, supplier.get());
    }

    private void post(HttpExchange exchange, JsonObjectRequestHandler handler) throws IOException {
        if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
            respond(exchange, 405, jsonError("POST required"));
            return;
        }
        byte[] body;
        if (exchange.getRequestBody() != null) {
            body = exchange.getRequestBody().readNBytes(MAX_BODY + 1);
            if (body.length > MAX_BODY) {
                respond(exchange, 413, jsonError("request body too large"));
                return;
            }
        } else {
            body = new byte[0];
        }
        JsonObject payload = new JsonObject();
        if (body.length > 0) {
            try {
                payload = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject();
            } catch (RuntimeException exception) {
                respond(exchange, 400, jsonError("invalid JSON"));
                return;
            }
        }
        respond(exchange, 200, handler.handle(payload));
    }

    private JsonObject health() {
        JsonObject result = new JsonObject();
        result.addProperty("ok", true);
        result.addProperty("bind", "127.0.0.1");
        result.addProperty("port", PORT);
        result.addProperty("episode", episodeId);
        result.addProperty("development", FabricLoader.getInstance().isDevelopmentEnvironment());
        result.addProperty("baritone", FabricLoader.getInstance().isModLoaded("baritone-fork"));
        return result;
    }

    private JsonObject state() {
        Minecraft client = Minecraft.getInstance();
        if (client.player == null || client.level == null || client.getSingleplayerServer() == null) {
            return jsonError("a local integrated singleplayer world is not active");
        }
        JsonObject result = new JsonObject();
        result.addProperty("episode", episodeId);
        result.addProperty("timestamp", Instant.now().toString());
        result.addProperty("dimension", client.level.dimension().identifier().toString());

        JsonObject position = new JsonObject();
        position.addProperty("x", client.player.position().x);
        position.addProperty("y", client.player.position().y);
        position.addProperty("z", client.player.position().z);
        position.addProperty("blockX", client.player.blockPosition().getX());
        position.addProperty("blockY", client.player.blockPosition().getY());
        position.addProperty("blockZ", client.player.blockPosition().getZ());
        result.add("position", position);

        result.addProperty("health", client.player.getHealth());
        result.addProperty("hunger", client.player.getFoodData().getFoodLevel());
        result.addProperty("saturation", client.player.getFoodData().getSaturationLevel());

        ItemStack held = client.player.getMainHandItem();
        JsonObject heldJson = new JsonObject();
        heldJson.addProperty("empty", held.isEmpty());
        heldJson.addProperty("count", held.getCount());
        heldJson.addProperty("item", held.isEmpty() ? "" : held.getItem().toString());
        result.add("held", heldJson);

        Inventory inventory = client.player.getInventory();
        JsonObject inventoryJson = new JsonObject();
        JsonArray slots = new JsonArray();
        for (int slot = 0; slot < inventory.getContainerSize(); slot++) {
            ItemStack stack = inventory.getItem(slot);
            if (!stack.isEmpty()) {
                JsonObject entry = new JsonObject();
                entry.addProperty("slot", slot);
                entry.addProperty("item", stack.getItem().toString());
                entry.addProperty("count", stack.getCount());
                slots.add(entry);
            }
        }
        inventoryJson.add("items", slots);
        result.add("inventory", inventoryJson);

        IBaritone baritone = BaritoneAPI.getProvider().getPrimaryBaritone();
        JsonObject baritoneJson = new JsonObject();
        baritoneJson.addProperty("pathing", baritone.getPathingBehavior().isPathing());
        result.add("baritone", baritoneJson);
        return result;
    }

    private JsonObject frame() {
        Minecraft client = Minecraft.getInstance();
        CompletableFuture<JsonObject> capture = new CompletableFuture<>();
        try {
            client.execute(() -> {
                java.nio.file.Path temp = null;
                try {
                    temp = java.nio.file.Files.createTempFile("pathlab-frame-", ".png");
                    java.nio.file.Path finalTemp = temp;
                    Screenshot.takeScreenshot(
                        client.gameRenderer.mainRenderTarget(),
                        2,
                        (NativeImage image) -> {
                            try {
                                image.writeToFile(finalTemp);
                                byte[] bytes = java.nio.file.Files.readAllBytes(finalTemp);
                                JsonObject result = new JsonObject();
                                result.addProperty("episode", episodeId);
                                result.addProperty("width", image.getWidth());
                                result.addProperty("height", image.getHeight());
                                result.addProperty("mime", "image/png");
                                result.add("image_base64", new com.google.gson.JsonPrimitive(
                                    Base64.getEncoder().encodeToString(bytes)));
                                capture.complete(result);
                            } catch (Exception exception) {
                                capture.complete(jsonError("frame encoding failed: " + exception.getMessage()));
                            } finally {
                                image.close();
                                try {
                                    java.nio.file.Files.deleteIfExists(finalTemp);
                                } catch (IOException ignored) {}
                            }
                        });
                } catch (Exception exception) {
                    capture.complete(jsonError("frame capture failed: " + exception.getMessage()));
                }
            });
            return capture.get(10, TimeUnit.SECONDS);
        } catch (Exception exception) {
            return jsonError("frame capture failed: " + exception.getMessage());
        }
    }

    private JsonObject reset(JsonObject payload) {
        episodeId = payload.has("episode") && payload.get("episode").isJsonPrimitive()
            ? payload.get("episode").getAsString()
            : UUID.randomUUID().toString();
        return executeStop("Episode reset; existing route cancelled.");
    }

    private JsonObject stopEpisode(JsonObject payload) {
        return executeStop("Episode stopped.");
    }

    private JsonObject executeStop(String message) {
        Minecraft client = Minecraft.getInstance();
        client.execute(() -> {
            IBaritone baritone = BaritoneAPI.getProvider().getPrimaryBaritone();
            baritone.getPathingBehavior().cancelEverything();
            session.stop(client, message);
        });
        JsonObject result = new JsonObject();
        result.addProperty("episode", episodeId);
        result.addProperty("stopped", true);
        return result;
    }

    private JsonObject command(JsonObject payload) {
        if (!payload.has("action") || !payload.get("action").isJsonPrimitive()) {
            return jsonError("action is required");
        }
        String action = payload.get("action").getAsString().trim().toLowerCase();
        Minecraft client = Minecraft.getInstance();
        if ("stop".equals(action) || "wait".equals(action)) {
            return executeStop("stop".equals(action) ? "Stopped by bridge." : "Wait accepted.");
        }
        if (!"goto".equals(action)) {
            return jsonError("unsupported action");
        }
        if (!payload.has("x") || !payload.has("y") || !payload.has("z")) {
            return jsonError("goto requires integer x, y and z");
        }
        int x, y, z;
        try {
            x = payload.get("x").getAsInt();
            y = payload.get("y").getAsInt();
            z = payload.get("z").getAsInt();
        } catch (RuntimeException exception) {
            return jsonError("goto coordinates must be integers");
        }
        if (x < -1000000 || x > 1000000 || y < -64 || y > 320 || z < -1000000 || z > 1000000) {
            return jsonError("goto coordinates are outside the allowed bounds");
        }
        client.execute(() -> {
            if (client.player == null || client.getSingleplayerServer() == null) {
                PathlabCommands.tell(client, "Bridge goto requires a local integrated singleplayer world.");
                return;
            }
            IBaritone baritone = BaritoneAPI.getProvider().getPrimaryBaritone();
            baritone.getCustomGoalProcess().setGoalAndPath(new GoalBlock(new BlockPos(x, y, z)));
        });
        JsonObject result = new JsonObject();
        result.addProperty("accepted", true);
        result.addProperty("action", "goto");
        result.addProperty("x", x);
        result.addProperty("y", y);
        result.addProperty("z", z);
        return result;
    }

    private static JsonObject jsonError(String message) {
        JsonObject result = new JsonObject();
        result.addProperty("error", message);
        return result;
    }

    private static void respond(HttpExchange exchange, int status, JsonObject result) throws IOException {
        byte[] bytes = result.toString().getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    @FunctionalInterface
    private interface JsonObjectSupplier {
        JsonObject get();
    }

    @FunctionalInterface
    private interface JsonObjectRequestHandler {
        JsonObject handle(JsonObject payload);
    }
}
