import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractFile, listPackage } from "@electron/asar";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const releaseDir = process.env.YN_RELEASE_DIR
  ? path.resolve(rootDir, process.env.YN_RELEASE_DIR)
  : path.join(rootDir, "release");
const packageJson = JSON.parse(readFileSync(path.join(rootDir, "package.json"), "utf8"));
const artifactBase = `${packageJson.name}-${packageJson.version}-x64`;
const installerName = `${packageJson.name}-Setup-${packageJson.version}-x64.exe`;
const portableName = `${packageJson.name}-Portable-${packageJson.version}-x64.exe`;
const installerPath = path.join(releaseDir, installerName);
const portablePath = path.join(releaseDir, portableName);
const blockmapPath = `${installerPath}.blockmap`;
const latestPath = path.join(releaseDir, "latest.yml");
const asarPath = path.join(releaseDir, "win-unpacked", "resources", "app.asar");
const appUpdatePath = path.join(releaseDir, "win-unpacked", "resources", "app-update.yml");
const checksumPath = path.join(releaseDir, "SHA256SUMS.txt");

for (const requiredPath of [installerPath, portablePath, blockmapPath, latestPath, asarPath, appUpdatePath, checksumPath]) {
  assert.ok(existsSync(requiredPath), `Missing release artifact: ${requiredPath}`);
}

const latest = readFileSync(latestPath, "utf8");
const latestVersion = latest.match(/^version:\s*(.+)$/m)?.[1]?.trim();
const latestInstaller = latest.match(/^path:\s*(.+)$/m)?.[1]?.trim();
const latestSha512 = latest.match(/^sha512:\s*(.+)$/m)?.[1]?.trim();
const latestSize = Number(latest.match(/^\s+size:\s*(\d+)$/m)?.[1]);
assert.equal(latestVersion, packageJson.version, "latest.yml version does not match package.json");
assert.equal(latestInstaller, installerName, "latest.yml points to the wrong installer");
assert.equal(latestSize, statSync(installerPath).size, "latest.yml installer size is stale");
assert.equal(
  latestSha512,
  createHash("sha512").update(readFileSync(installerPath)).digest("base64"),
  "latest.yml installer SHA-512 is stale",
);

const appUpdate = readFileSync(appUpdatePath, "utf8");
assert.match(appUpdate, /^provider:\s*github$/m, "Packaged app is not configured for GitHub updates");
assert.match(appUpdate, /^owner:\s*TohmaN233$/m, "Packaged update owner is incorrect");
assert.match(appUpdate, /^repo:\s*YN-translation-workshop$/m, "Packaged update repository is incorrect");

const archiveEntries = new Set(listPackage(asarPath).map((entry) => entry.replaceAll("\\", "/")));
const v4SessionModule = "node_modules/@earendil-works/pi-agent-core-v4";
const agentApiFiles = ["agent-tools/yn-agent-server.mjs", "agent-tools/yn-agent-client.mjs", "agent-tools/yn-agent-transport.mjs",
  "docs/agent-api.md", "docs/agent-api.en.md"];
