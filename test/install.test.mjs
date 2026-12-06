import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/install.mjs", import.meta.url));

function destination(t) {
  const parent = resolve(tmpdir());
  const directory = mkdtempSync(join(parent, "shu-skills-"));
  assert.equal(dirname(directory), parent);
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("installs both skills and their referenced instructions and can be run again", (t) => {
  const dir = destination(t);
  const args = [cli, "--dir", dir];
  const first = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(first.status, 0, first.stderr);
  assert.match(readFileSync(join(dir, "git-commit", "SKILL.md"), "utf8"), /^---\r?\nname: git-commit/m);
  assert.ok(existsSync(join(dir, "git-release", "references", "project-config.md")));
  const repeat = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(repeat.status, 0, repeat.stderr);
  assert.match(repeat.stdout, /already installed/);
});

test("preserves an existing customised skill and installs neither skill on conflict", (t) => {
  const dir = destination(t);
  const custom = join(dir, "git-release", "SKILL.md");
  mkdirSync(dirname(custom), { recursive: true });
  writeFileSync(custom, "Custom release instructions");
  const result = spawnSync(process.execPath, [cli, "--dir", dir], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /existing skill differs/);
  assert.equal(readFileSync(custom, "utf8"), "Custom release instructions");
  assert.equal(existsSync(join(dir, "git-commit")), false);
});
