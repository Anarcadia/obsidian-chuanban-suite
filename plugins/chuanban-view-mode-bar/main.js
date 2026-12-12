'use strict';

const { Plugin, MarkdownView, setIcon } = require('obsidian');

const MODES = [
  {
    id: 'preview',
    label: '阅读视图',
    icon: 'book-open',
    matches: (state) => state?.mode === 'preview',
    apply: (state) => ({ ...state, mode: 'preview' }),
  },
  {
    id: 'live-preview',
    label: '实时预览',
    icon: 'edit-3',
    matches: (state) => state?.mode !== 'preview' && !state?.source,
    apply: (state) => ({ ...state, mode: 'source', source: false }),
  },
  {
    id: 'source',
    label: '源码模式',
    icon: 'code-2',
    matches: (state) => state?.mode !== 'preview' && Boolean(state?.source),
    apply: (state) => ({ ...state, mode: 'source', source: true }),
  },
];

class ChuanbanViewModeBarPlugin extends Plugin {
  onload() {
    this.lastMarkdownLeaf = null;
    this.buttons = new Map();

    document.body.classList.add('chuanban-view-mode-bar-enabled');

    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass('chuanban-view-mode-bar');
    this.statusEl.setAttribute('role', 'group');
    this.statusEl.setAttribute('aria-label', 'Markdown 视图模式切换');

    for (const mode of MODES) {
      const btn = this.statusEl.createEl('button', {
        cls: 'chuanban-view-mode-btn',
        attr: {
          type: 'button',
          'aria-label': mode.label,
          'aria-pressed': 'false',
          'data-mode': mode.id,
        },
      });
      setIcon(btn, mode.icon);
      btn.addEventListener('click', (evt) => {
        evt.preventDefault();
        evt.stopPropagation();
        this.switchMode(mode);
      });
      this.buttons.set(mode.id, btn);
    }

    this.registerEvent(
      this.app.workspace.on('active-leaf-change', (leaf) => {
        if (leaf && leaf.view instanceof MarkdownView && this.isRootLeaf(leaf)) {
          this.lastMarkdownLeaf = leaf;
        }
        this.refresh();
      })
    );

    this.registerEvent(
      this.app.workspace.on('layout-change', () => {
        this.refresh();
      })
    );

    this.registerEvent(
      this.app.workspace.on('file-open', () => {
        this.refresh();
      })
    );

    this.app.workspace.onLayoutReady(() => {
      this.refresh();
    });
    this.refresh();
  }

  onunload() {
    document.body.classList.remove('chuanban-view-mode-bar-enabled');
    this.buttons?.clear();
    this.lastMarkdownLeaf = null;
  }

  isRootLeaf(leaf) {
    if (!leaf) return false;
    return leaf.getRoot?.() === this.app.workspace.rootSplit;
  }

  isLeafVisibleMarkdown(leaf) {
    if (!leaf || !(leaf.view instanceof MarkdownView)) return false;
    if (!this.isRootLeaf(leaf)) return false;
    if (!leaf.containerEl || leaf.containerEl.offsetParent === null) return false;
    return true;
  }

  getTargetMarkdownLeaf() {
    const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (this.isLeafVisibleMarkdown(activeView?.leaf)) {
      this.lastMarkdownLeaf = activeView.leaf;
      return activeView.leaf;
    }

    if (this.isLeafVisibleMarkdown(this.lastMarkdownLeaf)) {
      return this.lastMarkdownLeaf;
    }

    const recentRoot = this.app.workspace.getMostRecentLeaf(this.app.workspace.rootSplit);
    if (this.isLeafVisibleMarkdown(recentRoot)) {
      this.lastMarkdownLeaf = recentRoot;
      return recentRoot;
    }

    let fallback = null;
    this.app.workspace.iterateRootLeaves((leaf) => {
      if (!fallback && this.isLeafVisibleMarkdown(leaf)) {
        fallback = leaf;
      }
    });
    if (fallback) {
      this.lastMarkdownLeaf = fallback;
    }
    return fallback;
  }

  async switchMode(mode) {
    const leaf = this.getTargetMarkdownLeaf();
    if (!leaf) return;

    const currentViewState = leaf.getViewState();
    const nextInnerState = mode.apply(currentViewState.state || {});
    await leaf.setViewState(
      {
        ...currentViewState,
        state: nextInnerState,
      },
      { focus: false }
    );
    this.refresh();
  }

  refresh() {
    if (!this.statusEl) return;
    const leaf = this.getTargetMarkdownLeaf();
    if (!leaf) {
      this.statusEl.addClass('is-hidden');
      return;
    }

    this.statusEl.removeClass('is-hidden');
    const state = leaf.getViewState()?.state || {};

    for (const mode of MODES) {
      const btn = this.buttons.get(mode.id);
      if (!btn) continue;
      const active = mode.matches(state);
      btn.toggleClass('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }
}

module.exports = ChuanbanViewModeBarPlugin;
