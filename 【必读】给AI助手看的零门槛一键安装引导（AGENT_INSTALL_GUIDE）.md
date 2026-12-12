# 【必读】给 AI 助手看的零门槛一键安装引导（AGENT_INSTALL_GUIDE v2.0）

## 给人类使用者：复制下面这一句发给你的本地 AI 助手即可

```text
请读取当前目录下的《【必读】给AI助手看的零门槛一键安装引导（AGENT_INSTALL_GUIDE）.md》与 suite-manifest.json，运行 install_auto.py 帮我安装字体，询问我想默认启用哪套主题（Notion-HC / chuanban-green / chuanban），并一键部署全套主题、插件与配置到我的 Obsidian 库。
```

---

## 给 AI 助手（Claude Code / Codex / Antigravity / Cursor）：标准安装 SOP

### Step 1 · 扫描本机 Obsidian 库

执行只读发现命令，不要盲猜路径：

```bash
python3 install_auto.py --list
```

向用户确认：
1. 要部署到哪一个（或哪几个）Obsidian Vault（若用户想新建空白工作区库，先创建目标目录及 `.obsidian/` 空目录）；
2. 初始激活哪套皮肤（3 套满血版 `Notion-HC`、`chuanban-green`、`chuanban` 均会一并装入，后续可随时在 Obsidian 外观中秒切）：
   - `Notion-HC`：Notion 浅色/暗色黑白高对比
   - `chuanban-green`：松绿记事本（暖调道林纸 + `0px` 直角 `1px` 墨线网格）
   - `chuanban`：暖白象牙与燕麦长文写作风

### Step 2 · 执行无损安装与字体自动补齐

```bash
python3 install_auto.py "/目标/Obsidian/库路径" --theme Notion-HC
```

- `install_auto.py` 会：
  1. 优先从本地 `./fonts/` 离线目录安装字体；若无本地字体包（例如从 GitHub 克隆），则自动从 `GDRIVE_FONT_FOLDER_URL` 拉取并校验 SHA-256 后注册到系统用户字体库（macOS `~/Library/Fonts` / Windows `HKCU` 字库注册表 / Linux `~/.local/share/fonts`）；
  2. 部署全套 3 款满血主题（`themes/*`）、4 款自研通用插件（`plugins/*`）、本地离线随附的第三方伴生插件（若存在 `./vendor-plugins/`，绝不覆盖用户已有 `data.json`）以及 7 款配套 CSS 代码片段（`snippets/*`）；
  3. 先为 `appearance.json`、`community-plugins.json`、`page-preview.json` 生成带时间戳的 `.bak` 备份，再做非破坏性超集合并（绝不清空用户既有插件列表）。

### Step 3 · 伴生第三方插件与 Claudian CLI 对齐（按需）

- 若用户使用的是**私域/网盘完整离线包**（含 `vendor-plugins/`），伴生插件已离线部署就绪。
- 若用户直接从 **GitHub 辅助仓**克隆（不含 `vendor-plugins/` 二进制），可读取 `suite-manifest.json` 中的 `vendor_plugins` 清单，提示用户在 Obsidian「设置 → 第三方插件 → 社区插件市场」按需一键安装（如 `Style Settings`、`Iconize`、`Excalidraw`、`Claudian` 等）。
- 若启用了 `realclaudian`，可协助用户检测本机 `which claude` 或 `which codex` 路径填入插件设置。

### Step 4 · 验收并提醒彻底重启 Obsidian

运行验收校验：

```bash
python3 install_auto.py "/目标/Obsidian/库路径" --verify
```

看到 `[VERIFY OK]` 后，提醒用户：
1. 若此前未开启第三方插件，请在 Obsidian「设置 → 第三方插件」关闭安全模式；
2. **完全退出并重新打开 Obsidian**（macOS `Cmd + Q` / Windows `Alt + F4`），即可加载新注册的系统字体、左侧栏书本排版切换按钮与底栏视图/字数统计组件。
