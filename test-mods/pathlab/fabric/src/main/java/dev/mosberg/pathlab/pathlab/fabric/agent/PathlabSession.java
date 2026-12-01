package dev.mosberg.pathlab.pathlab.fabric.agent;

import baritone.api.BaritoneAPI;
import baritone.api.IBaritone;
import baritone.api.pathing.goals.GoalBlock;
import dev.mosberg.pathlab.pathlab.fabric.PathlabCommands;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.core.BlockPos;

import java.util.List;
import java.util.concurrent.CompletionException;

public final class PathlabSession {
    private static final int BLOCKS_PER_GRID_STEP = 4;
    private static final int WAYPOINT_TIMEOUT_TICKS = 600;

    private boolean planning;
    private int planningGeneration;
    private boolean active;
    private boolean waitingForWaypoint;
    private boolean observedPathing;
    private int waypointTicks;
    private int waypointIndex;
    private GoalDirection goal;
    private BlockPos origin;
    private BlockPos currentTarget;
    private List<PathlabPolicy.Cell> waypoints = List.of();
    private IBaritone baritone;

    public void requestRoute(Minecraft client, String request) {
        if (!isSingleplayer(client)) {
            PathlabCommands.tell(client, "Route requests are available only in a local singleplayer world.");
            return;
        }
        if (!FabricLoader.getInstance().isModLoaded("baritone-fork")) {
            PathlabCommands.tell(client, "Install the Baritone 26.3 Fabric fork and restart the game.");
            return;
        }
        if (planning || active) {
            PathlabCommands.tell(client, "A route is already being planned or executed. Use /pathlab stop first.");
            return;
        }
        String trimmed = request.trim();
        if (trimmed.isEmpty() || trimmed.length() > 256) {
            PathlabCommands.tell(client, "Request must contain 1-256 characters.");
            return;
        }

        planning = true;
        int generation = ++planningGeneration;
        PathlabCommands.tell(client, "Asking the local LM Studio model to choose a bounded goal...");
        LocalGoalPlanner.plan(trimmed).whenComplete((selectedGoal, error) ->
            client.execute(() -> finishPlanning(client, selectedGoal, error, generation)));
    }

    public void tick(Minecraft client) {
        if (!active) {
            return;
        }
        var player = client.player;
        if (!isSingleplayer(client) || player == null) {
            stop(client, "World closed; route cancelled.");
            return;
        }
        if (waypointIndex >= waypoints.size()) {
            finishRoute(client);
            return;
        }
        if (!waitingForWaypoint) {
            startWaypoint(client);
            return;
        }

        waypointTicks++;
        if (baritone.getPathingBehavior().isPathing()) {
            observedPathing = true;
            return;
        }
        if (isAtTarget(player.blockPosition())) {
            waypointIndex++;
            waitingForWaypoint = false;
            return;
        }
        if (observedPathing) {
            stop(client, "Baritone stopped before reaching the waypoint.");
            return;
        }
        if (waypointTicks >= WAYPOINT_TIMEOUT_TICKS) {
            stop(client, "Baritone did not reach the waypoint before the timeout.");
        }
    }

    public void stop(Minecraft client, String reason) {
        planningGeneration++;
        if (baritone != null) {
            baritone.getPathingBehavior().cancelEverything();
        }
        planning = false;
        active = false;
        waitingForWaypoint = false;
        observedPathing = false;
        baritone = null;
        waypoints = List.of();
        PathlabCommands.tell(client, reason);
    }

    public void reportStatus(Minecraft client) {
        if (planning) {
            PathlabCommands.tell(client, "Waiting for the local model.");
        } else if (active) {
            PathlabCommands.tell(client, "Goal " + goal.id() + ", waypoint " + (waypointIndex + 1)
                + "/" + waypoints.size() + (currentTarget == null ? "" : " at " + currentTarget.toShortString()));
        } else {
            PathlabCommands.tell(client, "Idle.");
        }
    }

    private void finishPlanning(Minecraft client, GoalDirection selectedGoal, Throwable error, int generation) {
        if (generation != planningGeneration) {
            return;
        }
        planning = false;
        if (error != null) {
            Throwable cause = error instanceof CompletionException && error.getCause() != null
                ? error.getCause() : error;
            String detail = cause.getMessage() == null ? cause.getClass().getSimpleName() : cause.getMessage();
            PathlabCommands.tell(client, "Planning failed: " + detail);
            return;
        }
        var player = client.player;
        if (!isSingleplayer(client) || player == null) {
            PathlabCommands.tell(client, "The singleplayer world closed before planning finished.");
            return;
        }

        try {
            waypoints = PathlabPolicy.route(
                PathlabPolicy.CENTER,
                PathlabPolicy.CENTER,
                selectedGoal.gridX(),
                selectedGoal.gridZ());
        } catch (IllegalArgumentException | IllegalStateException exception) {
            PathlabCommands.tell(client, "RL policy failed: " + exception.getMessage());
            return;
        }

        goal = selectedGoal;
        origin = player.blockPosition();
        baritone = BaritoneAPI.getProvider().getPrimaryBaritone();
        waypointIndex = 0;
        active = true;
        PathlabCommands.tell(client, "LM Studio selected " + goal.id() + "; RL policy queued "
            + waypoints.size() + " waypoint(s). Baritone is starting.");
    }

    private void startWaypoint(Minecraft client) {
        PathlabPolicy.Cell cell = waypoints.get(waypointIndex);
        int dx = (cell.x() - PathlabPolicy.CENTER) * BLOCKS_PER_GRID_STEP;
        int dz = (cell.z() - PathlabPolicy.CENTER) * BLOCKS_PER_GRID_STEP;
        currentTarget = origin.offset(dx, 0, dz);
        observedPathing = false;
        waypointTicks = 0;
        waitingForWaypoint = true;
        baritone.getCustomGoalProcess().setGoalAndPath(new GoalBlock(currentTarget));
    }

    private boolean isAtTarget(BlockPos playerPosition) {
        return currentTarget != null && playerPosition.distManhattan(currentTarget) <= 1;
    }

    private void finishRoute(Minecraft client) {
        active = false;
        waitingForWaypoint = false;
        PathlabCommands.tell(client, "Reached the " + goal.id() + " goal.");
        baritone = null;
    }

    private static boolean isSingleplayer(Minecraft client) {
        return client.player != null && client.level != null && client.getSingleplayerServer() != null;
    }
}
