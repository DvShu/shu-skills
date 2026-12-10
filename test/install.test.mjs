import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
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
  return join(directory, "skills");
}

test("installs all skills and their referenced instructions and can be run again", (t) => {
  const dir = destination(t);
  const args = [cli, "--dir", dir];
  const token = "fixture-private-codeup-token";
  const options = { encoding: "utf8", env: { ...process.env, CODEUP_TOKEN: token } };
  const first = spawnSync(process.execPath, args, options);
  assert.equal(first.status, 0, first.stderr);
  assert.match(readFileSync(join(dir, "git-commit", "SKILL.md"), "utf8"), /^---\r?\nname: git-commit/m);
  assert.ok(existsSync(join(dir, "git-release", "references", "project-config.md")));
  assert.match(readFileSync(join(dir, "codeup-create-repo", "SKILL.md"), "utf8"), /^---\r?\nname: codeup-create-repo/m);
  assert.ok(existsSync(join(dir, "codeup-create-repo", "references", "codeup-api.md")));
  const repeat = spawnSync(process.execPath, args, options);
  assert.equal(repeat.status, 0, repeat.stderr);
  assert.match(repeat.stdout, /already installed/);
  for (const { stdout } of [first, repeat]) {
    assert.match(stdout, /创建仓库/);
    assert.match(stdout, /个人设置 → 个人访问令牌 → 新建访问令牌/);
    assert.match(stdout, /获取 CODEUP_ORGANIZATION_ID[\s\S]*管理后台[\s\S]*基本信息.*复制组织 ID/);
    for (const variable of ["CODEUP_TOKEN", "CODEUP_ORGANIZATION_ID", "CODEUP_API_DOMAIN", "CODEUP_NAMESPACE", "CODEUP_NAMESPACE_ID"]) {
      assert.ok(stdout.includes(variable), `Missing installer instructions for ${variable}`);
    }
    assert.ok(!stdout.includes(token), "The installer must keep the token out of its output");
  }
});

test("backs up older skills and installs the latest files without stale references", (t) => {
  const dir = destination(t);
  const args = [cli, "--dir", dir];
  const first = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(first.status, 0, first.stderr);

  const custom = join(dir, "git-commit", "SKILL.md");
  const obsolete = join(dir, "git-release", "references", "obsolete.md");
  writeFileSync(custom, "Custom commit instructions");
  writeFileSync(obsolete, "Reference from an older version");

  const update = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(update.status, 0, update.stderr);
  const backup = update.stdout.match(/^Backed up previous skills to (.+)$/m)?.[1];
  assert.ok(backup, update.stdout);
  assert.equal(dirname(backup), realpathSync(dirname(dir)));
  assert.equal(readFileSync(join(backup, "git-commit", "SKILL.md"), "utf8"), "Custom commit instructions");
  assert.equal(readFileSync(join(backup, "git-release", "references", "obsolete.md"), "utf8"), "Reference from an older version");
  assert.match(readFileSync(custom, "utf8"), /^---\r?\nname: git-commit/m);
  assert.ok(existsSync(join(dir, "git-release", "references", "project-config.md")));
  assert.equal(existsSync(obsolete), false);

  const repeat = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(repeat.status, 0, repeat.stderr);
  assert.match(repeat.stdout, /already installed/);
  assert.equal(readdirSync(dirname(dir)).length, 2);
});

test("restores both older skills if installing the second replacement fails", (t) => {
  const dir = destination(t);
  const olderSkills = ["git-commit", "git-release"].map((name) => join(dir, name, "SKILL.md"));
  for (const file of olderSkills) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, file);
  }

  const stagedRelease = join(".shu-skills-installing", "git-release");
  const hook = `
    import fs from "node:fs";
    import { syncBuiltinESMExports } from "node:module";
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      if (from.endsWith(${JSON.stringify(stagedRelease)})) throw new Error("simulated install failure");
      rename(from, to);
    };
    syncBuiltinESMExports();
  `;
  const preload = `data:text/javascript;base64,${Buffer.from(hook).toString("base64")}`;
  const result = spawnSync(process.execPath, ["--import", preload, cli, "--dir", dir], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /simulated install failure/);
  assert.doesNotMatch(result.stdout, /CODEUP_TOKEN/);
  for (const file of olderSkills) {
    assert.equal(readFileSync(file, "utf8"), file);
  }
  assert.equal(existsSync(join(dir, ".shu-skills-installing")), false);
  const retry = spawnSync(process.execPath, [cli, "--dir", dir], { encoding: "utf8" });
  assert.equal(retry.status, 0, retry.stderr);
  assert.ok(existsSync(join(dir, "codeup-create-repo", "SKILL.md")));
});
