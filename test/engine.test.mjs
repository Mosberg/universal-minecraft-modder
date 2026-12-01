// Offline tests for the shared engine (node --test test/).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { detectProject, findProjectRoots, parseIncludes } from "../scripts/lib/project.mjs";
import { addOptionalDependency, applyVersions, checkOptions, classPrefixFor, defaultTemplateDir, scaffold, slugify } from "../scripts/lib/scaffold.mjs";
import { compareVersions, expand, javaForMinecraft, parseProperties, removeProperties, setProperties } from "../scripts/lib/util.mjs";
import { validateProject } from "../scripts/lib/validate.mjs";
import { neoforgePrefix, planUpdates } from "../scripts/lib/versions.mjs";
import { publishCheck } from "../scripts/lib/release.mjs";
import { summarizeCrash } from "../scripts/lib/logs.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "umm-test-"));

test("util: properties round-trip keeps comments", () => {
  const text = "# c\na=1\nb = 2\n";
  assert.deepEqual(parseProperties(text).values, { a: "1", b: "2" });
  const updated = setProperties(text, { b: "3", c: "4" });
  assert.equal(updated, "# c\na=1\nb = 3\nc=4\n");
  assert.equal(removeProperties(updated, ["a"]).includes("a=1"), false);
});

test("util: versions and java mapping", () => {
  assert.ok(compareVersions("0.167.0+26.3", "0.166.2+26.3") > 0);
  assert.ok(compareVersions("26.3.0.9", "26.3.0.118") < 0);
  assert.equal(compareVersions("9.9.3", "9.9.3"), 0);
  assert.equal(javaForMinecraft("26.3"), 25);
  assert.equal(javaForMinecraft("1.21.1"), 21);
  assert.equal(javaForMinecraft("1.20.4"), 17);
  assert.equal(javaForMinecraft("1.20.6"), 21);
  assert.equal(javaForMinecraft("1.16.5"), 8);
  assert.equal(expand("${a}-${b}", { a: "x" }), "x-${b}");
  assert.equal(neoforgePrefix("26.3"), "26.3.0.");
  assert.equal(neoforgePrefix("1.21.1"), "21.1.");
});

test("scaffold: names", () => {
  assert.equal(slugify("Crystal Lamps!"), "crystal_lamps");
  assert.equal(slugify("3D Stuff"), "mod_3d_stuff");
  assert.equal(classPrefixFor("crystal lamps"), "CrystalLamps");
  assert.ok(checkOptions({ modId: "bad-id", destination: "x" }).length > 0);
  assert.deepEqual(checkOptions({ modId: "good_id", destination: "x", loaders: ["fabric"] }), []);
});

test("scaffold: optional Spotless setup is opt-in", () => {
  const dest = tmp();
  const off = scaffold({ modId: "plain", destination: dest });
  assert.doesNotMatch(fs.readFileSync(path.join(off.dir, "build.gradle"), "utf8"), /com\.diffplug\.spotless/);

  const spotlessDest = tmp();
  const on = scaffold({ modId: "formatted", destination: spotlessDest, includeSpotless: true });
  const build = fs.readFileSync(path.join(on.dir, "build.gradle"), "utf8");
  assert.match(build, /com\.diffplug\.spotless/);
  assert.match(build, /googleJavaFormat/);
  assert.match(build, /dependsOn tasks\.named\("spotlessCheck"\)/);
});

test("scaffold: publishing setup forces release workflow", () => {
  const dest = tmp();
  const result = scaffold({ modId: "published", destination: dest, includeCi: false, includePublishing: true });
  assert.ok(fs.existsSync(path.join(result.dir, ".github", "workflows", "release.yml")));
  const workflow = fs.readFileSync(path.join(result.dir, ".github", "workflows", "release.yml"), "utf8");
  assert.match(workflow, /MODRINTH_PROJECT_ID/);
  assert.match(workflow, /CURSEFORGE_PROJECT_ID/);
  assert.match(workflow, /Kira-NT\/mc-publish@v3\.3\.2/);
});

