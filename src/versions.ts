import * as vscode from "vscode";
import { fetchMinecraftVersions, resolveVersions } from "../scripts/lib/versions.mjs";
import { settings } from "./config";

export type ResolvedVersions = Awaited<ReturnType<typeof resolveVersions>>;
export type MinecraftVersion = Awaited<ReturnType<typeof fetchMinecraftVersions>>[number];

interface Cached<T> {
  time: number;
  data: T;
}

/** Live version lookups with a globalState cache (survives restarts, shared across windows). */
export class VersionService {
  private readonly inflight = new Map<string, Promise<unknown>>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  private async cached<T>(key: string, force: boolean, load: () => Promise<T>): Promise<T> {
    const ttl = settings().cacheHours * 3_600_000;
    const hit = this.context.globalState.get<Cached<T>>(key);
    if (!force && hit && Date.now() - hit.time < ttl) return hit.data;
    if (!this.inflight.has(key)) {
      const promise = load()
        .then(async data => {
          await this.context.globalState.update(key, { time: Date.now(), data });
          return data;
        })
        .catch(error => {
          if (hit) return hit.data; // offline: fall back to stale data
          throw error;
        })
        .finally(() => this.inflight.delete(key));
      this.inflight.set(key, promise);
    }
    return this.inflight.get(key) as Promise<T>;
  }

  resolve(minecraftVersion: string, force = false): Promise<ResolvedVersions> {
    return this.cached(`umm.versions.${minecraftVersion}`, force, () => resolveVersions(minecraftVersion));
  }

  minecraft(includeSnapshots = false, force = false): Promise<MinecraftVersion[]> {
    return this.cached(`umm.minecraft.${includeSnapshots ? "all" : "stable"}`, force, () =>
      fetchMinecraftVersions({ includeSnapshots })
    );
  }
}
