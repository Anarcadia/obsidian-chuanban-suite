const { Plugin, PluginSettingTab, Setting } = require('obsidian');

const NATIVE_HOVER_DELAY_MS = 300;
const DEFAULT_SETTINGS = {
  hoverDelayMs: 650,
};

class ChuanbanHoverDelaySettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: '悬浮预览卡片延迟设置' });

    const descEl = containerEl.createEl('p', {
      text: `Obsidian 原生鼠标悬停弹出预览卡片的固定延迟为 ${NATIVE_HOVER_DELAY_MS} ms。增大此值可让悬停浮现更从容，减少鼠标划过文件列表时的误触。`,
    });
    descEl.style.color = 'var(--text-muted)';
    descEl.style.fontSize = '0.9em';

    const statusSetting = new Setting(containerEl)
      .setName('悬停弹出延迟（毫秒）')
      .setDesc(this.formatDesc(this.plugin.settings.hoverDelayMs))
      .addSlider((slider) => {
        slider
          .setLimits(300, 1500, 50)
          .setValue(this.plugin.settings.hoverDelayMs)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.hoverDelayMs = value;
            statusSetting.setDesc(this.formatDesc(value));
            await this.plugin.saveSettings();
          });
      })
      .addExtraButton((btn) => {
        btn
          .setIcon('reset')
          .setTooltip('恢复推荐默认值 (650 ms)')
          .onClick(async () => {
            this.plugin.settings.hoverDelayMs = DEFAULT_SETTINGS.hoverDelayMs;
            await this.plugin.saveSettings();
            this.display();
          });
      });
  }

  formatDesc(totalMs) {
    const extra = Math.max(0, totalMs - NATIVE_HOVER_DELAY_MS);
    const ratio = (totalMs / NATIVE_HOVER_DELAY_MS).toFixed(2);
    return `当前总延迟：${totalMs} ms（原生 ${NATIVE_HOVER_DELAY_MS} ms + 额外延迟 ${extra} ms，约为原速度的 ${ratio} 倍慢）`;
  }
}

module.exports = class ChuanbanHoverDelayPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this._pending = null;
    this._patchedInstance = null;
    this._origOnLinkHover = null;

    this.addSettingTab(new ChuanbanHoverDelaySettingTab(this.app, this));

    this.patchPagePreview();
    this.app.workspace.onLayoutReady(() => {
      this.patchPagePreview();
    });
  }

  onunload() {
    this.clearPending();
    this.unpatchPagePreview();
  }

  async loadSettings() {
    const loaded = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded || {});
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async onExternalSettingsChange() {
    await this.loadSettings();
  }

  getExtraDelayMs() {
    const total = Number(this.settings?.hoverDelayMs);
    if (!Number.isFinite(total)) return DEFAULT_SETTINGS.hoverDelayMs - NATIVE_HOVER_DELAY_MS;
    return Math.max(0, total - NATIVE_HOVER_DELAY_MS);
  }

  clearPending() {
    if (!this._pending) return;
    const { timer, cleanup } = this._pending;
    if (timer) window.clearTimeout(timer);
    if (cleanup) cleanup();
    this._pending = null;
  }

  patchPagePreview() {
    const internalPlugins = this.app?.internalPlugins;
    const pp = internalPlugins && typeof internalPlugins.getPluginById === 'function'
      ? internalPlugins.getPluginById('page-preview')
      : null;
    const instance = pp?.instance;
    if (!instance || typeof instance.onLinkHover !== 'function') return;

    // 已经挂载过则跳过，避免重复包裹
    if (this._patchedInstance === instance && instance.onLinkHover.__chuanbanHoverDelayPatched) {
      return;
    }

    // 若原实例已变更，先卸载旧钩子
    if (this._patchedInstance && this._patchedInstance !== instance) {
      this.unpatchPagePreview();
    }

    const orig = instance.onLinkHover;
    const plugin = this;

    const wrapped = function (hoverParent, targetEl, linktext, sourcePath, state) {
      const extraDelay = plugin.getExtraDelayMs();
      if (extraDelay <= 0 || !targetEl || typeof targetEl.addEventListener !== 'function') {
        return orig.call(this, hoverParent, targetEl, linktext, sourcePath, state);
      }

      // 若同一目标已经打开预览卡片，遵循原生去重逻辑
      const existing = hoverParent?.hoverPopover;
      if (existing && existing.state !== 3 && existing.targetEl === targetEl) {
        return;
      }

      // 若同一目标已经在倒计时中，不重复重置
      if (plugin._pending && plugin._pending.targetEl === targetEl) {
        return;
      }

      plugin.clearPending();

      const doc = targetEl.ownerDocument;
      const win = doc?.defaultView || window;
      const cancel = () => plugin.clearPending();

      const events = ['mouseleave', 'mousedown', 'pointerdown', 'dragstart', 'click'];
      for (const evt of events) {
        targetEl.addEventListener(evt, cancel, { once: true });
      }
      if (win) {
        win.addEventListener('blur', cancel, { once: true });
      }

      const cleanup = () => {
        for (const evt of events) {
          targetEl.removeEventListener(evt, cancel);
        }
        if (win) {
          win.removeEventListener('blur', cancel);
        }
      };

      const self = this;
      const timer = win.setTimeout(() => {
        plugin._pending = null;
        cleanup();

        if (!targetEl.isConnected) return;
        if (doc && doc.hasFocus() && typeof targetEl.matches === 'function' && !targetEl.matches(':hover')) {
          return;
        }

        orig.call(self, hoverParent, targetEl, linktext, sourcePath, state);
      }, extraDelay);

      plugin._pending = { targetEl, timer, cleanup };
    };

    wrapped.__chuanbanHoverDelayPatched = true;
    this._patchedInstance = instance;
    this._origOnLinkHover = orig;
    instance.onLinkHover = wrapped;
  }

  unpatchPagePreview() {
    if (this._patchedInstance && this._origOnLinkHover) {
      if (this._patchedInstance.onLinkHover?.__chuanbanHoverDelayPatched) {
        this._patchedInstance.onLinkHover = this._origOnLinkHover;
      }
    }
    this._patchedInstance = null;
    this._origOnLinkHover = null;
  }
};
