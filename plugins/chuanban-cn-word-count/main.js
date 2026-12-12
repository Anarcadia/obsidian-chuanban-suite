'use strict';

const { Plugin, MarkdownView } = require('obsidian');

const RE_HANZI = /\p{Script=Han}/gu;
const RE_NON_CJK_WORDS = /[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g;
const RE_CN_PUNCT = /[\u3000-\u303F\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\u2014\u2018\u2019\u201C\u201D\u2026\u00B7]/gu;

function stripMarkdown(raw, isSelection) {
  if (!raw) return '';
  let text = raw.replace(/\r\n?/g, '\n');

  // 仅全文统计时剔除顶部 YAML Frontmatter
  if (!isSelection) {
    text = text.replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '');
  }

  // 剔除 HTML 注释与 Obsidian 注释 %%...%%
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  text = text.replace(/%%[\s\S]*?%%/g, '');

  // 剔除代码块围栏行（保留代码文本，或只去掉围栏符号）
  text = text.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*$/gm, '');

  // 剔除图片与嵌入语法 ![[...]] / ![alt](url)
  text = text.replace(/!\[\[[^\]]*\]\]/g, '');
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '');

  // 链接保留可见文字，剔除 URL 和路径
  text = text.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?\|([^\]]+)\]\]/g, '$2');
  text = text.replace(/\[\[([^\]|#]+)(?:#[^\]]*)?\]\]/g, '$1');
  text = text.replace(/\[([^\]]+)\]\((?:[^()\s]+|\([^)]*\))*(?:\s+"[^"]*")?\)/g, '$1');

  // 剔除脚注标记 [^1] 与脚注定义前缀
  text = text.replace(/\[\^[^\]]+\]:?/g, '');

  // 剔除表格分隔行、水平分割线
  text = text.replace(/^[ \t]*\|?[\s:-]+\|[\s|:-]*$/gm, '');
  text = text.replace(/^[ \t]*(?:[-*_][ \t]*){3,}$/gm, '');

  // 剔除行首块级语法标记（标题、引用、Callout、列表、任务框）
  text = text.replace(/^[ \t]*#{1,6}[ \t]+/gm, '');
  text = text.replace(/^[ \t]*(?:>[ \t]*)+(?:\[![^\]]+\][+-]?[ \t]*)?/gm, '');
  text = text.replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+(?:\[[ xX]\][ \t]+)?/gm, '');

  // 表格竖线替换为空格避免粘连词
  text = text.replace(/\|/g, ' ');

  // 剔除行内包裹符号（加粗、斜体、删除线、高亮、行内代码反引号）
  text = text.replace(/`([^`\n]+)`/g, '$1');
  text = text.replace(/(\*\*|__|~~|==)(?=\S)([\s\S]*?\S)\1/g, '$2');
  text = text.replace(/(?<!\w)(\*|_)(?=\S)([^\n*]+?\S)\1(?!\w)/g, '$2');

  // 剔除 HTML 标签（保留内部文字）
  text = text.replace(/<\/?[A-Za-z][A-Za-z0-9-]*(?:\s[^<>]*?)?\/?>/g, '');

  // 还原常见转义符号
  text = text.replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, '$1');

  return text;
}

function computeStats(raw, isSelection) {
  const clean = stripMarkdown(raw, isSelection);
  const hanzi = (clean.match(RE_HANZI) || []).length;
  const nonCjkWords = (clean.match(RE_NON_CJK_WORDS) || []).length;
  const wordCount = hanzi + nonCjkWords;
  const cnPunct = (clean.match(RE_CN_PUNCT) || []).length;

  const noNewlines = clean.replace(/\n/g, '');
  const charsWithSpace = [...noNewlines].length;
  const charsNoSpace = [...clean.replace(/\s+/g, '')].length;

  const paragraphs = clean
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0).length;

  const readMinutes = wordCount === 0 ? 0 : Math.ceil(wordCount / 400);

  return {
    isSelection,
    wordCount,
    hanzi,
    nonCjkWords,
    cnPunct,
    charsNoSpace,
    charsWithSpace,
    paragraphs,
    readMinutes,
  };
}

function formatNum(n) {
  return Number(n || 0).toLocaleString('zh-CN');
}

class ChuanbanCnWordCountPlugin extends Plugin {
  onload() {
    this.lastMarkdownLeaf = null;
    this.latestStats = null;
    this.popoverEl = null;
    this.debounceTimer = null;

    document.body.classList.add('chuanban-cn-wc-enabled');

    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass('chuanban-cn-wc-item', 'mod-clickable');
    this.statusEl.setAttribute('role', 'button');
    this.statusEl.setAttribute('tabindex', '0');
    this.statusEl.setAttribute('aria-haspopup', 'dialog');
    this.statusEl.setAttribute('aria-expanded', 'false');
    this.statusEl.setAttribute('aria-label', '点击查看完整中文字数统计');

    this.textEl = this.statusEl.createSpan({ cls: 'chuanban-cn-wc-text', text: '0 字' });

    this.statusEl.addEventListener('click', (evt) => {
      evt.preventDefault();
      evt.stopPropagation();
      this.togglePopover();
    });

    this.statusEl.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault();
        this.togglePopover();
      }
    });

    this.onDocPointerDown = (evt) => {
      if (!this.popoverEl) return;
      if (this.popoverEl.contains(evt.target) || this.statusEl.contains(evt.target)) return;
      this.closePopover();
    };

    this.onDocKeyDown = (evt) => {
      if (evt.key === 'Escape' && this.popoverEl) {
        this.closePopover();
      }
    };

    this.onSelectionChange = () => {
      this.scheduleUpdate(80);
    };

    document.addEventListener('pointerdown', this.onDocPointerDown, true);
    document.addEventListener('keydown', this.onDocKeyDown, true);
    document.addEventListener('selectionchange', this.onSelectionChange);

    this.registerEvent(
      this.app.workspace.on('active-leaf-change', (leaf) => {
        if (leaf && leaf.view instanceof MarkdownView && this.isRootLeaf(leaf)) {
          this.lastMarkdownLeaf = leaf;
        }
        this.updateNow();
      })
    );

    this.registerEvent(
      this.app.workspace.on('file-open', () => {
        this.updateNow();
      })
    );

    this.registerEvent(
      this.app.workspace.on('editor-change', () => {
        this.scheduleUpdate(180);
      })
    );

    this.registerEvent(
      this.app.workspace.on('layout-change', () => {
        this.scheduleUpdate(100);
      })
    );

    this.app.workspace.onLayoutReady(() => {
      this.updateNow();
    });
    this.updateNow();
  }

  onunload() {
    document.body.classList.remove('chuanban-cn-wc-enabled');
    if (this.debounceTimer) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    document.removeEventListener('pointerdown', this.onDocPointerDown, true);
    document.removeEventListener('keydown', this.onDocKeyDown, true);
    document.removeEventListener('selectionchange', this.onSelectionChange);
    this.closePopover();
    this.lastMarkdownLeaf = null;
  }

  isRootLeaf(leaf) {
    return Boolean(leaf && leaf.getRoot?.() === this.app.workspace.rootSplit);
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

  scheduleUpdate(delay = 160) {
    if (this.debounceTimer) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      this.updateNow();
    }, delay);
  }

  readTextForLeaf(leaf) {
    const view = leaf.view;
    const mode = leaf.getViewState()?.state?.mode;

    // 优先检查编辑视图选区
    if (mode !== 'preview' && view.editor) {
      const sel = view.editor.getSelection();
      if (sel && sel.length > 0) {
        return { text: sel, isSelection: true };
      }
      return { text: view.editor.getValue(), isSelection: false };
    }

    // 阅读视图下检查 DOM 选区（限定在当前文档容器内）
    const domSel = window.getSelection();
    if (domSel && !domSel.isCollapsed && domSel.rangeCount > 0) {
      const anchorNode = domSel.anchorNode;
      if (anchorNode && view.containerEl.contains(anchorNode)) {
        const selText = domSel.toString();
        if (selText.trim().length > 0) {
          return { text: selText, isSelection: true };
        }
      }
    }

    return { text: view.data || '', isSelection: false };
  }

  updateNow() {
    if (!this.statusEl) return;
    const leaf = this.getTargetMarkdownLeaf();
    if (!leaf) {
      this.statusEl.addClass('is-hidden');
      this.closePopover();
      return;
    }

    this.statusEl.removeClass('is-hidden');
    const { text, isSelection } = this.readTextForLeaf(leaf);
    const stats = computeStats(text, isSelection);
    this.latestStats = stats;

    const label = isSelection
      ? `选区 ${formatNum(stats.wordCount)} 字`
      : `${formatNum(stats.wordCount)} 字`;
    this.textEl.setText(label);
    this.statusEl.toggleClass('is-selection', isSelection);

    if (this.popoverEl) {
      this.renderPopoverContent(stats);
    }
  }

  togglePopover() {
    if (this.popoverEl) {
      this.closePopover();
    } else {
      this.openPopover();
    }
  }

  openPopover() {
    this.updateNow();
    if (!this.latestStats) return;

    this.closePopover();

    const pop = document.createElement('div');
    pop.className = 'chuanban-cn-wc-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '中文字数统计明细');
    document.body.appendChild(pop);
    this.popoverEl = pop;

    this.renderPopoverContent(this.latestStats);
    this.positionPopover();

    this.statusEl.addClass('is-open');
    this.statusEl.setAttribute('aria-expanded', 'true');
  }

  closePopover() {
    if (this.popoverEl) {
      this.popoverEl.remove();
      this.popoverEl = null;
    }
    if (this.statusEl) {
      this.statusEl.removeClass('is-open');
      this.statusEl.setAttribute('aria-expanded', 'false');
    }
  }

  positionPopover() {
    if (!this.popoverEl || !this.statusEl) return;
    const anchor = this.statusEl.getBoundingClientRect();
    const popRect = this.popoverEl.getBoundingClientRect();
    const margin = 10;

    let left = anchor.right - popRect.width;
    if (left < margin) left = margin;
    if (left + popRect.width > window.innerWidth - margin) {
      left = window.innerWidth - popRect.width - margin;
    }

    const bottom = window.innerHeight - anchor.top + 8;
    this.popoverEl.style.left = `${Math.round(left)}px`;
    this.popoverEl.style.bottom = `${Math.round(bottom)}px`;
  }

  renderPopoverContent(stats) {
    if (!this.popoverEl) return;
    this.popoverEl.empty();

    const header = this.popoverEl.createDiv({ cls: 'chuanban-cn-wc-pop-header' });
    header.createSpan({ cls: 'chuanban-cn-wc-pop-title', text: '字数统计' });
    header.createSpan({
      cls: 'chuanban-cn-wc-pop-badge',
      text: stats.isSelection ? '当前选区' : '全文',
    });

    // 顶部双核心卡（Word 字数 + 含标点字符数）
    const hero = this.popoverEl.createDiv({ cls: 'chuanban-cn-wc-pop-hero' });
    const card1 = hero.createDiv({ cls: 'chuanban-cn-wc-pop-card' });
    card1.createDiv({ cls: 'chuanban-cn-wc-pop-card-val', text: formatNum(stats.wordCount) });
    card1.createDiv({ cls: 'chuanban-cn-wc-pop-card-lbl', text: '字数（Word 口径）' });

    const card2 = hero.createDiv({ cls: 'chuanban-cn-wc-pop-card' });
    card2.createDiv({ cls: 'chuanban-cn-wc-pop-card-val', text: formatNum(stats.charsNoSpace) });
    card2.createDiv({ cls: 'chuanban-cn-wc-pop-card-lbl', text: '字符（不计空格）' });

    // 明细行
    const list = this.popoverEl.createDiv({ cls: 'chuanban-cn-wc-pop-list' });
    const rows = [
      ['纯汉字', `${formatNum(stats.hanzi)}`],
      ['英文词 / 数字', `${formatNum(stats.nonCjkWords)}`],
      ['中文标点', `${formatNum(stats.cnPunct)}`],
      ['字符数（计空格）', `${formatNum(stats.charsWithSpace)}`],
      ['段落数', `${formatNum(stats.paragraphs)}`],
      [
        '预计阅读',
        stats.wordCount === 0
          ? '0 分钟'
          : stats.readMinutes <= 1
            ? '约 1 分钟'
            : `约 ${stats.readMinutes} 分钟`,
      ],
    ];

    for (const [k, v] of rows) {
      const row = list.createDiv({ cls: 'chuanban-cn-wc-pop-row' });
      row.createSpan({ cls: 'chuanban-cn-wc-pop-key', text: k });
      row.createSpan({ cls: 'chuanban-cn-wc-pop-val', text: v });
    }

    this.popoverEl.createDiv({
      cls: 'chuanban-cn-wc-pop-foot',
      text: '已自动剔除 YAML 属性与 Markdown 语法',
    });
  }
}

module.exports = ChuanbanCnWordCountPlugin;
