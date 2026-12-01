package dev.mosberg.pathlab.pathlab.fabric.agent;

public enum GoalDirection {
    NORTH("north", 2, 0),
    EAST("east", 4, 2),
    SOUTH("south", 2, 4),
    WEST("west", 0, 2);

    private final String id;
    private final int gridX;
    private final int gridZ;

    GoalDirection(String id, int gridX, int gridZ) {
        this.id = id;
        this.gridX = gridX;
        this.gridZ = gridZ;
    }

    public String id() {
        return id;
    }

    public int gridX() {
        return gridX;
    }

    public int gridZ() {
        return gridZ;
    }

    public static GoalDirection fromId(String id) {
        for (GoalDirection direction : values()) {
            if (direction.id.equals(id)) {
                return direction;
            }
        }
        if ("unclear".equals(id)) {
            throw new IllegalArgumentException(
                "Could not determine a direction; mention north, south, east, or west and retry.");
        }
        throw new IllegalArgumentException("The local model returned an unsupported goal: " + id);
    }
}
