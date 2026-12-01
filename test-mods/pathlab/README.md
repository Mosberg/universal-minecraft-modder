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

## Local RL/VLM bridge

In the Fabric development environment, Pathlab serves a read-only state and screenshot plus
bounded action bridge on `127.0.0.1:8765`:

- `GET /health`
- `GET /state`
- `GET /frame`
- `POST /episode/reset`
- `POST /episode/stop`
- `POST /command`

`/frame` uses Minecraft 26.3's `Screenshot.takeScreenshot` and returns a downscaled PNG as
`image_base64`. `/state` returns the local position, health, hunger, held item and inventory
counts. `/command` accepts only `goto`, `stop` and `wait` with bounded integer coordinates.
The bridge is disabled outside Fabric development and is not a public or multiplayer control API.

## Test content

Pathlab registers a 16x16 `pathlab_token` item. It is crafted from four redstone dust and is
registered with a Minecraft 26.3 item registry ID.

Regenerate the item definition, item model, lang entry, and recipe with:

```powershell
.\gradlew.bat :fabric:runDatagen
```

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

## Local asset generation pipeline

Pathlab includes an offline-only asset workflow that uses LM Studio, ComfyUI, a VLM, an RL candidate
bandit, and Pillow:

1. An LM Studio LLM turns the user's idea into a strict JSON asset brief.
2. ComfyUI generates several seeds from an API-format workflow exported by the user.
3. A local VLM checks each candidate against the brief.
4. The tabular RL policy ranks and updates candidate quality from subject visibility, alpha coverage,
   and QA issues.
5. Pillow trims, anchors, and resizes the selected candidate to an engine-ready 32x32 or other PNG size.
6. The brief, prompt, seeds, QA, policy state, contact sheet, and selected PNG are recorded in
   `assets/gen/pathlab/`.

The pipeline never silently substitutes a paid service or bundled third-party assets. Install and license
the ComfyUI workflow/checkpoint you use; ComfyUI is not expected to have a checkpoint available by
default. Export that workflow in API format, place it in `workflows/`, and run:

```powershell
python tools\asset_pipeline.py "a blue alchemy potion, pixel-art icon, transparent background" `
  --workflow workflows\your_api_workflow.json `
  --prompt-node 6 `
  --seed-node 3 `
  --width-node 5 `
  --height-node 5 `
  --size 32x32 `
  --nearest
```

For text/brief generation only, use `--brief-only`; no ComfyUI workflow or image generation is attempted.
Use `--no-vlm` only for offline smoke tests; VLM QA is enabled by default.

Run the asset tests with:

```powershell
python -m unittest discover -s tools -p "test_asset_pipeline.py" -v
python -m unittest discover -s tests -v
```

## Licenses

Pathlab source is MIT. Baritone remains a separately installed LGPL-3.0 dependency; its source and
jar are not redistributed here.