test("scaffold: dev conveniences stay opt-in", () => {
  const dest = tmp();
  const result = scaffold({ modId: "dev_setup", destination: dest, includeDevConveniences: true });
  const build = fs.readFileSync(path.join(result.dir, "neoforge", "build.gradle"), "utf8");
  assert.match(build, /devLogin = true/);
  assert.match(build, /eula=true/);
  assert.match(build, /online-mode=false/);
});

test("scaffold: version catalog is opt-in and detectable", () => {
  const dest = tmp();
  const result = scaffold({ modId: "catalog_test", destination: dest, includeVersionCatalog: true });
  const catalogFile = path.join(result.dir, "gradle", "libs.versions.toml");
  assert.ok(fs.existsSync(catalogFile));
  assert.match(fs.readFileSync(catalogFile, "utf8"), /^\[versions\]/m);
  const project = detectProject(result.dir);
  assert.equal(project.catalog.loom, "1.19.7");
  assert.ok(project.catalogFile);
});

test("scaffold: Stonecutter matrix is opt-in and detectable", () => {
  const dest = tmp();
  const result = scaffold({ modId: "multiversion", destination: dest, minecraftVersion: "26.3", includeStonecutter: true });
  assert.ok(fs.existsSync(path.join(result.dir, ".stonecutter", "settings.json")));
  assert.ok(fs.existsSync(path.join(result.dir, "stonecutter.gradle.kts")));
  const project = detectProject(result.dir);
  assert.equal(project.isStonecutter, true);
});

test("template validates cleanly and is detected as multi-loader", () => {
  const project = detectProject(defaultTemplateDir());
  assert.ok(project);
  assert.deepEqual(project.loaders.sort(), ["fabric", "neoforge"]);
  assert.equal(project.modules.find(m => m.loader === "fabric").gradlePath, ":fabric");
  // The NeoForge run is named "data" (configured with clientData()), so its task is runData.
  assert.equal(project.modules.find(m => m.loader === "neoforge").tasks.data, "runData");
  const { summary, issues } = validateProject(project.root);
  assert.equal(summary.errors, 0, JSON.stringify(issues, null, 2));
  assert.equal(summary.warnings, 0, JSON.stringify(issues, null, 2));
});

test("template includes crystal lamp content and datagen entrypoints", () => {
  const template = defaultTemplateDir();
  assert.ok(fs.existsSync(path.join(template, "common", "src", "main", "java", "com", "example", "examplemod", "content", "ModContent.java")));
  assert.ok(fs.existsSync(path.join(template, "fabric", "src", "main", "java", "com", "example", "examplemod", "fabric", "datagen", "ExampleModDataGenerator.java")));
  assert.ok(fs.readFileSync(path.join(template, "fabric", "src", "main", "resources", "fabric.mod.json"), "utf8").includes("fabric-datagen"));
  assert.ok(fs.existsSync(path.join(template, "fabric", "src", "main", "generated", "assets", "examplemod", "lang", "en_us.json")));
  assert.ok(fs.existsSync(path.join(template, "common", "src", "main", "resources", "data", "examplemod", "test_instance", "crystal_lamp_light.json")));
  assert.ok(fs.existsSync(path.join(template, "fabric", "src", "main", "java", "com", "example", "examplemod", "fabric", "network", "ExampleModNetworking.java")));
  assert.ok(fs.existsSync(path.join(template, "neoforge", "src", "main", "java", "com", "example", "examplemod", "neoforge", "network", "ExampleModNetworking.java")));
  assert.ok(fs.existsSync(path.join(template, "neoforge", "src", "main", "resources", "META-INF", "accesstransformer.cfg")));
  assert.ok(fs.existsSync(path.join(template, ".github", "workflows", "release.yml")));
});

