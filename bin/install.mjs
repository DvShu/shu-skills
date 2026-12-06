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
const names = ["git-commit", "git-release"];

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
    console.log(`Both skills are already installed in ${destination}`);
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
