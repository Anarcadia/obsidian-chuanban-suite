# obsidian-chuanban-suite — 船板个人 Obsidian 综合工作台（全功能复刻版 v2.0.0）

一键复刻船板自用 **Obsidian + 外置 AI Agent** 综合写作与知识管理工作流环境的全功能套件。

> **最快上手方式**：打开同目录 [`【必读】给AI助手看的零门槛一键安装引导（AGENT_INSTALL_GUIDE）.md`](【必读】给AI助手看的零门槛一键安装引导（AGENT_INSTALL_GUIDE）.md)，复制里面的口令发给你的本地 AI 助手（Claude Code / Codex / Antigravity / Cursor），将通过 [`install_auto.py`](install_auto.py) 自动完成字体拉取、三套皮肤预装、插件与代码片段部署及无损配置合并。

---

## 整体架构定位：1 个综合完全版 + 3 个独立公开皮肤

本体系平行维护两类产物：

1. **综合工作台完全版（本仓库 `obsidian-chuanban-suite`）**
   - 目标是在新设备上**一键完整复刻工作流环境**。默认整合除个人隐私项（私人书稿、私有提示词、API 密钥与个人站点专用发布插件）之外的全套皮肤、自研插件、代码片段、推荐环境配置与外置 Agent 协作骨架。
   - **私域/网盘离线全量包**（主分发）：额外内嵌完整离线字体包（`fonts/`）与 11 个常用第三方伴生插件离线目录（`vendor-plugins/`，已脱敏剥离 `data.json`），零外网依赖开箱即用。
   - **GitHub 合规辅助版**（本公开仓）：追踪全部满血皮肤、4 个自研开源插件、7 个 CSS 片段、配置模板与自动化安装引擎；专有/大体积字体由 `install_auto.py` 从公开字体共享库按 SHA-256 校验自动拉取，第三方伴生插件在 [`suite-manifest.json`](suite-manifest.json) 中按官方 ID 清单声明。
2. **三个独立解耦的公开发布版皮肤**（纯单文件 CSS 主题，零插件/专有字体依赖，优先满足 Obsidian 官方社区商店合规标准）：
   - **`chuanban-notionlikeHC`**（Notion 浅色/暗色黑白高对比）：[`Anarcadia/chuanban-notionlikeHC`](https://github.com/Anarcadia/chuanban-notionlikeHC)
   - **`chuanban-green`**（松绿记事本 · 暖调纸媒新粗野主义，已上架官方商店）：[`Anarcadia/chuanban-highcontrast-green`](https://github.com/Anarcadia/chuanban-highcontrast-green)
   - **`chuanban`**（暖白象牙与燕麦长文写作主题，已上架官方商店）：[`Anarcadia/obsidian-chuanban-theme`](https://github.com/Anarcadia/obsidian-chuanban-theme)

---

## 目录结构与内置清单

```text
obsidian-chuanban-suite/
├── suite-manifest.json                 # 声明式物料总表（皮肤 / 插件 / 字体 / 排除项）
├── install_auto.py                     # 跨平台 (macOS/Win/Linux) 字体拉取 + Vault 自动发现与无损合并安装器
├── install.sh                          # macOS/Linux Shell 包装脚本
├── 【必读】给AI助手看的零门槛一键安装引导（AGENT_INSTALL_GUIDE）.md
├── themes/                             # 3 套满血完全版皮肤（含专享字体栈与自研底栏插件联动）
│   ├── Notion-HC/                      # v0.3.5（默认激活，支持 --theme 切换）
│   ├── chuanban-green/                 # v1.1.1（松绿记事本）
│   └── chuanban/                       # v1.0.5（暖白象牙书卷风）
├── plugins/                            # 4 个自研通用 UI 插件
│   ├── chuanban-preset-switcher/       # 左侧书本按钮/命令面板一键切换「现代黑体 ⇄ 书卷衬线宋体」
│   ├── chuanban-hover-delay/           # 侧栏悬停预览防误触延迟控制
│   ├── chuanban-view-mode-bar/         # 底栏常驻「阅读 / 实时预览 / 源码」三模式平行切换条
│   └── chuanban-cn-word-count/         # 对标中文 Word 口径的纯正文字数常驻与明细浮层
├── snippets/                           # 7 个配套 CSS 代码片段（书卷衬线、四大写作分区、Bases 卡片、底栏右侧停靠等）
├── config/                             # 脱敏环境配置模板（悬停预览、核心插件、Claudian CLI 注入模板）
├── agent-workspace/                    # 外置 CLI Agent + 内嵌 Claudian 协同骨架说明
└── scripts/check_compliance.py         # GitHub 合规与隐私防泄漏自检脚本
```

### 字体共享源说明

- **字体公开共享目录**：[Google Drive 字体库](https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC)（含更纱黑体 `Sarasa`、书卷与界面西文衬线/无衬线/等宽字体及 Windows 中文衬线回退字体）。
- 运行 `python3 install_auto.py` 时会自动检测系统字库，若本地 `fonts/` 已预置离线字体则优先本地安装，否则自动从上述共享源下载并完成 SHA-256 校验与系统字库注册。

---

## 快速安装命令

```bash
# 自动发现当前打开的 Obsidian 库，部署全套 3 主题 + 4 自研插件 + 片段（默认激活 Notion-HC）
python3 install_auto.py

# 指定初始激活主题（三套均会预装，随时可在设置中切换）
python3 install_auto.py --theme chuanban-green
python3 install_auto.py --theme chuanban

# 仅预览检测本机发现的 Obsidian 库或执行模拟试跑
python3 install_auto.py --list
python3 install_auto.py --dry-run
```

---

## License

[MIT License](LICENSE) © 2026 chuanban ([Anarcadia](https://github.com/Anarcadia))
