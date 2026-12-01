# Pathlab: Local Agent Test

Pathlab is a Fabric 26.3 client mod for testing three local/offline components together:

1. **LM Studio** turns a short natural-language request into one of four bounded goals.
2. **Tabular Q-learning** selects intermediate waypoints from a trained policy.
3. **Baritone** navigates to those waypoints in a singleplayer world.

It does not place or break blocks, access external services, or issue arbitrary Baritone commands.
The route command is disabled outside singleplayer.

## Requirements

- Minecraft Java Edition 26.3 and Java 25.
- Fabric Loader and Fabric API matching 26.3.
- The [Baritone 26.3 Fabric fork](https://github.com/dysnasia/baritone-26.3/releases/tag/26.3), installed separately.
  This is an experimental, unofficial port; its release notes warn that it has not been extensively tested.
- LM Studio server running locally at `http://127.0.0.1:1234`, with a chat model available.
  The default model ID is `qwen/qwen3.5-9b`; set `PATHLAB_MODEL` to use another local model ID.
- Python 3.10+ only if you want to retrain the Q-learning policy.

## Build

From this directory on Windows:

```powershell
.\gradlew.bat build
```

The Fabric compile task downloads the Baritone API jar from its pinned GitHub release and verifies
its SHA-256. It is a `compileOnly` dependency and is not included in Pathlab's output jar. The mod
jar is written to `fabric\build\libs`.

## Run

1. Start the LM Studio local server. No request leaves `127.0.0.1`.
2. Use a disposable singleplayer world with Fabric and Baritone installed.
3. Run `/pathlab route <request>`, for example `/pathlab route take me north`.
4. The model may select only `north`, `south`, `east`, or `west`. If it cannot determine a direction,
   Pathlab reports an error instead of starting a route. The trained policy selects up to two
   four-block waypoints for Baritone.
5. Use `/pathlab status` to inspect progress or `/pathlab stop` to cancel.

The waypoint grid is relative to the player's position when the route begins: north decreases Z,
east increases X, south increases Z, and west decreases X. Choose open, walkable terrain. Baritone
still applies its own pathfinding around actual terrain.

## Retrain and verify the RL policy

```powershell
python tools\train_policy.py --output fabric\src\main\resources\data\pathlab\policy.json
python -m unittest discover -s tests -v
```

The trainer uses only the Python standard library. The tests check policy coverage, legal moves,
and successful routes for each goal from every grid cell.

## Safety and verification notes

- Pathlab only operates in a local integrated singleplayer server. It refuses to route in multiplayer.
- The model response is parsed as JSON and validated against the four allowed goal IDs.
- `stop` cancels Baritone's active path. Pathlab never sends free-form model text to Baritone.
- The build and policy tests can run without Minecraft installed. An in-game smoke test requires a
  Minecraft 26.3 profile and a disposable world; this machine did not have a Minecraft profile
  available when this project was created.

## Licenses

Pathlab source is MIT. Baritone remains a separately installed LGPL-3.0 dependency; its source and
jar are not redistributed here.
