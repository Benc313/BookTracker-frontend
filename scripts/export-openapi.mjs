// Writes a fresh OpenAPI snapshot from the local backend checkout.
// The backend is the source of truth; never hand-edit openapi/openapi.json.
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backend = path.resolve(root, "..", "BookTracker");
const output = path.join(root, "openapi", "openapi.json");

const code =
  "import json,sys; from app.main import app; json.dump(app.openapi(), sys.stdout, indent=2)";

const result = spawnSync("uv", ["run", "python", "-c", code], {
  cwd: backend,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});

if (result.error) {
  console.error(`Failed to run uv: ${result.error.message}`);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(result.stderr || "OpenAPI export failed.");
  process.exit(result.status ?? 1);
}

mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, result.stdout, "utf8");
console.log(`Wrote ${path.relative(root, output)}`);
