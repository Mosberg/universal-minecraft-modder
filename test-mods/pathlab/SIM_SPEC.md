# Pathlab simulation specification

## Scope

The RL environment is a deliberately small, fully observable 5x5 open grid. It is an agent-control
benchmark, not a simulator of Minecraft physics or terrain. Each grid step maps to four blocks in
the current Minecraft dimension; Baritone remains responsible for collision-aware movement.

## State and actions

- State: `(x, z, goal_x, goal_z)`, with each coordinate in `[0, 4]`.
- Start cell: `(2, 2)`.
- Allowed goals: north `(2, 0)`, east `(4, 2)`, south `(2, 4)`, west `(0, 2)`.
- Actions: N `(0, -1)`, E `(1, 0)`, S `(0, 1)`, W `(-1, 0)`.
- Actions leaving the grid are invalid and omitted from the agent's action set.

## Transition and reward

One action moves exactly one cell. Reaching the selected goal yields reward `+20`; every other move
yields `-1`. Episodes end at the goal or after 50 actions. There are no random transitions, hidden
modifiers, block placements, or Minecraft game-code assumptions.

## Training

`tools/train_policy.py` uses tabular Q-learning with learning rate `0.25`, discount `0.9`, an
epsilon-greedy policy decaying from `0.27` to `0.03`, and fixed seed `20261201`. Each start/goal pair
is visited in 160 episodes. The exported JSON maps every grid state and allowed goal to one cardinal
action. `tests/test_policy.py` checks deterministic regeneration and runs every start/goal pair to
completion, detecting loops, invalid moves, and missing policy entries.

## Sim-to-game boundary

The game mod does not pretend the open-grid policy predicts terrain. It translates each RL cell into
a bounded waypoint and asks Baritone to path to it. Actual terrain can lengthen or prevent a route;
Pathlab reports a timeout or early Baritone stop instead of claiming success.
