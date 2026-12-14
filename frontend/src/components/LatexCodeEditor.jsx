import React, { forwardRef, useMemo, useRef, useState, useCallback, useEffect } from 'react';
import {
  CATEGORY_LABELS,
  DEFAULT_SHORTCUT_MAP,
  applyCompletionItem,
  applyCompletionWithWrappedSelection,
  applyDfrac,
  applyDisplayMath,
  applyEnvironmentShortcut,
  applyInlineMath,
  applyPendingWrapPairKey,
  applyWrapCommand,
  commentLines,
  deleteLines,
  duplicateLines,
  extractPreambleSymbols,
  findAdjacentTexField,
  getCompletionContext,
  getFilteredCompletions,
  handlePairBackspace,
  handlePairKey,
  handleSmartEnter,
  indentSelection,
  matchesShortcut,
  moveLines,
  toggleCommentLines,
  uncommentLines,
} from '../utils/texEditorLogic';
import './LatexCodeEditor.css';

const TAB_WIDTH = 4;
const LINE_HEIGHT_PX = 21;
const MAX_UNDO_HISTORY = 120;

const STRUCT_CMDS = new Set([
  'section', 'subsection', 'subsubsection', 'paragraph', 'chapter', 'part',
  'caulc', 'cauds', 'caukq', 'cautl',
  'choice', 'choiceTF', 'choiceTFt', 'haicot', 'boncot', 'motcot', 'bacot', 'shortans',
  'loigiai', 'immini', 'imminiL', 'item', 'itemch', 'Eitem', 'dapso', 'dapsoSA', 'dapsoTL',
  'Opensolutionfile', 'Closesolutionfile', 'inputans', 'inputansbox', 'indapan',
]);

const MATH_ENV_NAMES = new Set([
  'aligned', 'align', 'eqnarray', 'equation', 'cases', 'dcases', 'rcases',
  'matrix', 'pmatrix', 'bmatrix', 'vmatrix', 'array', 'gather', 'gathered', 'multline', 'split',
]);

const escapeHtml = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function countIndentCols(line) {
  let cols = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\t') {
      cols += TAB_WIDTH - (cols % TAB_WIDTH);
    } else if (line[i] === ' ') {
      cols += 1;
    } else {
      break;
    }
  }
  return cols;
}

const LINE_HTML_CACHE = new Map();
const MAX_LINE_CACHE = 4000;

