# shu-skills

English | [简体中文](README.zh-CN.md)

[Agent Skills](https://agentskills.io/specification) for Git commits, release automation, and Codeup repository creation. Use them with agents that support `SKILL.md` and can run Git and the repository's validation commands.

- `git-commit` handles “提交代码”. It syncs the current branch with its remote counterpart, runs checks, writes a Conventional Commit message, and pushes according to the repository's rules.
- `git-release` handles “发布版本”. It infers or accepts a version, prepares release notes, and uses the repository's configured checks and release targets.
- `codeup-create-repo` handles “创建仓库”. It creates a private Codeup repository, connects the local project, sets up `.gitignore`, and commits and pushes the current branch.

## Installation

Run this command with Node.js 20.1 or later.

```bash
npx shu-skills
```

The npm installer copies the skills to `~/.agents/skills/` by default. If your agent reads skills from another location, pass `--dir` with that directory.

You can also install the skills from GitHub with the Skills CLI. Select your agent when prompted, or specify it with `--agent`.

```bash
npx skills add DvShu/shu-skills --global --skill git-commit --skill git-release --skill codeup-create-repo
```

## Updating

**Installed from npm.** Run the same command to install new skills and update existing ones.

```bash
npx shu-skills
```

The installer backs up any skill it replaces to a directory alongside the skills directory and prints the backup path. If you installed with `--dir`, pass the same directory again.

If `shu-skills` is already installed as a dependency of the current npm project, `npx` can use that local version.

**Installed from GitHub with `npx skills add`.** Use the [Skills CLI update command](https://github.com/vercel-labs/skills/blob/main/docs/commands.md#skills-update) to update global skills already installed from this repository. Use the installation command above to add newly available skills.

```bash
npx skills update --global --source DvShu/shu-skills
```

## Using git-commit

- Say `提交代码` (commit code) to sync the corresponding remote branch, validate the changes, create one commit for the agreed scope, and push.
- Say `按功能拆分提交` (split commits by feature) to group the agreed changes by independent feature and create one commit per group.
- Add `只提交本地` (commit locally only) to keep either kind of commit local.

For example, `按功能拆分提交，只提交本地` creates separate local commits for independent changes.

## Using codeup-create-repo

Set `CODEUP_TOKEN` to a Yunxiao personal access token with Code repository read/write access. For a central organization set `CODEUP_ORGANIZATION_ID`. For a regional instance set `CODEUP_API_DOMAIN`. To create a repository in a code group, set `CODEUP_NAMESPACE` to its name or full path and grant the token Code group read access, or set `CODEUP_NAMESPACE_ID` if you already have the numeric ID. [Codeup API configuration](skills/codeup-create-repo/references/codeup-api.md)

- Say `创建仓库: <name>` from the project to supply a name, or `创建仓库` to use the project directory name.
- Chinese names become short English names and paths. The repository description preserves the original name in full. For example, `订单管理系统` uses `order-management` as its name and path and `订单管理系统` as its description.
- The skill creates the private repository, links its Git remote over SSH by default, commits, and pushes the current branch to Codeup. Specify HTTPS to use it for Git. Add `只提交本地` to keep the commit local.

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
