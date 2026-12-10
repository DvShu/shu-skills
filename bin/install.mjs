#!/usr/bin/env node
import {
  cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    dir: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

if (values.help) {
  console.log("Usage: shu-skills [--dir PATH]");
  console.log("Default destination: ~/.agents/skills");
  process.exit(0);
}

const source = fileURLToPath(new URL("../skills/", import.meta.url));
const destination = resolve(values.dir ?? join(homedir(), ".agents", "skills"));
const names = ["git-commit", "git-release", "codeup-create-repo"];

function matches(from, to) {
  const existing = lstatSync(to, { throwIfNoEntry: false });
  if (!existing) return false;

  if (lstatSync(from).isDirectory()) {
    if (!existing.isDirectory()) return false;
    const entries = readdirSync(from);
    return entries.length === readdirSync(to).length
      && entries.every((entry) => matches(join(from, entry), join(to, entry)));
  }

  return existing.isFile() && readFileSync(from).equals(readFileSync(to));
}

mkdirSync(destination, { recursive: true });
const directory = realpathSync(destination);
const staging = join(directory, ".shu-skills-installing");
// Creating the staging directory exclusively prevents concurrent installs.
mkdirSync(staging);

const replacements = [];
let backup;
try {
  const pending = names.filter((name) => !matches(join(source, name), join(directory, name)));
  for (const name of pending) {
    cpSync(join(source, name), join(staging, name), { recursive: true });
  }

  for (const name of pending) {
    const staged = join(staging, name);
    const installed = join(directory, name);
    let saved;
    if (lstatSync(installed, { throwIfNoEntry: false })) {
      backup ??= mkdtempSync(join(dirname(directory), ".shu-skills-backup-"));
      saved = join(backup, name);
      renameSync(installed, saved);
    }

    const replacement = { staged, installed, saved, completed: false };
    replacements.push(replacement);
    renameSync(staged, installed);
    replacement.completed = true;
  }

  if (pending.length) {
    console.log(`Installed ${pending.join(", ")} in ${destination}`);
    if (backup) console.log(`Backed up previous skills to ${backup}`);
  } else {
    console.log(`All skills are already installed in ${destination}`);
  }
} catch (error) {
  const rollbackErrors = [];
  for (const { staged, installed, saved, completed } of replacements.reverse()) {
    try {
      if (completed) renameSync(installed, staged);
      if (saved) renameSync(saved, installed);
    } catch (rollbackError) {
      rollbackErrors.push(rollbackError);
    }
  }
  if (rollbackErrors.length) {
    throw new AggregateError([error, ...rollbackErrors], "Could not roll back the installation");
  }
  throw error;
} finally {
  rmSync(staging, { recursive: true });
}

const codeupSetup = process.platform === "win32" ? `Windows 用户级配置（PowerShell 7.2+）
  [Environment]::SetEnvironmentVariable('CODEUP_TOKEN', (Read-Host '云效个人访问令牌' -MaskInput), 'User')
  [Environment]::SetEnvironmentVariable('CODEUP_ORGANIZATION_ID', '实际组织 ID', 'User')
  # Region 版用下面一行替换组织 ID 那一行
  # [Environment]::SetEnvironmentVariable('CODEUP_API_DOMAIN', '实例主机名', 'User')
  # 指定代码组时按需配置下面一项
  # [Environment]::SetEnvironmentVariable('CODEUP_NAMESPACE', '代码组名称或完整路径', 'User')
  # [Environment]::SetEnvironmentVariable('CODEUP_NAMESPACE_ID', '代码组数字 ID', 'User')
  配置完成后完全退出并重新启动 Codex。` : `macOS / Linux（Bash）
  read -rsp '云效个人访问令牌：' CODEUP_TOKEN
  printf '\\n'
  export CODEUP_TOKEN
  export CODEUP_ORGANIZATION_ID='实际组织 ID'
  # Region 版用下面一行替换组织 ID 那一行
  # export CODEUP_API_DOMAIN='实例主机名'
  # 指定代码组时按需配置下面一项
  # export CODEUP_NAMESPACE='代码组名称或完整路径'
  # export CODEUP_NAMESPACE_ID='代码组数字 ID'
  配置完成后从同一终端启动 Codex，使其继承这些变量。`;

console.log(`
使用「创建仓库」或「创建仓库：<仓库名称>」前，配置以下 Codeup 环境变量。

  CODEUP_TOKEN            必填。云效个人访问令牌。
  CODEUP_ORGANIZATION_ID  中心版必填。目标组织的 ID。
  CODEUP_API_DOMAIN       Region 版必填。只填写实例主机名。
  CODEUP_NAMESPACE        可选。填写代码组名称或完整路径。
  CODEUP_NAMESPACE_ID     可选。填写代码组数字 ID，优先于 CODEUP_NAMESPACE。

获取 CODEUP_TOKEN
  1. 登录云效，点击右上角头像 → 个人设置 → 个人访问令牌 → 新建访问令牌。
  2. 填写名称和到期时间，选择「代码管理 → 代码仓库 → 读写」。
     按名称或路径选择代码组时，同时选择「代码管理 → 代码组 → 只读」。
  3. 点击「新建」后复制令牌。令牌原文仅在创建时显示。

获取 CODEUP_ORGANIZATION_ID（中心版）
  1. 切换到目标组织，点击右上角头像 → 管理后台。
  2. 在「基本信息」中复制组织 ID。看不到「管理后台」时，请联系组织管理员获取。

${codeupSetup}
  默认使用 SSH 关联和推送，请为 Codeup 账号配置 SSH 公钥。`);