test("scaffold: fabric + neoforge project with renamed packages", () => {
  const dest = tmp();
  const result = scaffold({ modId: "crystal_lamps", modName: "Crystal Lamps", group: "dev.example", author: "Tester", destination: dest, includeCi: false });
  const pkgDir = path.join(result.dir, "fabric", "src", "main", "java", "dev", "example", "crystal_lamps", "fabric");
  assert.ok(fs.existsSync(path.join(pkgDir, "CrystalLampsFabric.java")));
  assert.ok(!fs.existsSync(path.join(result.dir, ".github")));
  const props = parseProperties(fs.readFileSync(path.join(result.dir, "gradle.properties"), "utf8")).values;
  assert.equal(props.mod_id, "crystal_lamps");
  assert.equal(props.mod_group, "dev.example.crystal_lamps");
  const all = fs.readdirSync(result.dir, { recursive: true }).map(String);
  assert.ok(!all.some(f => /examplemod|ExampleMod/.test(f)), "no template names left in paths");
  const { summary, issues } = validateProject(result.dir);
  assert.equal(summary.errors, 0, JSON.stringify(issues, null, 2));
  assert.deepEqual(findProjectRoots(dest), [result.dir]);
});

test("scaffold: fabric-only legacy (1.21.1) switches to remapping Loom", () => {
  const dest = tmp();
  const result = scaffold({ modId: "legacy", destination: dest, loaders: ["fabric"], minecraftVersion: "1.21.1" });
  assert.ok(!fs.existsSync(path.join(result.dir, "neoforge")));
  const settings = fs.readFileSync(path.join(result.dir, "settings.gradle"), "utf8");
  assert.match(settings, /include\("common", "fabric"\)/);
  assert.match(settings, /fabric-loom-remap/);
  assert.doesNotMatch(settings, /moddev/);
  const build = fs.readFileSync(path.join(result.dir, "fabric", "build.gradle"), "utf8");
  assert.match(build, /mappings loom\.officialMojangMappings\(\)/);
  assert.match(build, /modImplementation "net\.fabricmc:fabric-loader/);
  const props = parseProperties(fs.readFileSync(path.join(result.dir, "gradle.properties"), "utf8")).values;
  assert.equal(props.java_version, "21");
  assert.equal(props.neoforge_version, undefined);
  assert.ok(result.notes.some(n => /template defaults/.test(n)));
});

test("validate: catches broken projects", () => {
  const dest = tmp();
  const { dir } = scaffold({ modId: "broken", destination: dest });
  const fmj = path.join(dir, "fabric", "src", "main", "resources", "fabric.mod.json");
  const data = JSON.parse(fs.readFileSync(fmj, "utf8"));
  data.entrypoints.main = ["com.example.broken.fabric.Missing"];
  data.mixins = ["broken.mixins.json"];
  fs.writeFileSync(fmj, JSON.stringify(data));
  const fabricBuild = path.join(dir, "fabric", "build.gradle");
  fs.writeFileSync(fabricBuild, fs.readFileSync(fabricBuild, "utf8").replace('implementation "net.fabricmc:fabric-loader', 'mappings loom.officialMojangMappings()\n    modImplementation "net.fabricmc:fabric-loader'));
  fs.appendFileSync(path.join(dir, "gradle.properties"), "modrinth_token=abc123\njava_version=21\n");
  const codes = validateProject(dir).issues.map(i => i.code);
  for (const code of ["entrypoint-missing", "mixin-config-missing", "fabric-mappings-26", "fabric-mod-configs-26", "secret-key", "java-version"]) {
    assert.ok(codes.includes(code), `expected ${code} in ${codes.join(", ")}`);
  }
});

test("versions: planUpdates and applyVersions", () => {
  const dest = tmp();
  const { dir } = scaffold({ modId: "upd", destination: dest });
  const project = detectProject(dir);
  const latest = { minecraft: "26.3", gradle: "99.0", loom: project.properties.loom_version, fabricLoader: "9.9.9", errors: {} };
  const rows = planUpdates(project, latest);
  assert.equal(rows.find(r => r.component === "gradle").status, "outdated");
  assert.equal(rows.find(r => r.component === "loom").status, "ok");
  assert.equal(rows.find(r => r.component === "fabricLoader").status, "outdated");
  assert.ok(!rows.some(r => r.component === "forge"));
  const changes = applyVersions(project, latest, ["gradle", "fabricLoader"]);
  assert.equal(changes.length, 2);
  const after = detectProject(dir);
  assert.equal(after.gradleVersion, "99.0");
  assert.equal(after.properties.fabric_loader_version, "9.9.9");
});

test("project: parseIncludes", () => {
  assert.deepEqual(parseIncludes(`include("common", "fabric")\ninclude ':neoforge'\ninclude 'a:b'`), ["common", "fabric", "neoforge", "a/b"]);
});

test("catalog: well-formed, unique ids, valid categories and repos", async () => {
  const { loadCatalog, parseRepo, searchCatalog, entryStatus } = await import("../scripts/lib/catalog.mjs");
  const catalog = loadCatalog();
  const categories = new Set(catalog.categories.map(c => c.id));
  const ids = new Set();
  for (const e of catalog.entries) {
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
    ids.add(e.id);
    assert.ok(categories.has(e.category), `${e.id}: unknown category ${e.category}`);
    assert.ok(e.summary, `${e.id}: summary required`);
    assert.ok(e.repo || e.url, `${e.id}: repo or url required`);
    if (e.repo) assert.match(parseRepo(e.repo).url, /^https:\/\/(github|gitlab)\.com\/[\w.-]+\/[\w.-]+$/);
    for (const l of e.loaders ?? []) assert.ok(["fabric", "neoforge", "forge", "quilt"].includes(l), `${e.id}: loader ${l}`);
  }
  assert.equal(entryStatus({ id: "x", repo: "github:a/b", meta: { archived: true } }), "archived");
  assert.equal(entryStatus({ id: "x", repo: "github:a/b", meta: { lastPush: "2020-01-01T00:00:00Z" } }), "stale");
  const multiblock = searchCatalog(catalog, { query: "multiblocks" }).map(r => r.id);
  assert.ok(multiblock.includes("mekanism"));
  assert.ok(!searchCatalog(catalog, { query: "starlight" }).length, "archived entries hidden by default");
  assert.ok(searchCatalog(catalog, { query: "starlight", includeInactive: true }).length);
});

test("publish-check: catches credential-like project files", () => {
  const dest = tmp();
  fs.writeFileSync(path.join(dest, "settings.gradle"), "");
  fs.writeFileSync(path.join(dest, "gradle.properties"), "modrinth_token=mrp_123456789012345678901234567890\n");
  const result = publishCheck(dest);
  assert.ok(result.issues.some(i => i.code === "publish-index-secret"));
});

test("crash: matches known signatures", () => {
  const dest = tmp();
  const report = path.join(dest, "crash.txt");
  fs.writeFileSync(report, "Description: The game crashed\nUnsupportedClassVersionError: version 69.0");
  const summary = summarizeCrash(report);
  assert.ok(summary.matches.some(match => match.id === "java-version"));
});

test("validate: catches missing model textures", () => {
  const dest = tmp();
  const { dir } = scaffold({ modId: "asset_check", destination: dest });
  const model = path.join(dir, "common", "src", "main", "resources", "assets", "asset_check", "models", "item", "missing.json");
  fs.mkdirSync(path.dirname(model), { recursive: true });
  fs.writeFileSync(model, JSON.stringify({ textures: { layer0: "asset_check:item/missing" } }));
  const codes = validateProject(dir).issues.map(i => i.code);
  assert.ok(codes.includes("asset-texture-missing"), `expected asset issue, got ${codes.join(", ")}`);
});

test("scaffold: adds optional dependencies to loader descriptors", () => {
  const dest = tmp();
  const { dir } = scaffold({ modId: "dependency_test", destination: dest });
  const changes = addOptionalDependency(dir, "jei", "*");
  assert.equal(changes.length, 2);
  const fabric = JSON.parse(fs.readFileSync(path.join(dir, "fabric", "src", "main", "resources", "fabric.mod.json"), "utf8"));
  assert.equal(fabric.suggests.jei, "*");
  const neo = fs.readFileSync(path.join(dir, "neoforge", "src", "main", "resources", "META-INF", "neoforge.mods.toml"), "utf8");
  assert.match(neo, /modId = "jei"/);
  assert.match(neo, /type = "optional"/);
});