function tokenizeLineToHtml(line, state) {
  const cacheKey = `${state.inMath ? 1 : 0}|${state.mathDelimiter || ''}|${state.mathEnv || ''}|${line}`;
  const cached = LINE_HTML_CACHE.get(cacheKey);
  if (cached) {
    state.inMath = cached.endInMath;
    state.mathDelimiter = cached.endDelim;
    state.mathEnv = cached.endEnv;
    return cached.html;
  }

  const parts = [];
  let i = 0;
  let plain = '';

  const flushPlain = (cls = null) => {
    if (!plain) return;
    const effectiveCls = cls || (state.inMath ? 'lce-tok-math-text' : null);
    const safe = escapeHtml(plain);
    parts.push(effectiveCls ? `<span class="${effectiveCls}">${safe}</span>` : safe);
    plain = '';
  };

  while (i < line.length) {
    const ch = line[i];

    if (ch === '%' && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push(`<span class="lce-tok-comment">${escapeHtml(line.slice(i))}</span>`);
      i = line.length;
      break;
    }

    if (line.startsWith('$$', i) && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push('<span class="lce-tok-math-delim">$$</span>');
      state.inMath = !state.inMath;
      state.mathDelimiter = state.inMath ? '$$' : null;
      i += 2;
      continue;
    }

    if (ch === '$' && (i === 0 || line[i - 1] !== '\\') && state.mathDelimiter !== '$$') {
      flushPlain();
      parts.push('<span class="lce-tok-math-delim">$</span>');
      state.inMath = !state.inMath;
      state.mathDelimiter = state.inMath ? '$' : null;
      i += 1;
      continue;
    }

    if ((line.startsWith('\\[', i) || line.startsWith('\\(', i)) && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push(`<span class="lce-tok-math-delim">${escapeHtml(line.slice(i, i + 2))}</span>`);
      state.inMath = true;
      state.mathDelimiter = line[i + 1] === '[' ? '\\[' : '\\(';
      i += 2;
      continue;
    }
    if ((line.startsWith('\\]', i) || line.startsWith('\\)', i)) && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push(`<span class="lce-tok-math-delim">${escapeHtml(line.slice(i, i + 2))}</span>`);
      state.inMath = false;
      state.mathDelimiter = null;
      i += 2;
      continue;
    }

    if (ch === '\\' && i + 1 < line.length && !/[a-zA-Z@]/.test(line[i + 1])) {
      flushPlain();
      const cls = state.inMath ? 'lce-tok-math-cmd' : 'lce-tok-cmd';
      parts.push(`<span class="${cls}">${escapeHtml(line.slice(i, i + 2))}</span>`);
      i += 2;
      continue;
    }

    if (ch === '\\' && (line.startsWith('\\begin', i) || line.startsWith('\\end', i))) {
      const m = line.slice(i).match(/^\\(begin|end)\b(\*?)/);
      if (m) {
        flushPlain();
        parts.push(`<span class="lce-tok-beginend">${escapeHtml(m[0])}</span>`);
        i += m[0].length;
        const envM = line.slice(i).match(/^(\s*\{)([^}]*)(\})/);
        if (envM) {
          parts.push(`<span class="lce-tok-brace">${escapeHtml(envM[1])}</span>`);
          parts.push(`<span class="lce-tok-envname">${escapeHtml(envM[2])}</span>`);
          parts.push(`<span class="lce-tok-brace">${escapeHtml(envM[3])}</span>`);
          const envName = envM[2].trim().replace(/\*$/, '');
          if (MATH_ENV_NAMES.has(envName)) {
            if (m[1] === 'begin') {
              state.inMath = true;
              state.mathEnv = envName;
            } else if (state.mathEnv === envName) {
              state.inMath = false;
              state.mathEnv = null;
            }
          }
          i += envM[0].length;
        }
        continue;
      }
    }

    if (ch === '\\') {
      const cmdMatch = line.slice(i).match(/^\\([a-zA-Z@]+|\d+[a-zA-Z]+)\*?/);
      if (cmdMatch) {
        flushPlain();
        const name = cmdMatch[1];
        let cls = state.inMath ? 'lce-tok-math-cmd' : 'lce-tok-cmd';
        if (name === 'True') cls = 'lce-tok-true';
        else if (STRUCT_CMDS.has(name)) cls = 'lce-tok-struct';
        parts.push(`<span class="${cls}">${escapeHtml(cmdMatch[0])}</span>`);
        i += cmdMatch[0].length;
        continue;
      }
    }

    if (ch === '{' || ch === '}' || ch === '[' || ch === ']') {
      flushPlain();
      parts.push(`<span class="lce-tok-brace">${ch}</span>`);
      i += 1;
      continue;
    }

    if (ch >= '0' && ch <= '9' && state.inMath && (i === 0 || !/[a-zA-Z]/.test(line[i - 1]))) {
      const numMatch = line.slice(i).match(/^\d+(?:\.\d+)?/);
      if (numMatch) {
        flushPlain();
        parts.push(`<span class="lce-tok-num">${numMatch[0]}</span>`);
        i += numMatch[0].length;
        continue;
      }
    }

    plain += ch;
    i += 1;
  }

  flushPlain();
  if (state.mathDelimiter === '$') {
    state.inMath = false;
    state.mathDelimiter = null;
  }

  const html = parts.length > 0 ? parts.join('') : '\u200B';
  if (LINE_HTML_CACHE.size >= MAX_LINE_CACHE) {
    LINE_HTML_CACHE.clear();
  }
  LINE_HTML_CACHE.set(cacheKey, {
    html,
    endInMath: state.inMath,
    endDelim: state.mathDelimiter,
    endEnv: state.mathEnv,
  });

  return html;
}

