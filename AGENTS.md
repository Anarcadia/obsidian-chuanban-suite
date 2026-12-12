# obsidian-chuanban-suite 项目增量规则

若尚未加载工作区主规则，先读 [Root 主干](../../../AGENTS.md) 与 [Factory 规则](../../AGENTS.md)；本文件仅补充本项目的架构边界与合规要求。

## 架构定位（1 个综合完全版 + 3 个独立公开皮肤）

本项目（`Factory/projects/obsidian-chuanban-suite`）是船板 **个人 Obsidian 综合工作台（全功能完全版）** 的唯一总承接工程（对应开发 Issue `D169`），吸收整合了早期的单皮肤分享套件与 `chuanban-green` 独立 `full-bundle`。

与之平行解耦的 **3 个独立公开合规版皮肤** 分别独立维护于同级目录，绝不混入完整工作台的插件或专有字体依赖：
- `Factory/projects/chuanban-notionlikeHC` → `Anarcadia/chuanban-notionlikeHC`（Notion 黑白高对比独立皮肤）
- `Factory/projects/chuanban-highcontrast-green` → `Anarcadia/chuanban-highcontrast-green`（`chuanban-green` 松绿记事本独立皮肤）
- `Factory/projects/obsidian-chuanban-theme` → `Anarcadia/obsidian-chuanban-theme`（`chuanban` 暖白象牙独立皮肤）

## 双渠道发布与合规红线

1. **本地优先 & 私域/网盘完全体发布优先**：
   - 目标是一键完整复刻船板本机工作流体验，默认包含全套 3 款满血皮肤（`themes/`）、4 个自研通用 UI 插件（`plugins/`）、11 个第三方伴生插件离线目录（`vendor-plugins/`）、离线字体包（`fonts/`）、7 个配套 CSS 片段（`snippets/`）、脱敏环境配置（`config/`）及外部 Agent 协同工作区骨架（`agent-workspace/`）。
2. **GitHub 辅助发布合规门禁（`Anarcadia/obsidian-chuanban-suite`）**：
   - 推送 GitHub 前必须运行 `python3 scripts/check_compliance.py --mode github`：
     - **严禁入库**：`fonts/`（及任意 `.ttf`/`.ttc`/`.otf` 字体二进制）、`vendor-plugins/`（第三方插件构建产物）、`dist/*.zip`、任何插件的 `data.json` 运行时缓存、`sync.local.sh`、本机绝对用户路径（`/Users/<username>`）与任何 API Key / Token。
     - **外链与清单解耦**：字体由 `install_auto.py` 通过 Google Drive 公开共享源（带 SHA-256 校验）自动拉取；第三方插件通过 `suite-manifest.json` 声明官方 ID。
3. **固定排除的个人隐私与强绑定项**：
   - 私人稿件与项目文件、个人特调私有提示词、`chuanban-blog-studio`（强绑个人博客发布管线）、`idea-collector`（强绑私人 Notion 库）。
