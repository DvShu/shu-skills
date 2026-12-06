# shu-skills

English | [简体中文](README.zh-CN.md)

[Agent Skills](https://agentskills.io/specification) for conventional Git commits, version inference, and release automation. Use them with agents that support `SKILL.md` and can run Git and the repository's validation commands.

- `git-commit` handles “提交代码”. It syncs the current branch with its remote counterpart, runs checks, writes a Conventional Commit message, and pushes according to the repository's rules.
- `git-release` handles “发布版本”. It infers or accepts a version, prepares release notes, and uses the repository's configured checks and release targets.

## Installation

Run this command with Node.js 20.1 or later.

```bash
npx shu-skills
```

The npm installer copies both skills to `~/.agents/skills/` by default. If your agent reads skills from another location, pass `--dir` with that directory.

You can also install both skills from GitHub with the Skills CLI. Select your agent when prompted, or specify it with `--agent`.

```bash
npx skills add DvShu/shu-skills --global --skill git-commit --skill git-release
```

## Updating

**Installed from npm.** Run the same command to update both skills.

```bash
npx shu-skills
```

The installer backs up any skill it replaces to a directory alongside the skills directory and prints the backup path. If you installed with `--dir`, pass the same directory again.

If `shu-skills` is already installed as a dependency of the current npm project, `npx` can use that local version.

**Installed from GitHub with `npx skills add`.** Use the [Skills CLI update command](https://github.com/vercel-labs/skills/blob/main/docs/commands.md#skills-update) to update both global skills from this repository.

```bash
npx skills update --global --source DvShu/shu-skills git-commit git-release
```

## Using git-commit

- Say `提交代码` (commit code) to sync the corresponding remote branch, validate the changes, create one commit for the agreed scope, and push.
- Say `按功能拆分提交` (split commits by feature) to group the agreed changes by independent feature and create one commit per group.
- Add `只提交本地` (commit locally only) to keep either kind of commit local.

For example, `按功能拆分提交，只提交本地` creates separate local commits for independent changes.

## Extending git-release

Set release rules in the target repository’s root `AGENTS.md`. The skill reads those rules to determine the branch, version source, checks, and release targets. Here is an example for a library with an existing GitHub Actions release workflow.

```markdown
## Release rules

- Release from `master`, update the version in `package.json`, and use a `vX.Y.Z` tag.
- Save the release notes to `release-notes/vX.Y.Z.md` using the actual version.
- Before committing the release, run `node --run lib:build` and `node --run docs:build`. Continue after both pass.
- Push the version tag to trigger the existing workflow. Verify the GitHub Release, documentation deployment, and exact npm version.
- For `发布版本：仅预检` (release preflight only), infer a version, preview the release notes, run both checks, and stop after reporting the preflight results.
```

Say `发布版本` to apply that repository’s rules. Add GitHub Actions jobs to the repository workflow when a release needs to build, upload, or deploy an additional artifact. See the [configuration examples](skills/git-release/references/project-config.md) for npm, PyPI, and GitHub Releases.