for (const requiredEntry of [
  "/dist/main/main.js",
  "/dist/main/proofreadPrescanWorker.js",
  "/dist/main/translationValidationWorker.js",
  "/dist/main/sourcePreparationWorker.js",
  "/dist/main/sessionIndexWorker.js",
  "/dist/main/sessionMaintenanceWorker.js",
  "/dist/main/sessionHostReplayWorker.js",
  "/dist/main/pdfWorker.js",
  "/dist/main/pdfBindingWorker.js",
  "/dist/main/preload.cjs",
  "/dist/main/lineReviewStateWorker.js",
  "/assets/fonts/NotoSansSC-Regular.ttf",
  "/assets/fonts/OFL.txt",
  "/assets/fonts/NotoSans-Regular.ttf",
  "/assets/fonts/OFL-NotoSans.txt",
  "/node_modules/pdfjs-dist/package.json",
  "/node_modules/pdfjs-dist/legacy/build/pdf.mjs",
  "/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs",
  "/node_modules/pdfjs-dist/LICENSE",
  "/node_modules/pdf-lib/package.json",
  "/node_modules/pdf-lib/cjs/index.js",
  "/node_modules/pdf-lib/LICENSE.md",
  "/node_modules/@pdf-lib/fontkit/package.json",
  "/node_modules/@pdf-lib/fontkit/dist/fontkit.umd.js",
  "/node_modules/@pdf-lib/fontkit/README.md",
  "/node_modules/@pdf-lib/standard-fonts/lib/index.js",
  "/node_modules/@pdf-lib/standard-fonts/lib/Helvetica.compressed.json",
  "/node_modules/@pdf-lib/upng/cjs/UPNG.js",
  "/node_modules/pako/index.js",
  "/node_modules/pako/lib/inflate.js",
  "/node_modules/@napi-rs/canvas/package.json",
  "/node_modules/cheerio/package.json",
  "/node_modules/electron-updater/package.json",
  "/node_modules/js-yaml/package.json",
  "/node_modules/@earendil-works/pi-ai/package.json",
  "/node_modules/@earendil-works/pi-agent-core/package.json",
  `/${v4SessionModule}/package.json`,
  `/${v4SessionModule}/dist/node.js`,
]) {
  assert.ok(archiveEntries.has(requiredEntry), `Packaged app is missing ${requiredEntry}`);
}
const sourceMaps = [...archiveEntries].filter(entry => /\/node_modules\/.*\.[cm]?[jt]s\.map$/u.test(entry));
assert.deepEqual(sourceMaps, [], "Packaged app contains dependency debug source maps");
const typeDeclarations = [...archiveEntries].filter(entry => /\/node_modules\/.*\.d\.[cm]?ts$/u.test(entry));
assert.deepEqual(typeDeclarations, [], "Packaged app contains compile-time dependency declarations");
const unusedPdfBuilds = [...archiveEntries].filter(entry =>
  /^\/node_modules\/pdfjs-dist\/(?:build|web|image_decoders)(?:\/|$)/u.test(entry)
  || /^\/node_modules\/pdfjs-dist\/legacy\/(?:web|image_decoders)(?:\/|$)/u.test(entry)
  || /^\/node_modules\/pdfjs-dist\/legacy\/build\/(?:pdf\.sandbox.*|.*\.min\.mjs)$/u.test(entry)
  || /^\/node_modules\/pdf-lib\/(?:dist|es|src|ts3\.4)(?:\/|$)/u.test(entry)
  || /^\/node_modules\/@pdf-lib\/fontkit\/dist\/(?:fontkit\.es.*|fontkit\.umd\.min\.js)$/u.test(entry)
  || /^\/node_modules\/@pdf-lib\/standard-fonts\/(?:dist|es)(?:\/|$)/u.test(entry)
  || /^\/node_modules\/@pdf-lib\/upng\/dist(?:\/|$)/u.test(entry)
  || entry === "/node_modules/@pdf-lib/upng/UPNG.js"
  || /^\/node_modules\/pako\/dist(?:\/|$)/u.test(entry));
