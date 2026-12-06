# 仓库发布配置示例

在仓库的 `AGENTS.md` 中写明下面与该项目有关的项目参数。按现有工作流填写即可。存在多个发布目标时，分别给出成功条件。可在此补充项目自己的口令、版本规则或步骤。

## Node.js 库发布到 npm

- 发布分支为 `master`，版本来自 `package.json`。
- 用 `node --run lib:build` 和 `node --run docs:build` 验证。
- 版本标签触发已有的 GitHub Actions。检查 GitHub Release、npm 精确版本及文档部署结果。

## Python 库发布到 PyPI

- 发布分支为 `main`，版本来自 `pyproject.toml` 中的 `project.version`。项目使用动态版本时按现有版本工具和 Git 标签处理。
- 按仓库声明运行测试和打包命令。
- 版本标签触发已有的 PyPI 工作流。核对 PyPI 上的精确版本和产物。

## 只发 GitHub Release

- 发布分支为 `main`，版本从可达的正式标签推导。
- 先执行仓库规定的测试，再推送版本标签。
- 由仓库约定的工具生成 GitHub Release，确认 Release 可见即可。

项目的清单类型只能提示版本可能的位置。发布目标要从仓库约定和现有工作流核实。
