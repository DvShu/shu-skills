# shu-skills

[English](README.md) | 简体中文

用于 Git 提交、自动发布和创建 Codeup 仓库的 [智能体技能（Agent Skills）](https://agentskills.io/specification)。适用于支持 `SKILL.md`、能运行 Git 和仓库校验命令的智能体。

- `git-commit` 响应「提交代码」。同步对应远程分支、验证、写提交说明并按约定推送。
- `git-release` 响应「发布版本」。根据仓库配置选择版本来源、验证命令和发布目标。
- `codeup-create-repo` 响应「创建仓库」。创建 Codeup 私有仓库，关联本地工程，补齐 `.gitignore`，提交并推送当前分支。

## 安装

使用 Node.js 20.1 或更新版本运行以下命令。

```bash
npx shu-skills
```

npm 安装器默认将技能复制到 `~/.agents/skills/`。如果你的智能体从其他目录读取技能，用 `--dir` 指定该目录。

也可以通过 Skills CLI 从 GitHub 安装，在提示时选择你的智能体，或通过 `--agent` 指定。

```bash
npx skills add DvShu/shu-skills --global --skill git-commit --skill git-release --skill codeup-create-repo
```

## 更新

**通过 npm 安装。** 运行与首次安装相同的命令，即可安装新增技能并更新已有技能。

```bash
npx shu-skills
```

安装器会把将被替换的技能备份到技能目录旁边，并打印备份路径。如果原来用了 `--dir`，更新时传入同一个目录。

如果当前 npm 项目已经把 `shu-skills` 装为依赖，`npx` 可能会使用项目里的版本。

**通过 `npx skills add` 从 GitHub 安装。** 用 [Skills CLI 的更新命令](https://github.com/vercel-labs/skills/blob/main/docs/commands.md#skills-update) 更新从本仓库安装的全局技能。用上面的安装命令添加新增技能。

```bash
npx skills update --global --source DvShu/shu-skills
```

## 使用 git-commit

- 「提交代码」会先同步对应的远程分支，再验证，将本次范围内的改动合成一个提交并推送。
- 「按功能拆分提交」会按独立功能整理本次改动，每批生成一个提交。
- 两种方式都可以加上「只提交本地」，把提交留在本地。

例如「按功能拆分提交，只提交本地」会为各项独立改动分别生成本地提交。

## 使用 codeup-create-repo

将具有「代码管理 → 代码仓库 → 读写」权限的云效个人访问令牌配置为 `CODEUP_TOKEN`。中心版设置 `CODEUP_ORGANIZATION_ID`，Region 版设置 `CODEUP_API_DOMAIN`。要建在指定代码组下，可在 `CODEUP_NAMESPACE` 填代码组名称或完整路径，并为令牌加上「代码管理 → 代码组 → 只读」权限。已知数字 ID 时可直接设置 `CODEUP_NAMESPACE_ID`。[Codeup 接入配置](skills/codeup-create-repo/references/codeup-api.md)

- 在工程目录说「创建仓库：<仓库名称>」指定名称，或说「创建仓库」使用工程目录名。
- 中文名会译成简短英文作为仓库名称和路径，简介保留完整原名。例如「订单管理系统」的仓库名称和路径是 `order-management`，简介是「订单管理系统」。
- 技能会创建私有仓库，默认用 SSH 关联本地 Git，然后提交并推送当前分支。明确指定 HTTPS 时使用 HTTPS。加上「只提交本地」可把提交留在本地。

## 扩展 git-release

在目标仓库根目录的 `AGENTS.md` 里写明发布约定。技能会据此确定发布分支、版本来源、校验命令和发布目标。下面是一个已经接入 GitHub Actions 的库项目示例。

```markdown
## 发布版本约定

- 在 `master` 发版，更新 `package.json` 中的版本号，使用 `vX.Y.Z` 标签。
- 将发布说明保存为 `release-notes/vX.Y.Z.md`，文件名使用实际版本号。
- 提交之前运行 `node --run lib:build` 和 `node --run docs:build`，两项都通过后继续。
- 推送版本标签触发现有工作流，核对 GitHub Release、文档部署和 npm 精确版本。
- 收到「发布版本：仅预检」时，推断版本、预览发布说明并执行两项校验，报告预检结果后结束。
```

说「发布版本」即可按该仓库的规则执行。需要让 GitHub Actions 多构建、上传或部署一项产物时，在仓库的工作流里增加对应任务。npm、PyPI 和 GitHub Release 的接入方式见 [仓库发布配置示例](skills/git-release/references/project-config.md)。
