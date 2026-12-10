# shu-skills 协作约定

- 提交前获取并合入远程同名分支，验证后提交。用户说「提交代码」时默认推送到当前分支对应的远程分支。
- 普通提交按实际差异撰写 Conventional Commits 说明。
- 发布在 `main` 上执行，版本来自 `package.json`，使用 `vX.Y.Z` 标签。单说「发布版本」按改动推断 SemVer，明确指定升级类型或版本时优先按口令执行。
- 提交前运行 `npm test`，检查 `npm pack --dry-run` 包含所有技能及其参考文件。
- 推送版本标签后由 GitHub Actions 发布到 npm。首次配置时将可信发布者绑定到 `DvShu/shu-skills`、`publish.yml` 和 `npm-production`。
