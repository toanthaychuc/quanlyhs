import React, { forwardRef, useMemo, useRef, useState, useCallback, useEffect } from 'react';
import './LatexCodeEditor.css';

const TAB_WIDTH = 4;

const STRUCT_CMDS = new Set([
  'section', 'subsection', 'subsubsection', 'paragraph', 'chapter', 'part',
  'caulc', 'cauds', 'caukq', 'cautl',
  'choice', 'choiceTF', 'choiceTFt', 'haicot', 'boncot', 'motcot', 'shortans',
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

// Bộ nhớ đệm token HTML theo từng dòng để gõ trên file dài không phải phân tích lại toàn bộ
const LINE_HTML_CACHE = new Map();
const MAX_LINE_CACHE = 4000;

/**
 * Chuyển 1 dòng LaTeX thành chuỗi HTML tô màu cú pháp, giữ nguyên chính xác 1-1 mọi ký tự
 * để không lệch con trỏ so với <textarea> trong suốt bên trên.
 */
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

    // 1. Comment %
    if (ch === '%' && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push(`<span class="lce-tok-comment">${escapeHtml(line.slice(i))}</span>`);
      i = line.length;
      break;
    }

    // 2. Display math $$ ... $$
    if (line.startsWith('$$', i) && (i === 0 || line[i - 1] !== '\\')) {
      flushPlain();
      parts.push('<span class="lce-tok-math-delim">$$</span>');
      state.inMath = !state.inMath;
      state.mathDelimiter = state.inMath ? '$$' : null;
      i += 2;
      continue;
    }

    // 3. Inline math $ ... $
    if (ch === '$' && (i === 0 || line[i - 1] !== '\\') && state.mathDelimiter !== '$$') {
      flushPlain();
      parts.push('<span class="lce-tok-math-delim">$</span>');
      state.inMath = !state.inMath;
      state.mathDelimiter = state.inMath ? '$' : null;
      i += 1;
      continue;
    }

    // 4. \[ ... \] and \( ... \)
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

    // 5. Escaped characters
    if (ch === '\\' && i + 1 < line.length && !/[a-zA-Z@]/.test(line[i + 1])) {
      flushPlain();
      const cls = state.inMath ? 'lce-tok-math-cmd' : 'lce-tok-cmd';
      parts.push(`<span class="${cls}">${escapeHtml(line.slice(i, i + 2))}</span>`);
      i += 2;
      continue;
    }

    // 6. \begin{env} / \end{env}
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

    // 7. Named LaTeX command \cmd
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

    // 8. Braces & brackets
    if (ch === '{' || ch === '}' || ch === '[' || ch === ']') {
      flushPlain();
      parts.push(`<span class="lce-tok-brace">${ch}</span>`);
      i += 1;
      continue;
    }

    // 9. Numbers in math mode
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
    onKeyDown,
    ...rest
  },
  forwardedRef
) {
  const internalRef = useRef(null);
  const backdropRef = useRef(null);
  const [activeLineIdx, setActiveLineIdx] = useState(0);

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

  const emitTextEdit = useCallback(
    (nextValue, nextSelStart, nextSelEnd) => {
      const ta = internalRef.current;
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
    [onChange, updateActiveLineFromCursor]
  );

  const handleKeyDownInternal = useCallback(
    (e) => {
      if (onKeyDown) onKeyDown(e);
      if (e.defaultPrevented || readOnly) return;

      const ta = internalRef.current;
      if (!ta) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        const val = ta.value;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;

        if (!e.shiftKey && (start === end || !val.slice(start, end).includes('\n'))) {
          const nextVal = val.slice(0, start) + '\t' + val.slice(end);
          emitTextEdit(nextVal, start + 1, start + 1);
          return;
        }

        const blockStart = val.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
        const lineEndSearch = val.indexOf('\n', end);
        const blockEnd = lineEndSearch === -1 ? val.length : lineEndSearch;
        const blockLines = val.slice(blockStart, blockEnd).split('\n');

        let removedOnFirst = 0;
        let totalDelta = 0;
        const transformed = blockLines.map((ln, idx) => {
          if (!e.shiftKey) {
            totalDelta += 1;
            return '\t' + ln;
          }
          if (ln.startsWith('\t')) {
            if (idx === 0) removedOnFirst = 1;
            totalDelta -= 1;
            return ln.slice(1);
          }
          const spaceMatch = ln.match(/^ {1,4}/);
          if (spaceMatch) {
            const rm = spaceMatch[0].length;
            if (idx === 0) removedOnFirst = rm;
            totalDelta -= rm;
            return ln.slice(rm);
          }
          return ln;
        });

        const nextVal = val.slice(0, blockStart) + transformed.join('\n') + val.slice(blockEnd);
        if (!e.shiftKey) {
          emitTextEdit(nextVal, start + 1, end + totalDelta);
        } else {
          const newStart = Math.max(blockStart, start - removedOnFirst);
          const newEnd = Math.max(newStart, end + totalDelta);
          emitTextEdit(nextVal, newStart, newEnd);
        }
        return;
      }

      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const val = ta.value;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const lineStart = val.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
        const beforeCaretOnLine = val.slice(lineStart, start);
        const leadingWs = beforeCaretOnLine.match(/^[ \t]*/)?.[0] || '';
        const trimmedBefore = beforeCaretOnLine.trimEnd();
        const shouldDeepen =
          trimmedBefore.endsWith('{') ||
          /\\begin\{[^}]+\}(?:\[[^\]]*\])*$/.test(trimmedBefore);
        const indentStr = '\n' + leadingWs + (shouldDeepen ? '\t' : '');

        if (leadingWs.length > 0 || shouldDeepen) {
          e.preventDefault();
          const nextVal = val.slice(0, start) + indentStr + val.slice(end);
          const nextCaret = start + indentStr.length;
          emitTextEdit(nextVal, nextCaret, nextCaret);
        }
      }
    },
    [onKeyDown, readOnly, emitTextEdit]
  );

  const containerStyle = {
    '--lce-gutter-w': `${gutterWidthPx}px`,
    minHeight,
    ...(maxHeight ? { maxHeight } : {}),
    ...style,
  };

  return (
    <div className={`lce-container ${className}`} style={containerStyle}>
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

      <textarea
        ref={setRefs}
        className="lce-textarea"
        value={text}
        onChange={onChange}
        onScroll={syncScroll}
        onKeyDown={handleKeyDownInternal}
        onKeyUp={updateActiveLineFromCursor}
        onClick={updateActiveLineFromCursor}
        onSelect={updateActiveLineFromCursor}
        onFocus={updateActiveLineFromCursor}
        placeholder={placeholder}
        readOnly={readOnly}
        spellCheck={spellCheck}
        autoCapitalize="off"
        autoCorrect="off"
        {...rest}
      />
    </div>
  );
});

export default React.memo(LatexCodeEditor);