assert.deepEqual(unusedPdfBuilds, [], "Packaged app contains unused PDF browser or alternate builds");
for (const directory of ["cmaps", "standard_fonts", "wasm"]) {
  assert.ok([...archiveEntries].some(entry => entry.startsWith(`/node_modules/pdfjs-dist/${directory}/`)),
    `Packaged app is missing PDF.js ${directory} resources`);
}
for (const nativeFile of ["skia.win32-x64-msvc.node", "icudtl.dat"]) {
  assert.ok(existsSync(path.join(`${asarPath}.unpacked`, "node_modules", "@napi-rs", "canvas-win32-x64-msvc", nativeFile)),
    `Packaged app is missing unpacked native PDF resource: ${nativeFile}`);
}
for (const entry of agentApiFiles) {
  assert.ok(archiveEntries.has(`/${entry}`), `Packaged app is missing ${entry}`);
  const unpackedPath = path.join(`${asarPath}.unpacked`, entry);
  assert.ok(existsSync(unpackedPath), `External Agents cannot access unpacked ${entry}`);
  assert.equal(createHash("sha256").update(readFileSync(unpackedPath)).digest("hex"),
    createHash("sha256").update(readFileSync(path.join(rootDir, entry))).digest("hex"), `Unpacked Agent API file is stale: ${entry}`);
}
const packagedScripts = [...archiveEntries].filter((entry) => entry.startsWith("/scripts/"));
assert.deepEqual(packagedScripts, [], "Packaged app contains development-only scripts");
for (const requiredProtocol of [
  "/translation-protocol/translation-child.md",
  "/translation-protocol/proofread-child.md",
]) {
  assert.ok(archiveEntries.has(requiredProtocol), `Packaged app is missing ${requiredProtocol}`);
}

const packedPackage = JSON.parse(extractFile(asarPath, "package.json").toString("utf8"));
const packedUpdater = JSON.parse(
  extractFile(asarPath, path.join("node_modules", "electron-updater", "package.json")).toString("utf8"),
);
const packedCheerio = JSON.parse(
  extractFile(asarPath, path.join("node_modules", "cheerio", "package.json")).toString("utf8"),
);
const packedYaml = JSON.parse(
  extractFile(asarPath, path.join("node_modules", "js-yaml", "package.json")).toString("utf8"),
);
const packedMain = extractFile(asarPath, path.join("dist", "main", "main.js")).toString("utf8");
for (const entry of ["dist/main/main.js", "dist/main/preload.cjs", "dist/main/proofreadPrescanWorker.js", "dist/main/translationValidationWorker.js", "dist/main/sourcePreparationWorker.js", "dist/main/sessionIndexWorker.js", "dist/main/sessionMaintenanceWorker.js", "dist/main/sessionHostReplayWorker.js", "dist/main/pdfWorker.js", "dist/main/pdfBindingWorker.js", "dist/main/lineReviewStateWorker.js", "assets/fonts/NotoSansSC-Regular.ttf", "assets/fonts/OFL.txt", "assets/fonts/NotoSans-Regular.ttf", "assets/fonts/OFL-NotoSans.txt", "docs/pdf.md", "docs/pdf.en.md", "README.md", "README.en.md", "THIRD_PARTY_NOTICES.md"]) {
  assert.equal(
    createHash("sha256").update(extractFile(asarPath, path.normalize(entry))).digest("hex"),
    createHash("sha256").update(readFileSync(path.join(rootDir, entry))).digest("hex"),
    `Packaged executable code differs from the current build: ${entry}`,
  );
}
assert.equal(packedPackage.version, packageJson.version, "Packaged app version is stale");
function resolvePiManifest(directory, name, exists) {
  // electron-builder can hoist the two Pi generations differently than npm.
  // Resolve each package from the module that imports it, as Node does.
  for (;;) {
    if (path.posix.basename(directory) !== "node_modules") {
      const manifest = path.posix.join(directory, "node_modules", "@earendil-works", name, "package.json");
      if (exists(manifest)) return manifest;
    }
    if (!directory) break;
    const parent = path.posix.dirname(directory);
    directory = parent === "." ? "" : parent;
  }
  assert.fail(`Missing Pi dependency ${name}`);
}
function verifyPiDependency(name, owner = { packedDir: "", localDir: "" }) {
  const packedPath = resolvePiManifest(owner.packedDir, name, file => archiveEntries.has(`/${file}`));
  const localPath = resolvePiManifest(owner.localDir, name, file => existsSync(path.join(rootDir, file)));
  const packed = JSON.parse(extractFile(asarPath, path.normalize(packedPath)).toString("utf8"));
  const local = JSON.parse(readFileSync(path.join(rootDir, localPath), "utf8"));
  assert.equal(packed.name, local.name, `Packaged Pi dependency has the wrong identity: ${name}`);
  assert.equal(packed.version, local.version, `Packaged Pi dependency version differs for ${owner.packedDir || "the app"}: ${name}`);
  return { name: packed.name, version: packed.version, packedDir: path.posix.dirname(packedPath), localDir: path.posix.dirname(localPath) };
}
const ai = verifyPiDependency("pi-ai");
const core = verifyPiDependency("pi-agent-core");
assert.equal(ai.version, packageJson.dependencies["@earendil-works/pi-ai"]);
assert.equal(core.version, packageJson.dependencies["@earendil-works/pi-agent-core"]);
assert.equal(verifyPiDependency("pi-ai", core).version, ai.version);
const telemetry = verifyPiDependency("pi-telemetry", ai);
const legacy = verifyPiDependency("pi-agent-core-v4");
assert.equal(`npm:${legacy.name}@${legacy.version}`, packageJson.dependencies["@earendil-works/pi-agent-core-v4"]);
const legacyAi = verifyPiDependency("pi-ai", legacy);
verifyPiDependency("pi-telemetry", legacyAi);
const chord = verifyPiDependency("chord", legacy);
const packedPiDependencies = {
  "pi-ai": ai.version, "pi-agent-core": core.version, "pi-telemetry": telemetry.version,
  "pi-agent-core-v4": legacy.version, "pi-ai-v4": legacyAi.version, chord: chord.version
};
assert.equal(packedUpdater.version, "6.8.9", "Packaged electron-updater version is unexpected");
assert.equal(packedCheerio.version, "1.2.0", "Packaged web-reference HTML parser version is unexpected");
assert.doesNotMatch(
  packedMain,
  /import\s*\{[^}]*\bautoUpdater\b[^}]*\}\s*from\s*["']electron-updater["']/u,
  "Packaged ESM main uses an unsupported named import from CommonJS electron-updater",
);
const [yamlMajor, yamlMinor, yamlPatch] = packedYaml.version.split(".").map(Number);
assert.ok(
  yamlMajor > 4 || (yamlMajor === 4 && (yamlMinor > 1 || (yamlMinor === 1 && yamlPatch > 1))),
  `Packaged js-yaml ${packedYaml.version} contains GHSA-h67p-54hq-rp68`,
);