const LatexLineRow = React.memo(function LatexLineRow({ lineNum, html, indentCols, isActive }) {
  const guides = [];
  for (let col = 0; col < indentCols; col += TAB_WIDTH) {
    guides.push(
      <span
        key={col}
        className="lce-guide"
        style={{ left: `${col}ch` }}
      />
    );
  }

  return (
    <div className={`lce-line${isActive ? ' is-active' : ''}`}>
      <span className={`lce-ln${isActive ? ' is-active' : ''}`}>{lineNum}</span>
      {guides}
      <span dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
});

const LatexCodeEditor = forwardRef(function LatexCodeEditor(
  {
    value = '',
    onChange,
    placeholder = '',
    className = '',
    style = {},
    minHeight = '260px',
    maxHeight,
    readOnly = false,
    spellCheck = false,
    contextMode = 'exam',
    preambleText,
    onKeyDown,
    ...rest
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const internalRef = useRef(null);
  const backdropRef = useRef(null);
  const mirrorRef = useRef(null);
  const popupListRef = useRef(null);

  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [storedPreamble, setStoredPreamble] = useState(() => {
    try {
      return localStorage.getItem('app_teacher_latex_preamble') || '';
    } catch {
      return '';
    }
  });

  // IntelliSense & Pending-Wrap states
  const [compCtx, setCompCtx] = useState(null);
  const [compItems, setCompItems] = useState([]);
  const [compIndex, setCompIndex] = useState(0);
  const [compPos, setCompPos] = useState({ top: 36, left: 60 });
  const [pendingWrap, setPendingWrap] = useState(null);

  const tabStopsRef = useRef([]);
  const pendingWrapRef = useRef(null);
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const lastSnapAtRef = useRef(0);
  const lastTextRef = useRef(String(value ?? ''));
  const lastSelRef = useRef({ start: 0, end: 0 });

  const setPendingWrapState = useCallback((nextWrap) => {
    pendingWrapRef.current = nextWrap;
    setPendingWrap(nextWrap);
  }, []);

  const setRefs = useCallback(
    (node) => {
      internalRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const text = String(value ?? '');

  useEffect(() => {
    lastTextRef.current = text;
  }, [text]);

  useEffect(() => {
    const syncPreamble = () => {
      try {
        setStoredPreamble(localStorage.getItem('app_teacher_latex_preamble') || '');
      } catch {}
    };
    window.addEventListener('storage', syncPreamble);
    return () => window.removeEventListener('storage', syncPreamble);
  }, []);

  const effectivePreamble = preambleText !== undefined ? preambleText : storedPreamble;
  const preambleSymbols = useMemo(
    () => extractPreambleSymbols(effectivePreamble || ''),
    [effectivePreamble]
  );

  const parsedLines = useMemo(() => {
    const rawLines = text.split('\n');
    const indentCols = rawLines.map((l) => (l.trim() === '' ? -1 : countIndentCols(l)));

    for (let i = 0; i < rawLines.length; i++) {
      if (indentCols[i] === -1) {
        let prev = 0;
        for (let p = i - 1; p >= 0; p--) {
          if (indentCols[p] !== -1) { prev = indentCols[p]; break; }
        }
        let next = 0;
        for (let n = i + 1; n < rawLines.length; n++) {
          if (indentCols[n] !== -1) { next = indentCols[n]; break; }
        }
        indentCols[i] = Math.min(prev, next);
      }
    }

    const state = { inMath: false, mathDelimiter: null, mathEnv: null };
    return rawLines.map((line, idx) => ({
      indentCols: Math.max(0, indentCols[idx]),
      html: tokenizeLineToHtml(line, state),
    }));
  }, [text]);

  const gutterWidthPx = useMemo(() => {
    const digits = String(parsedLines.length).length;
    return Math.max(44, digits * 9 + 20);
  }, [parsedLines.length]);

  const syncScroll = useCallback(() => {
    if (internalRef.current && backdropRef.current) {
      backdropRef.current.scrollTop = internalRef.current.scrollTop;
      backdropRef.current.scrollLeft = internalRef.current.scrollLeft;
    }
  }, []);

  const updateActiveLineFromCursor = useCallback(() => {
    const ta = internalRef.current;
    if (!ta) return;
    const caret = ta.selectionStart || 0;
    lastSelRef.current = { start: caret, end: ta.selectionEnd || caret };
    const before = (ta.value || '').slice(0, caret);
    let lineCount = 0;
    for (let i = 0; i < before.length; i++) {
      if (before[i] === '\n') lineCount++;
    }
    setActiveLineIdx((prev) => (prev === lineCount ? prev : lineCount));
    syncScroll();
  }, [syncScroll]);

  useEffect(() => {
    syncScroll();
  }, [text, syncScroll]);

  const pushUndoSnapshot = useCallback((snapText, selStart, selEnd, immediate = false) => {
    const stack = undoStackRef.current;
    const top = stack[stack.length - 1];
    if (top && top.text === snapText) return;
    const now = Date.now();
    if (!immediate && now - lastSnapAtRef.current < 550 && stack.length > 0) return;
    lastSnapAtRef.current = now;
    stack.push({ text: snapText, selStart, selEnd });
    if (stack.length > MAX_UNDO_HISTORY) stack.shift();
    redoStackRef.current = [];
  }, []);

  const measureCaretCoords = useCallback((ta, sourceText, cursorOffset) => {
    const mirror = mirrorRef.current;
    if (!mirror || !ta) {
      return { top: 36, left: gutterWidthPx + 14 };
    }
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.textContent = '';
    const beforeNode = document.createTextNode(sourceText.slice(0, cursorOffset));
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    mirror.appendChild(beforeNode);
    mirror.appendChild(marker);
    const afterNode = document.createTextNode(sourceText.slice(cursorOffset));
    mirror.appendChild(afterNode);

    const top = marker.offsetTop - ta.scrollTop + LINE_HEIGHT_PX + 4;
    const left = marker.offsetLeft - ta.scrollLeft;
    return { top, left };
  }, [gutterWidthPx]);

  const refreshCompletions = useCallback(
    (nextText, cursor, manual = false) => {
      if (readOnly) return;
      const ctx = getCompletionContext(nextText, cursor, manual);
      if (!ctx) {
        setCompCtx((prev) => (prev ? null : prev));
        setCompItems((prev) => (prev.length > 0 ? [] : prev));
        return;
      }

      const sample =
        nextText.length > 24000
          ? nextText.slice(Math.max(0, cursor - 12000), Math.min(nextText.length, cursor + 12000))
          : nextText;

      const items = getFilteredCompletions(ctx, sample, {
        limit: 12,
        preambleSymbols,
        contextMode,
      });

      if (items.length === 0) {
        setCompCtx(null);
        setCompItems([]);
        return;
      }

      setCompCtx(ctx);
      setCompItems(items);
      setCompIndex(0);

      requestAnimationFrame(() => {
        const ta = internalRef.current;
        const box = containerRef.current;
        if (!ta || !box) return;
        const coords = measureCaretCoords(ta, nextText, cursor);
        const popupW = 320;
        const popupH = Math.min(264, items.length * 40 + 30);
        const boxW = box.clientWidth;
        const boxH = box.clientHeight;

        let finalLeft = coords.left;
        if (finalLeft + popupW > boxW - 8) {
          finalLeft = Math.max(gutterWidthPx + 4, boxW - popupW - 8);
        }
        finalLeft = Math.max(gutterWidthPx + 4, finalLeft);

        let finalTop = coords.top;
        if (finalTop + popupH > boxH - 8) {
          finalTop = Math.max(6, coords.top - LINE_HEIGHT_PX - popupH - 8);
        }
        setCompPos({ top: finalTop, left: finalLeft });
      });
    },
    [readOnly, preambleSymbols, contextMode, measureCaretCoords, gutterWidthPx]
  );

  useEffect(() => {
    const container = popupListRef.current;
    if (!container) return;
    const activeEl = container.children[compIndex];
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
  }, [compIndex, compItems]);

  const emitTextEdit = useCallback(
    (resultOrText, maybeSelStart, maybeSelEnd, options = {}) => {
      const ta = internalRef.current;
      const isObj = typeof resultOrText === 'object' && resultOrText !== null;
      const nextValue = isObj ? resultOrText.text : resultOrText;
      const nextSelStart = isObj ? resultOrText.selStart : maybeSelStart;
      const nextSelEnd = isObj ? resultOrText.selEnd : maybeSelEnd;
      const nextTabStops = isObj ? resultOrText.tabStops : undefined;
      const { recordUndo = true, keepPendingWrap = null } = options;

      if (recordUndo && ta) {
        pushUndoSnapshot(lastTextRef.current, lastSelRef.current.start, lastSelRef.current.end, true);
      }

      if (nextTabStops && nextTabStops.length > 0) {
        tabStopsRef.current = nextTabStops.slice();
      } else if (isObj) {
        tabStopsRef.current = [];
      }

      setPendingWrapState(keepPendingWrap);
      lastTextRef.current = nextValue;
      lastSelRef.current = { start: nextSelStart, end: nextSelEnd };

      if (ta) {
        ta.value = nextValue;
      }
      if (onChange) {
        onChange({ target: { value: nextValue }, currentTarget: { value: nextValue } });
      }
      requestAnimationFrame(() => {
        if (internalRef.current) {
          internalRef.current.focus();
          internalRef.current.setSelectionRange(nextSelStart, nextSelEnd);
          updateActiveLineFromCursor();
        }
      });
    },
    [onChange, pushUndoSnapshot, setPendingWrapState, updateActiveLineFromCursor]
  );

  const performUndo = useCallback(() => {
    const stack = undoStackRef.current;
    if (stack.length === 0) return false;
    const prevSnap = stack.pop();
    redoStackRef.current.push({
      text: lastTextRef.current,
      selStart: lastSelRef.current.start,
      selEnd: lastSelRef.current.end,
    });
    if (compItems.length > 0) {
      setCompCtx(null);
      setCompItems([]);
    }
    emitTextEdit(prevSnap.text, prevSnap.selStart, prevSnap.selEnd, { recordUndo: false });
    return true;
  }, [compItems.length, emitTextEdit]);

  const performRedo = useCallback(() => {
    const stack = redoStackRef.current;
    if (stack.length === 0) return false;
    const nextSnap = stack.pop();
    undoStackRef.current.push({
      text: lastTextRef.current,
      selStart: lastSelRef.current.start,
      selEnd: lastSelRef.current.end,
    });
    if (compItems.length > 0) {
      setCompCtx(null);
      setCompItems([]);
    }
    emitTextEdit(nextSnap.text, nextSnap.selStart, nextSnap.selEnd, { recordUndo: false });
    return true;
  }, [compItems.length, emitTextEdit]);

  const acceptCompletion = useCallback(
    (item) => {
      if (!compCtx) return;
      const ta = internalRef.current;
      const curText = ta ? ta.value : lastTextRef.current;
      const curStart = ta ? ta.selectionStart : lastSelRef.current.start;
      const curEnd = ta ? ta.selectionEnd : lastSelRef.current.end;

      const pw = pendingWrapRef.current;
      const activeWrap =
        pw && curStart === curEnd && curStart >= pw.prefixStart + 1 && curStart <= pw.contentStart
          ? pw
          : null;

      const result = activeWrap
        ? applyCompletionWithWrappedSelection(curText, compCtx, item, activeWrap)
        : applyCompletionItem(curText, compCtx, item);

      setCompCtx(null);
      setCompItems([]);
      emitTextEdit(result, undefined, undefined, { recordUndo: true });
    },
    [compCtx, emitTextEdit]
  );

  const handleChangeInternal = useCallback(
    (e) => {
      const ta = e.target;
      const prevText = lastTextRef.current;
      const nextText = ta.value;
      const nextStart = ta.selectionStart || 0;
      const nextEnd = ta.selectionEnd || nextStart;

      const delta = nextText.length - prevText.length;
      const isLargeOrNewline = Math.abs(delta) > 1 || nextText.slice(Math.max(0, nextStart - 1), nextStart) === '\n';
      pushUndoSnapshot(prevText, lastSelRef.current.start, lastSelRef.current.end, isLargeOrNewline);

      if (tabStopsRef.current.length > 0) {
        const editAnchor = Math.min(lastSelRef.current.start, nextStart);
        tabStopsRef.current = tabStopsRef.current
          .map((pos) => (pos >= editAnchor ? pos + delta : pos))
          .filter((pos) => pos >= 0 && pos <= nextText.length);
      }

      const curWrap = pendingWrapRef.current;
      if (curWrap) {
        const newContentStart = curWrap.contentStart + delta;
        const newContentEnd = curWrap.contentEnd + delta;
        const prefix =
          newContentStart > curWrap.prefixStart && newContentStart <= nextText.length
            ? nextText.slice(curWrap.prefixStart, newContentStart)
            : '';
        const valid =
          nextStart === nextEnd &&
          nextStart >= curWrap.prefixStart + 1 &&
          nextStart <= newContentStart &&
          newContentEnd <= nextText.length &&
          prefix.startsWith('\\') &&
          !prefix.startsWith('\\\\');

        setPendingWrapState(
          valid
            ? {
                prefixStart: curWrap.prefixStart,
                contentStart: newContentStart,
                contentEnd: newContentEnd,
              }
            : null
        );
      }

      lastTextRef.current = nextText;
      lastSelRef.current = { start: nextStart, end: nextEnd };

      if (onChange) onChange(e);

      if (nextStart === nextEnd) {
        refreshCompletions(nextText, nextStart, false);
      } else if (compItems.length > 0) {
        setCompCtx(null);
        setCompItems([]);
      }
    },
    [compItems.length, onChange, pushUndoSnapshot, refreshCompletions, setPendingWrapState]
  );

  const handleKeyDownInternal = useCallback(
    (e) => {
      if (onKeyDown) onKeyDown(e);
      if (e.defaultPrevented || readOnly) return;

      const ta = internalRef.current;
      if (!ta) return;

      const curText = ta.value;
      const start = ta.selectionStart || 0;
      const end = ta.selectionEnd || 0;
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key;
      const lower = key.toLowerCase();

      // 1) Điều hướng popup IntelliSense
      if (compItems.length > 0 && compCtx) {
        if (key === 'ArrowDown') {
          e.preventDefault();
          setCompIndex((i) => (i + 1) % compItems.length);
          return;
        }
        if (key === 'ArrowUp') {
          e.preventDefault();
          setCompIndex((i) => (i - 1 + compItems.length) % compItems.length);
          return;
        }
        if (key === 'Enter' || key === 'Tab') {
          e.preventDefault();
          acceptCompletion(compItems[compIndex] ?? compItems[0]);
          return;
        }
        if (key === 'Escape') {
          e.preventDefault();
          setCompCtx(null);
          setCompItems([]);
          return;
        }
      }

      // 1b) Bôi đen 1 đoạn rồi gõ `\` -> giữ vùng chọn chờ bọc vào \[...\], \begin{...} hoặc lệnh gợi ý
      if (key === '\\' && !ctrl && !e.altKey && !e.nativeEvent?.isComposing && start < end) {
        e.preventDefault();
        const nextText = curText.slice(0, start) + '\\' + curText.slice(start);
        const nextWrap = {
          prefixStart: start,
          contentStart: start + 1,
          contentEnd: end + 1,
        };
        if (compItems.length > 0) {
          setCompCtx(null);
          setCompItems([]);
        }
        emitTextEdit(nextText, start + 1, start + 1, { recordUndo: true, keepPendingWrap: nextWrap });
        refreshCompletions(nextText, start + 1, false);
        return;
      }

      // 2) Esc hủy giữ vùng chọn hoặc xóa tab-stops
      if (key === 'Escape') {
        if (pendingWrapRef.current) {
          e.preventDefault();
          setPendingWrapState(null);
          return;
        }
        if (tabStopsRef.current.length > 0) {
          e.preventDefault();
          tabStopsRef.current = [];
          return;
        }
      }

      // 3) Undo / Redo đa bước (giữ hoạt động qua mọi phím tắt & snippet)
      if (ctrl && !e.altKey && lower === 'z' && !e.shiftKey) {
        if (performUndo()) {
          e.preventDefault();
          return;
        }
      }
      if (ctrl && !e.altKey && (lower === 'y' || (lower === 'z' && e.shiftKey))) {
        if (performRedo()) {
          e.preventDefault();
          return;
        }
      }

      // 4) Phím tắt chuẩn TeXstudio
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.autocomplete)) {
        e.preventDefault();
        refreshCompletions(curText, start, true);
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.inlineMath)) {
        e.preventDefault();
        emitTextEdit(applyInlineMath(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.displayMath)) {
        e.preventDefault();
        emitTextEdit(applyDisplayMath(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.commentAdd)) {
        e.preventDefault();
        emitTextEdit(commentLines(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.commentRemove)) {
        e.preventDefault();
        emitTextEdit(uncommentLines(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.toggleComment)) {
        e.preventDefault();
        emitTextEdit(toggleCommentLines(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.bold)) {
        e.preventDefault();
        emitTextEdit(applyWrapCommand(curText, start, end, 'textbf'));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.italic)) {
        e.preventDefault();
        emitTextEdit(applyWrapCommand(curText, start, end, 'textit'));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.underline)) {
        e.preventDefault();
        emitTextEdit(applyWrapCommand(curText, start, end, 'underline'));
        return;
      }
      if (
        matchesShortcut(e, DEFAULT_SHORTCUT_MAP.dfrac) ||
        matchesShortcut(e, DEFAULT_SHORTCUT_MAP.dfracAlt)
      ) {
        e.preventDefault();
        emitTextEdit(applyDfrac(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.sqrt)) {
        e.preventDefault();
        emitTextEdit(applyWrapCommand(curText, start, end, 'sqrt'));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.environment)) {
        e.preventDefault();
        emitTextEdit(applyEnvironmentShortcut(curText, start, end, preambleSymbols.environments));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.latexNewline)) {
        e.preventDefault();
        const indent = curText.slice(curText.lastIndexOf('\n', start - 1) + 1, start).match(/^\s*/)?.[0] ?? '';
        const ins = `\\\\\n${indent}`;
        emitTextEdit({
          text: curText.slice(0, start) + ins + curText.slice(end),
          selStart: start + ins.length,
          selEnd: start + ins.length,
        });
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.duplicateLine)) {
        e.preventDefault();
        emitTextEdit(duplicateLines(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.deleteLine)) {
        e.preventDefault();
        emitTextEdit(deleteLines(curText, start, end));
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.moveLineUp)) {
        const moved = moveLines(curText, start, end, 'up');
        if (moved) {
          e.preventDefault();
          emitTextEdit(moved);
        }
        return;
      }
      if (matchesShortcut(e, DEFAULT_SHORTCUT_MAP.moveLineDown)) {
        const moved = moveLines(curText, start, end, 'down');
        if (moved) {
          e.preventDefault();
          emitTextEdit(moved);
        }
        return;
      }

      // 5) Ctrl+→ / Ctrl+← nhảy nhanh giữa các ô `{ }` của công thức (\dfrac, \sqrt, \int...)
      if (ctrl && !e.altKey && !e.shiftKey && (key === 'ArrowRight' || key === 'ArrowLeft')) {
        if (key === 'ArrowRight') {
          const nextFieldPos = findAdjacentTexField(curText, end, 'next');
          if (nextFieldPos !== null) {
            e.preventDefault();
            tabStopsRef.current = tabStopsRef.current.filter((p) => p > nextFieldPos);
            ta.setSelectionRange(nextFieldPos, nextFieldPos);
            updateActiveLineFromCursor();
            return;
          }
          const activeStop = tabStopsRef.current.find((p) => p >= end && p - end <= 300);
          if (activeStop !== undefined) {
            e.preventDefault();
            tabStopsRef.current = tabStopsRef.current.filter((p) => p > activeStop);
            ta.setSelectionRange(activeStop, activeStop);
            updateActiveLineFromCursor();
            return;
          }
        } else {
          const prevFieldPos = findAdjacentTexField(curText, start, 'prev');
          if (prevFieldPos !== null) {
            e.preventDefault();
            ta.setSelectionRange(prevFieldPos, prevFieldPos);
            updateActiveLineFromCursor();
            return;
          }
        }
      }

      // 6) Tab: nhảy qua Tab-stop tiếp theo hoặc thụt/lùi lề 1 khoảng phân cấp
      if (key === 'Tab' && !ctrl && !e.altKey) {
        e.preventDefault();
        if (!e.shiftKey && tabStopsRef.current.length > 0) {
          const nextStop = tabStopsRef.current.find((p) => p >= end) ?? tabStopsRef.current[0];
          tabStopsRef.current = tabStopsRef.current.filter((p) => p > nextStop);
          ta.setSelectionRange(nextStop, nextStop);
          updateActiveLineFromCursor();
          return;
        }
        emitTextEdit(indentSelection(curText, start, end, e.shiftKey));
        return;
      }

      // 7) Enter thông minh: giữ thụt lề + tự đóng \begin{env} + tách {|} / \[|\]
      if (key === 'Enter' && !ctrl && !e.altKey && !e.shiftKey) {
        const pw = pendingWrapRef.current;
        if (pw && start === end && start >= pw.prefixStart + 1 && start <= pw.contentStart) {
          const typedEnv = /^\\begin\{([a-zA-Z0-9*]+)\}?$/.exec(curText.slice(pw.prefixStart, start));
          if (typedEnv) {
            e.preventDefault();
            const envName = typedEnv[1];
            const ctxEnd = curText[start] === '}' ? start + 1 : start;
            const envCtx = {
              kind: 'env',
              replaceStart: pw.prefixStart + '\\begin{'.length,
              replaceEnd: ctxEnd,
              query: envName,
            };
            const envItem = {
              label: `\\begin{${envName}}...\\end{${envName}}`,
              filterKey: envName,
              snippet: `${envName}}\n\t$1\n\\end{${envName}}$0`,
              detail: '',
              category: 'env',
            };
            emitTextEdit(applyCompletionWithWrappedSelection(curText, envCtx, envItem, pw));
            return;
          }
        }

        const smart = handleSmartEnter(curText, start, end);
        const beforeLine = curText.slice(curText.lastIndexOf('\n', start - 1) + 1, start);
        if (smart.text !== curText.slice(0, start) + '\n' + curText.slice(end) || /^[ \t]/.test(beforeLine)) {
          e.preventDefault();
          emitTextEdit(smart);
          return;
        }
      }

      // 8) Tự đóng cặp ngoặc { } ( ) [ ] $ $ \[\] \(\) \{\} \left(\right) hoặc bọc vùng chọn
      if (
        !ctrl &&
        !e.altKey &&
        (key === '{' ||
          key === '(' ||
          key === '[' ||
          key === '$' ||
          key === '|' ||
          key === '}' ||
          key === ')' ||
          key === ']')
      ) {
        const pw = pendingWrapRef.current;
        if (pw && start === end && start >= pw.prefixStart + 1 && start <= pw.contentStart) {
          const wrappedPair = applyPendingWrapPairKey(curText, pw, start, key);
          if (wrappedPair) {
            e.preventDefault();
            if (compItems.length > 0) {
              setCompCtx(null);
              setCompItems([]);
            }
            emitTextEdit(wrappedPair);
            return;
          }
          if (key === '{' && curText.slice(pw.prefixStart, start) === '\\begin') {
            e.preventDefault();
            const nextText = curText.slice(0, start) + '{}' + curText.slice(start);
            const nextWrap = {
              prefixStart: pw.prefixStart,
              contentStart: pw.contentStart + 2,
              contentEnd: pw.contentEnd + 2,
            };
            emitTextEdit(nextText, start + 1, start + 1, { recordUndo: true, keepPendingWrap: nextWrap });
            refreshCompletions(nextText, start + 1, false);
            return;
          }
          if (key === '{' || key === '(' || key === '[') {
            return;
          }
        }

        const paired = handlePairKey(curText, start, end, key);
        if (paired) {
          e.preventDefault();
          if (compItems.length > 0) {
            setCompCtx(null);
            setCompItems([]);
          }
          emitTextEdit(paired);
          return;
        }
      }

      // 9) Backspace xóa luôn cả cặp ngoặc rỗng
      if (key === 'Backspace' && !ctrl && !e.altKey && !e.shiftKey) {
        const back = handlePairBackspace(curText, start, end);
        if (back) {
          e.preventDefault();
          const pw = pendingWrapRef.current;
          let keepWrap = null;
          if (pw && start === end && start >= pw.prefixStart + 1 && start <= pw.contentStart) {
            const delta = back.text.length - curText.length;
            const nextContentStart = pw.contentStart + delta;
            if (nextContentStart > pw.prefixStart && back.selStart >= pw.prefixStart + 1) {
              keepWrap = {
                prefixStart: pw.prefixStart,
                contentStart: nextContentStart,
                contentEnd: pw.contentEnd + delta,
              };
            }
          }
          emitTextEdit(back, undefined, undefined, { recordUndo: true, keepPendingWrap: keepWrap });
          if (keepWrap) {
            refreshCompletions(back.text, back.selStart, false);
          }
        }
      }
    },
    [
      onKeyDown,
      readOnly,
      compItems,
      compCtx,
      compIndex,
      acceptCompletion,
      emitTextEdit,
      refreshCompletions,
      setPendingWrapState,
      performUndo,
      performRedo,
      preambleSymbols.environments,
      updateActiveLineFromCursor,
    ]
  );

  const handleScrollInternal = useCallback(() => {
    syncScroll();
    if (compItems.length > 0) {
      setCompCtx(null);
      setCompItems([]);
    }
  }, [compItems.length, syncScroll]);

  const handleClickOrSelect = useCallback(() => {
    updateActiveLineFromCursor();
  }, [updateActiveLineFromCursor]);

  const handleTextareaClick = useCallback(() => {
    updateActiveLineFromCursor();
    if (compItems.length > 0) {
      setCompCtx(null);
      setCompItems([]);
    }
  }, [compItems.length, updateActiveLineFromCursor]);

  const handleFocusInternal = useCallback(() => {
    try {
      setStoredPreamble(localStorage.getItem('app_teacher_latex_preamble') || '');
    } catch {}
    updateActiveLineFromCursor();
  }, [updateActiveLineFromCursor]);

  const containerStyle = {
    '--lce-gutter-w': `${gutterWidthPx}px`,
    minHeight,
    ...(maxHeight ? { maxHeight } : {}),
    ...style,
  };

  return (
    <div ref={containerRef} className={`lce-container ${className}`} style={containerStyle}>
      <pre ref={backdropRef} className="lce-backdrop" aria-hidden="true">
        {parsedLines.map((item, idx) => (
          <LatexLineRow
            key={idx}
            lineNum={idx + 1}
            html={item.html}
            indentCols={item.indentCols}
            isActive={idx === activeLineIdx}
          />
        ))}
      </pre>

      <div ref={mirrorRef} className="lce-caret-mirror" aria-hidden="true" />

      <textarea
        ref={setRefs}
        className="lce-textarea"
        value={text}
        onChange={handleChangeInternal}
        onScroll={handleScrollInternal}
        onKeyDown={handleKeyDownInternal}
        onKeyUp={updateActiveLineFromCursor}
        onClick={handleTextareaClick}
        onSelect={handleClickOrSelect}
        onFocus={handleFocusInternal}
        placeholder={placeholder}
        readOnly={readOnly}
        spellCheck={spellCheck}
        autoCapitalize="off"
        autoCorrect="off"
        {...rest}
      />

      {pendingWrap && compItems.length === 0 && (
        <div className="lce-pending-wrap-badge">
          Đang giữ vùng chọn: gõ <code>[</code> hoặc <code>begin&#123;...&#125;</code> + Enter · Esc huỷ
        </div>
      )}

      {compItems.length > 0 && compCtx && (
        <div
          className="lce-comp-popup"
          style={{ top: compPos.top, left: compPos.left }}
        >
          <div ref={popupListRef} className="lce-comp-list">
            {compItems.map((item, idx) => {
              const active = idx === compIndex;
              const meta = CATEGORY_LABELS[item.category] || CATEGORY_LABELS.math;
              return (
                <button
                  key={`${item.category}-${item.filterKey}-${item.label}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    acceptCompletion(item);
                  }}
                  onMouseEnter={() => setCompIndex(idx)}
                  className={`lce-comp-item ${active ? 'is-active' : ''}`}
                >
                  <div className="lce-comp-main">
                    <div className="lce-comp-label">{item.label}</div>
                    <div className="lce-comp-detail">{item.detail}</div>
                  </div>
                  <span className={`lce-comp-badge cat-${meta.cls}`}>
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="lce-comp-footer">
            <span>{pendingWrap ? '↑↓ chọn · Enter/Tab bọc vùng chọn' : '↑↓ chọn · Enter/Tab chèn'}</span>
            <span>Esc đóng</span>
          </div>
        </div>
      )}
    </div>
  );
});

export default React.memo(LatexCodeEditor);
