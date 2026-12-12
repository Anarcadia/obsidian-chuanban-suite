# External Agent & Workspace Skeleton（外置 Agent 协同骨架说明）

本综合工作台原生围绕 **「纯文本 Markdown 权威源 + Obsidian 内嵌 Claudian 面板 + 外部 CLI Agent（Claude Code / Codex / Antigravity）」** 协同设计：

## 1. 内嵌与外置 Agent 接入方式

- **Obsidian 内嵌面板（`realclaudian`）**：
  - 安装器可根据 `config/claudian-settings.template.json` 自动探测并注入本机 `claude` 或 `codex` 可执行文件路径，右侧边栏常驻对话，底部状态栏自动停靠在右侧边栏正下方不遮挡输入框。
- **工作区级规则与技能目录规范**：
  - Vault 根目录统一使用全大写 `AGENTS.md` 定义当前知识库/创作库的目录职责与读写边界。
  - 通用辅助 Skill 统一放置于 `<Vault>/.agents/skills/<skill-name>/SKILL.md`（例如创作工作台的导览 `desk-onboard`、冷备份巡检 `desk-warden`、大纲讨论 `plot-chat`、行间 `【】` 完形填空 `co-writer`、资料检索 `story-scout` 等）。

## 2. 隐私与个人资产隔离约定

- 本公开/通用骨架**不包含**任何个人书稿、私人笔记、API 密钥、个人 Notion 数据库绑定技能或私人定制提示词。
- 使用者可在部署完本工作台底座（皮肤 + 插件 + 字体 + 基础配置）后，在自己的 Vault 内按需放入个人的 `AGENTS.md` 与专属 `.agents/skills/`。