const declaredChecksums = new Map(
  readFileSync(checksumPath, "utf8")
    .trim()
    .split(/\r?\n/u)
    .map((line) => {
      const match = line.match(/^([a-f0-9]{64})\s{2}(.+)$/u);
      assert.ok(match, `Invalid SHA256SUMS line: ${line}`);
      return [match[2], match[1]];
    }),
);
for (const fileName of ["latest.yml", portableName, installerName, `${installerName}.blockmap`]) {
  const actual = createHash("sha256").update(readFileSync(path.join(releaseDir, fileName))).digest("hex");
  assert.equal(declaredChecksums.get(fileName), actual, `SHA256SUMS is stale for ${fileName}`);
}

console.log(
  JSON.stringify(
    {
      version: packageJson.version,
      artifactBase,
      installer: { file: installerName, bytes: statSync(installerPath).size },
      portable: { file: portableName, bytes: statSync(portablePath).size },
      updater: { provider: "github", package: packedUpdater.version },
      webReferenceParser: packedCheerio.version,
      productionYaml: packedYaml.version,
      piDependencies: packedPiDependencies,
      pdfPackaging: "Node runtime and native resources verified; debug maps and unused builds excluded",
      agentApiFiles: "verified in archive and accessible unpacked paths",
      checksums: "verified",
    },
    null,
    2,
  ),
);
