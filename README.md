# shu-skills

两个可跨仓库复用的 Codex 技能。

- `git-commit` 响应「提交代码」。同步对应远程分支、验证、写提交说明并按约定推送。
- `git-release` 响应「发布版本」。根据仓库配置选择版本来源、验证命令和发布目标。

## 安装

当 npm 包可用时，用 Node.js 20.1 或更新版本运行：

```bash
npx shu-skills
```

默认安装到当前用户的 `~/.agents/skills/`，重开 Codex 对话后使用。可附加 `--dir` 指定另一目录。安装器会保留已存在的不同内容。

也可以直接使用 GitHub 仓库，便于多设备统一更新：

```bash
npx skills add DvShu/shu-skills --agent codex --global --skill git-commit --skill git-release
```

不同工程只需在自己的 `AGENTS.md` 写清发布参数。参见 [仓库发布配置示例](skills/git-release/references/project-config.md)。
