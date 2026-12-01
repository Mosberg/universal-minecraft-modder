# Minecraft modding plan

- Game: Minecraft Java Edition 26.3. No default Minecraft or Prism profile was found on this machine;
  ownership and installed game path were not verified.
- Engine: Java Edition; Java 25 is installed.
- Anti-cheat / online: no multiplayer support. The client command requires a local integrated
  singleplayer server.
- Community route: Fabric Loader 0.20.1 with Fabric API 0.168.0+26.3, using the repository's
  multi-loader scaffold in its Fabric-only configuration.
- Baritone: the 26.3 Fabric fork release, mod ID `baritone-fork`, API jar SHA-256 pinned in
  `fabric/build.gradle`. The fork release labels itself work in progress and not extensively tested.
- Chosen route: client mod + Baritone API + local LM Studio HTTP endpoint + a checked-in tabular
  Q-learning waypoint policy.
- Lab plan: use a disposable singleplayer world with open terrain. Pathlab writes no blocks, items,
  saves or settings. No game launch was done because no local game profile was found.
- Unknowns: in-game compatibility and real movement on the user's actual Minecraft 26.3 profile.
