#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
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

function matches(from, to, file) {
  const existingFile = join(to, file);
  return existsSync(existingFile) && readFileSync(existingFile).equals(readFileSync(join(from, file)));
}

const fresh = names.filter((name) => {
  const from = join(source, name);
  const to = join(destination, name);
  if (!existsSync(to)) return true;

  const files = readdirSync(from, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath ?? entry.path, entry.name).slice(from.length + 1));
  if (files.every((file) => matches(from, to, file))) return false;

  throw new Error("The existing skill differs at " + to + ". Back it up or choose another --dir.");
});

mkdirSync(destination, { recursive: true });
for (const name of fresh) {
  cpSync(join(source, name), join(destination, name), {
    recursive: true,
    force: false,
    errorOnExist: true,
  });
}
console.log(fresh.length ? "Installed " + fresh.join(", ") + " in " + destination : "Both skills are already installed in " + destination);
