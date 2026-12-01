package dev.mosberg.pathlab.pathlab.fabric.agent;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;

public final class LocalGoalPlanner {
    private static final URI ENDPOINT = URI.create("http://127.0.0.1:1234/v1/chat/completions");
    private static final HttpClient HTTP = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .build();

    private LocalGoalPlanner() {}

    public static CompletableFuture<GoalDirection> plan(String request) {
        return CompletableFuture.supplyAsync(() -> planSynchronously(request));
    }

    private static GoalDirection planSynchronously(String request) {
        JsonObject payload = new JsonObject();
        payload.addProperty("model", configuredModel());
        payload.addProperty("temperature", 0.7);
        payload.addProperty("reasoning_effort", "none");
        payload.addProperty("max_tokens", 128);
        payload.add("response_format", jsonSchema());

        JsonArray messages = new JsonArray();
        messages.add(message("system",
            "Map the user's request to exactly one cardinal goal. Return a JSON object with one string field named goal. " +
                "Allowed values: north, east, south, west. North decreases Z; east increases X; south increases Z; " +
                "west decreases X. If the request is unclear, return unclear. Do not return coordinates or commands."));
        messages.add(message("user", request));
        payload.add("messages", messages);

        HttpRequest httpRequest = HttpRequest.newBuilder(ENDPOINT)
            .timeout(Duration.ofSeconds(60))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(payload.toString(), StandardCharsets.UTF_8))
            .build();

        try {
            HttpResponse<String> response = HTTP.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("LM Studio returned HTTP " + response.statusCode());
            }
            JsonObject responseJson = JsonParser.parseString(response.body()).getAsJsonObject();
            JsonArray choices = responseJson.getAsJsonArray("choices");
            if (choices == null || choices.isEmpty()) {
                throw new IllegalStateException("LM Studio returned no completion choices");
            }
            String content = choices.get(0).getAsJsonObject()
                .getAsJsonObject("message").get("content").getAsString();
            JsonObject answer = JsonParser.parseString(content).getAsJsonObject();
            if (!answer.has("goal") || !answer.get("goal").isJsonPrimitive()
                || !answer.get("goal").getAsJsonPrimitive().isString()) {
                throw new IllegalStateException("LM Studio response must contain a string goal");
            }
            return GoalDirection.fromId(answer.get("goal").getAsString());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("LM Studio request was interrupted", exception);
        } catch (IOException exception) {
            throw new IllegalStateException(
                "Cannot reach LM Studio at 127.0.0.1:1234; start its local server and retry", exception);
        }
    }

    private static String configuredModel() {
        String model = System.getenv("PATHLAB_MODEL");
        return model == null || model.isBlank() ? "qwen/qwen3.5-9b" : model;
    }

    private static JsonObject message(String role, String content) {
        JsonObject message = new JsonObject();
        message.addProperty("role", role);
        message.addProperty("content", content);
        return message;
    }

    private static JsonObject jsonSchema() {
        JsonArray allowedGoals = new JsonArray();
        allowedGoals.add("north");
        allowedGoals.add("east");
        allowedGoals.add("south");
        allowedGoals.add("west");
        allowedGoals.add("unclear");

        JsonObject goal = new JsonObject();
        goal.addProperty("type", "string");
        goal.add("enum", allowedGoals);

        JsonObject properties = new JsonObject();
        properties.add("goal", goal);

        JsonArray required = new JsonArray();
        required.add("goal");

        JsonObject schema = new JsonObject();
        schema.addProperty("type", "object");
        schema.add("properties", properties);
        schema.add("required", required);
        schema.addProperty("additionalProperties", false);

        JsonObject definition = new JsonObject();
        definition.addProperty("name", "pathlab_goal");
        definition.addProperty("strict", true);
        definition.add("schema", schema);

        JsonObject format = new JsonObject();
        format.addProperty("type", "json_schema");
        format.add("json_schema", definition);
        return format;
    }
}
