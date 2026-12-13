import React from 'react';
import katex from 'katex';
import { extractBalancedGroupAt, isEscapedAt } from './latexUtils';

export const KATEX_MACROS = {
  '\\vv': '\\overrightarrow{#1}',
  '\\vect': '\\overrightarrow{#1}',
  '\\heva': '\\begin{cases} #1 \\end{cases}',
  '\\hoac': '\\left[\\begin{array}{ll} #1 \\end{array}\\right.',
  '\\goc': '\\widehat{#1}',
  '\\ang': '#1^\\circ',
  '\\degree': '^\\circ',
  '\\Do': '^\\circ',
  '\\varparallel': '\\parallel',
  '\\wideparen': '\\overgroup{#1}',
  '\\overparen': '\\overgroup{#1}',
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\C': '\\mathbb{C}',
  '\\tg': '\\operatorname{tg}',
  '\\cotg': '\\operatorname{cotg}',
  '\\arctg': '\\operatorname{arctg}',
  '\\arccotg': '\\operatorname{arccotg}',
  '\\cosec': '\\operatorname{cosec}',
  '\\sh': '\\text{#1}',
  '\\ch': '\\cosh',
  '\\th': '\\tanh',
  '\\cth': '\\operatorname{cth}',
  '\\sgn': '\\operatorname{sgn}',
  '\\card': '\\operatorname{card}',
  '\\im': '\\operatorname{Im}',
  '\\dx': '\\,\\mathrm{d}x',
  '\\dy': '\\,\\mathrm{d}y',
  '\\dz': '\\,\\mathrm{d}z',
  '\\dt': '\\,\\mathrm{d}t',
  '\\du': '\\,\\mathrm{d}u',
  '\\dv': '\\,\\mathrm{d}v',
  '\\df': '\\,\\mathrm{d}f',
  '\\dotEX': '',
};

const COLOR_MAP = {
  red: '#dc2626',
  blue: '#2563eb',
  green: '#16a34a',
  teal: '#0d9488',
  orange: '#ea580c',
  purple: '#7c3aed',
  violet: '#7c3aed',
  magenta: '#db2777',
  pink: '#ec4899',
  cyan: '#0891b2',
  brown: '#92400e',
  yellow: '#ca8a04',
  gray: '#64748b',
  grey: '#64748b',
  black: '#0f172a',
  white: '#ffffff',
  myblue: '#1d4ed8',
  mybluei: '#050064',
  colexam: '#b91c1c',
  darkmidnightblue: '#003366',
  chapnumberbg: '#1a2869',
  chapname: '#64759e',
  navy: '#1e3a8a',
  olive: '#4d7c0f',
  lime: '#65a30d',
};

const mapLatexColor = (rawColor = '') => {
  const clean = rawColor.trim().toLowerCase();
  if (!clean) return undefined;
  if (COLOR_MAP[clean]) return COLOR_MAP[clean];
  // Handle xcolor expressions like blue!70!black -> take base color
  const base = clean.split('!')[0].trim();
  if (COLOR_MAP[base]) return COLOR_MAP[base];
  if (/^#[0-9a-f]{3,8}$/i.test(clean)) return clean;
  return base || undefined;
};

const FONT_SIZE_MAP = {
  tiny: '0.72em',
  scriptsize: '0.78em',
  footnotesize: '0.85em',
  small: '0.92em',
  normalsize: '1em',
  large: '1.12em',
  Large: '1.25em',
  LARGE: '1.42em',
  huge: '1.65em',
  Huge: '1.9em',
};

const UNICODE_MATH_SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ',
  rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ',
  chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ',
  Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓',
  le: '≤', leq: '≤', leqslant: '≤', ge: '≥', geq: '≥', geqslant: '≥',
  ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼', simeq: '≃',
  infty: '∞', in: '∈', notin: '∉', ni: '∋',
  subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
  cup: '∪', cap: '∩', varnothing: '∅', emptyset: '∅',
  forall: '∀', exists: '∃', nexists: '∄', neg: '¬',
  land: '∧', lor: '∨', vee: '∨', wedge: '∧',
  bot: '⊥', perp: '⊥', parallel: '∥', varparallel: '∥',
  triangle: '△', angle: '∠', measuredangle: '∡',
  Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔',
  rightarrow: '→', to: '→', leftarrow: '←', leftrightarrow: '↔', mapsto: '↦',
  ldots: '…', dots: '…', cdots: '⋯', textellipsis: '…',
  textdegree: '°', degree: '°', Do: '°',
  textregistered: '®', copyright: '©', texttrademark: '™',
  checkmark: '✓', bullet: '•', star: '★',
  textbackslash: '\\', textasciitilde: '~', textasciicircum: '^',
};

const replaceMacroArg = (txt, macro, fn) => {
  let res = '';
  let idx = 0;
  while (idx < txt.length) {
    const mIdx = txt.indexOf(macro, idx);
    if (mIdx === -1) { res += txt.slice(idx); break; }
    const nextCh = txt[mIdx + macro.length];
    if (nextCh && /[a-zA-Z]/.test(nextCh)) {
      res += txt.slice(idx, mIdx + macro.length);
      idx = mIdx + macro.length;
      continue;
    }
    res += txt.slice(idx, mIdx);
    const group = extractBalancedGroupAt(txt, mIdx + macro.length, '{', '}');
    if (!group) {
      res += macro;
      idx = mIdx + macro.length;
      continue;
    }
    res += fn(group.content);
    idx = group.endPos;
  }
  return res;
};

const wrapBareVietnameseInMath = (mathStr) => {
  // Bảo vệ các khối đã nằm trong \text{...}, \mathrm{...}, \textbf{...}, \textit{...}, \mbox{...}, \operatorname{...}
  const protectedTokens = [];
  let work = mathStr;
  for (const cmd of ['\\text', '\\textrm', '\\textbf', '\\textit', '\\textsf', '\\texttt', '\\mbox', '\\operatorname']) {
    work = replaceMacroArg(work, cmd, (inner) => {
      const idx = protectedTokens.length;
      protectedTokens.push(`${cmd}{${inner}}`);
      return `__MV_MATH_PROT_${idx}__`;
    });
  }

  // Bọc các từ/cụm từ tiếng Việt có dấu lọt ra ngoài \text{...}
  work = work.replace(/([A-Za-zÀ-ỹ]*[À-ỹ][A-Za-zÀ-ỹ]*(?:\s+[A-Za-zÀ-ỹ]*[À-ỹ][A-Za-zÀ-ỹ]*|\s+[a-zA-Z]{2,}(?=\s+[A-Za-zÀ-ỹ]*[À-ỹ]))*)/g, (m) => {
    return `\\text{${m}}`;
  });

  return work.replace(/__MV_MATH_PROT_(\d+)__/g, (_, i) => protectedTokens[Number(i)] || '');
};

const sanitizeMathForKatex = (rawMath) => {
  let normalizedMath = String(rawMath || '')
    .replace(/\\vv\s*\{([A-Za-z0-9_]{2,})\}/g, '\\overrightarrow{$1}')
    .replace(/\\vv\s*\{([A-Za-z0-9_])\}/g, '\\vec{$1}')
    .replace(/\\vv\s+([A-Za-z]{2,})\b/g, '\\overrightarrow{$1}')
    .replace(/\\vv\s+([A-Za-z])\b/g, '\\vec{$1}')
    .replace(/\\vect\s*\{([A-Za-z0-9_]{2,})\}/g, '\\overrightarrow{$1}')
    .replace(/\\varparallel\b/g, '\\parallel')
    .replace(/\\Do\b/g, '^\\circ')
    .replace(/\\(?:hfill|vfill|centering|noindent|par|allowdisplaybreaks|break|columnbreak|arraybackslash|dotfill|strut)\b/g, ' ')
    .replace(/\\begin\{eqnarray\*?\}([\s\S]*?)\\end\{eqnarray\*?\}/g, (_, inner) => {
      let fixed = inner.replace(/&&/g, '&').replace(/&([^&\n\r]+)&/g, '&$1 ');
      return `\\begin{aligned}${fixed}\\end{aligned}`;
    })
    .replace(/^\$+/, '')
    .replace(/\$+$/, '')
    .trim();

  normalizedMath = replaceMacroArg(normalizedMath, '\\heva', (inner) => `\\heva{${inner.replace(/(^|\\\\)\s*&/g, '$1 ')}}`);
  normalizedMath = replaceMacroArg(normalizedMath, '\\hoac', (inner) => `\\hoac{${inner.replace(/(^|\\\\)\s*&/g, '$1 ')}}`);
  normalizedMath = wrapBareVietnameseInMath(normalizedMath);
  return normalizedMath;
};

const hasBalancedBraces = (str) => {
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '{' && !isEscapedAt(str, i)) depth++;
    else if (str[i] === '}' && !isEscapedAt(str, i)) {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
};

export const MathSpan = ({ math, isBlock }) => {
  const sanitized = sanitizeMathForKatex(math);
  try {
    const html = katex.renderToString(sanitized, {
      displayMode: isBlock,
      throwOnError: true,
      strict: false,
      trust: true,
      macros: KATEX_MACROS,
    });
    return (
      <span
        dangerouslySetInnerHTML={{ __html: html }}
        className={isBlock ? 'katex-block-display' : 'katex-inline-display'}
      />
    );
  } catch {
    if (hasBalancedBraces(sanitized)) {
      try {
        const html = katex.renderToString(sanitized, {
          displayMode: isBlock,
          throwOnError: false,
          strict: false,
          trust: true,
          macros: KATEX_MACROS,
        });
        return (
          <span
            dangerouslySetInnerHTML={{ __html: html }}
            className={isBlock ? 'katex-block-display' : 'katex-inline-display'}
          />
        );
      } catch {}
    }

    return (
      <span className="katex-error-tooltip" style={{ position: 'relative', display: 'inline-block' }}>
        <code style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>
          ${math}$
        </code>
        <span style={{ display: 'block', fontSize: '0.8rem', color: '#b91c1c', marginTop: '4px' }}>
          ⚠️ Lỗi cú pháp toán học (kiểm tra dấu ngoặc nhọn &#123; &#125; hoặc lệnh chưa đóng).
        </span>
      </span>
    );
  }
};

const MATH_ENV_REGEX = /^\\begin\{((?:aligned|eqnarray|align|equation|cases|dcases|rcases|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix|array|gather|gathered|multline|split|flalign|alignat|CD)\*?)\}(?:\[[^\]]*\])?([\s\S]*?)\\end\{\1\}/;

const CASIO_KEY_LABELS = {
  onk: 'ON', ack: 'AC', shiftk: 'SHIFT', alphak: 'ALPHA', menuk: 'MENU',
  delk: 'DEL', calck: 'CALC', engk: 'ENG', optnk: 'OPTN', stok: 'STO',
  abovek: '▲', belowk: '▼', leftk: '◀', rightk: '▶',
  intk: '∫□', vark: 'x', dfrack: '■/□', sqrtk: '√■',
  exp2k: 'x²', expk: 'x^■', inversek: 'x⁻¹', logk: 'log', lnk: 'ln',
  tank: 'tan', cosk: 'cos', sink: 'sin', circk: '°\'″', signk: '(-)',
  openk: '(', closek: ')', convertk: 'S⇔D', dotk: '.', mul10expk: '×10ˣ',
  ansk: 'Ans', subk: '−', addk: '+', mulk: '×', divk: '÷',
  equalk: '=', mork: 'M+', morerememberk: 'M+',
  zerok: '0', onek: '1', twok: '2', threek: '3', fourk: '4',
  fivek: '5', sixk: '6', sevenk: '7', eightk: '8', ninek: '9',
};

const CasioKey = ({ label }) => (
  <kbd
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 5px',
      margin: '0 2px',
      minWidth: '1.4em',
      height: '1.45em',
      fontSize: '0.82em',
      fontWeight: 700,
      fontFamily: 'system-ui, -apple-system, sans-serif',
      backgroundColor: '#f1f5f9',
      color: '#0f172a',
      border: '1px solid #94a3b8',
      borderBottomWidth: '2px',
      borderRadius: '4px',
      verticalAlign: 'middle',
    }}
  >
    {label}
  </kbd>
);

const SKIP_NO_ARG_CMDS = new Set([
  'bf', 'bfseries', 'it', 'itshape', 'rm', 'rmfamily', 'sf', 'sffamily',
  'tt', 'ttfamily', 'sc', 'scshape', 'sl', 'slshape', 'em', 'upshape', 'mdseries',
  'tiny', 'scriptsize', 'footnotesize', 'small', 'normalsize', 'large', 'Large', 'LARGE', 'huge', 'Huge',
  'centering', 'noindent', 'raggedright', 'raggedleft', 'allowdisplaybreaks',
  'arraybackslash', 'lqC', 'hline', 'toprule', 'midrule', 'bottomrule',
  'normalfont', 'selectfont', 'strut', 'ignorespaces', 'relax', 'nouppercase',
  'TrueEX', 'FalseEX', 'TrueTF', 'FalseTF', 'qedEX', 'damEX',
]);

const SKIP_ONE_ARG_CMDS = new Set([
  'vspace', 'hspace', 'label', 'definecolor', 'providecolor', 'phantom', 'hphantom', 'vphantom',
  'cline', 'rowcolor', 'cellcolor', 'cmidrule', 'addlinespace', 'fontfamily', 'setcounter', 'stepcounter',
]);

const UNWRAP_ONE_ARG_CMDS = new Set([
  'text', 'textrm', 'textsf', 'textup', 'textnormal', 'textmd', 'textsc',
  'mbox', 'makebox', 'boxEX', 'EXbox', 'EXboxTF', 'TF', 'centerline', 'ensuremath',
  'sh', 'MakeUppercase', 'varwidth', 'CS',
]);

/**
 * Recursive LaTeX inline AST renderer.
 * Parses math expressions, nested braces/font declarations ({\bf ...}, {\color{...} ...}),
 * text macros (\textbf, \textit, \emph, \underline, \textcolor, \fbox, \href, ...),
 * and escaped symbols into clean React elements without fragile markdown string mangling.
 */
export function renderLatexInlineNodes(input, keyPrefix = 'n') {
  if (!input) return null;
  const text = String(input);
  const nodes = [];
  let pos = 0;
  let plainBuf = '';
  let nodeIdx = 0;

  const flushPlain = () => {
    if (!plainBuf) return;
    const formatted = plainBuf
      .replace(/---/g, '—')
      .replace(/--/g, '–')
      .replace(/~/g, '\u00A0');
    nodes.push(<React.Fragment key={`${keyPrefix}-${nodeIdx++}`}>{formatted}</React.Fragment>);
    plainBuf = '';
  };

  while (pos < text.length) {
    const ch = text[pos];

    // 1. Display math $$...$$
    if (text.startsWith('$$', pos) && !isEscapedAt(text, pos)) {
      const endIdx = text.indexOf('$$', pos + 2);
      if (endIdx !== -1) {
        flushPlain();
        const math = text.slice(pos + 2, endIdx).trim();
        nodes.push(<MathSpan key={`${keyPrefix}-m-${nodeIdx++}`} math={math} isBlock={true} />);
        pos = endIdx + 2;
        continue;
      }
    }

    // 2. Inline math $...$
    if (ch === '$' && !isEscapedAt(text, pos)) {
      let endIdx = -1;
      for (let k = pos + 1; k < text.length; k++) {
        if (text[k] === '$' && !isEscapedAt(text, k)) {
          endIdx = k;
          break;
        }
      }
      if (endIdx !== -1) {
        flushPlain();
        const math = text.slice(pos + 1, endIdx).trim();
        nodes.push(<MathSpan key={`${keyPrefix}-m-${nodeIdx++}`} math={math} isBlock={false} />);
        pos = endIdx + 1;
        continue;
      }
    }

    // 3. \[ ... \] and \( ... \)
    if (text.startsWith('\\[', pos) && !isEscapedAt(text, pos)) {
      const endIdx = text.indexOf('\\]', pos + 2);
      if (endIdx !== -1) {
        flushPlain();
        nodes.push(<MathSpan key={`${keyPrefix}-m-${nodeIdx++}`} math={text.slice(pos + 2, endIdx).trim()} isBlock={true} />);
        pos = endIdx + 2;
        continue;
      }
    }
    if (text.startsWith('\\(', pos) && !isEscapedAt(text, pos)) {
      const endIdx = text.indexOf('\\)', pos + 2);
      if (endIdx !== -1) {
        flushPlain();
        nodes.push(<MathSpan key={`${keyPrefix}-m-${nodeIdx++}`} math={text.slice(pos + 2, endIdx).trim()} isBlock={false} />);
        pos = endIdx + 2;
        continue;
      }
    }

    // 4. Bare brace group { ... } with optional leading {\bf / \it / \color{...} / \Large ...}
    if (ch === '{' && !isEscapedAt(text, pos)) {
      const grp = extractBalancedGroupAt(text, pos, '{', '}');
      if (grp) {
        flushPlain();
        let inner = grp.content;
        const groupStyle = {};
        let isBold = false;
        let isItalic = false;

        // Parse leading font/color switches inside group: {\bf\color{red} text}
        let safety = 0;
        while (safety++ < 10) {
          const trimmedStart = inner.replace(/^\s+/, '');
          const sw = trimmedStart.match(/^\\(bf|bfseries|it|itshape|em|sl|slshape|rm|sf|tt|tiny|scriptsize|footnotesize|small|normalsize|large|Large|LARGE|huge|Huge)(?![a-zA-Z])/);
          if (sw) {
            const k = sw[1];
            if (k === 'bf' || k === 'bfseries') isBold = true;
            else if (k === 'it' || k === 'itshape' || k === 'em' || k === 'sl' || k === 'slshape') isItalic = true;
            else if (k === 'tt') groupStyle.fontFamily = 'monospace';
            else if (FONT_SIZE_MAP[k]) groupStyle.fontSize = FONT_SIZE_MAP[k];
            inner = trimmedStart.slice(sw[0].length).replace(/^\s+/, '');
            continue;
          }
          const colSw = trimmedStart.match(/^\\color(?:\[[^\]]*\])?\s*/);
          if (colSw) {
            const cGrp = extractBalancedGroupAt(trimmedStart, colSw[0].length, '{', '}');
            if (cGrp) {
              const mapped = mapLatexColor(cGrp.content);
              if (mapped) groupStyle.color = mapped;
              inner = trimmedStart.slice(cGrp.endPos).replace(/^\s+/, '');
              continue;
            }
          }
          break;
        }

        if (isBold) groupStyle.fontWeight = 700;
        if (isItalic) groupStyle.fontStyle = 'italic';

        const renderedChildren = renderLatexInlineNodes(inner, `${keyPrefix}-g-${nodeIdx}`);
        if (Object.keys(groupStyle).length > 0) {
          nodes.push(<span key={`${keyPrefix}-g-${nodeIdx++}`} style={groupStyle}>{renderedChildren}</span>);
        } else {
          nodes.push(<React.Fragment key={`${keyPrefix}-g-${nodeIdx++}`}>{renderedChildren}</React.Fragment>);
        }
        pos = grp.endPos;
        continue;
      }
    }

    // 5. Backslash commands
    if (ch === '\\') {
      // Top-level math environment
      if (text.startsWith('\\begin{', pos)) {
        const envMatch = text.slice(pos).match(MATH_ENV_REGEX);
        if (envMatch) {
          flushPlain();
          nodes.push(<MathSpan key={`${keyPrefix}-me-${nodeIdx++}`} math={envMatch[0]} isBlock={true} />);
          pos += envMatch[0].length;
          continue;
        }
      }

      // Escaped single symbols \& \_ \% \$ \# \{ \} \\ \, \; \: \! \<space>
      const nextCh = text[pos + 1];
      if (nextCh === '\\') {
        flushPlain();
        pos += 2;
        if (text[pos] === '[') {
          const opt = extractBalancedGroupAt(text, pos, '[', ']');
          if (opt) pos = opt.endPos;
        }
        nodes.push(<br key={`${keyPrefix}-br-${nodeIdx++}`} />);
        continue;
      }
      if (nextCh && '&_%#${}'.includes(nextCh)) {
        plainBuf += nextCh;
        pos += 2;
        continue;
      }
      if (nextCh && ',;:! '.includes(nextCh)) {
        plainBuf += nextCh === '!' ? '' : ' ';
        pos += 2;
        continue;
      }

      // Đặc thù casio580x có tên lệnh chứa chữ số (\exp2k, \mul10expk)
      const casioDigitMatch = text.slice(pos).match(/^\\(exp2k|mul10expk|CS580)\b/);
      if (casioDigitMatch) {
        const dCmd = casioDigitMatch[1];
        if (dCmd === 'CS580') {
          const arg = extractBalancedGroupAt(text, pos + casioDigitMatch[0].length, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<CasioKey key={`${keyPrefix}-ck-${nodeIdx++}`} label={arg.content.trim()} />);
            pos = arg.endPos;
            continue;
          }
        } else {
          flushPlain();
          nodes.push(<CasioKey key={`${keyPrefix}-ck-${nodeIdx++}`} label={CASIO_KEY_LABELS[dCmd]} />);
          pos += casioDigitMatch[0].length;
          continue;
        }
      }

      // Named control word \cmdName
      const cmdMatch = text.slice(pos).match(/^\\([a-zA-Z@]+)\*?/);
      if (cmdMatch) {
        const fullCmd = cmdMatch[0];
        const cmd = cmdMatch[1];
        let afterCmd = pos + fullCmd.length;

        // Phím Casio \onk, \shiftk, \key{...}
        if (CASIO_KEY_LABELS[cmd]) {
          flushPlain();
          nodes.push(<CasioKey key={`${keyPrefix}-ck-${nodeIdx++}`} label={CASIO_KEY_LABELS[cmd]} />);
          pos = afterCmd;
          if (text[pos] === ' ') pos++;
          continue;
        }
        if (cmd === 'key') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<CasioKey key={`${keyPrefix}-ck-${nodeIdx++}`} label={arg.content.trim()} />);
            pos = arg.endPos;
            continue;
          }
        }

        // Lệnh chọn font nhiều tham số (\fontsize{a}{b}, \usefont{a}{b}{c}{d})
        if (cmd === 'fontsize') {
          const a1 = extractBalancedGroupAt(text, afterCmd, '{', '}');
          const a2 = a1 ? extractBalancedGroupAt(text, a1.endPos, '{', '}') : null;
          if (a2) { pos = a2.endPos; continue; }
        }
        if (cmd === 'usefont') {
          let p = afterCmd;
          for (let g = 0; g < 4; g++) {
            const grp = extractBalancedGroupAt(text, p, '{', '}');
            if (!grp) { p = -1; break; }
            p = grp.endPos;
          }
          if (p !== -1) { pos = p; continue; }
        }

        // Orphan \heva{...} or \hoac{...}
        if (cmd === 'heva' || cmd === 'hoac') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<MathSpan key={`${keyPrefix}-hm-${nodeIdx++}`} math={`\\${cmd}{${arg.content}}`} isBlock={false} />);
            pos = arg.endPos;
            continue;
          }
        }

        // Linebreaks & spacing commands
        if (cmd === 'newline' || cmd === 'linebreak' || cmd === 'par') {
          flushPlain();
          if (cmd === 'par') nodes.push(<br key={`${keyPrefix}-pbr-${nodeIdx++}`} />);
          nodes.push(<br key={`${keyPrefix}-nbr-${nodeIdx++}`} />);
          pos = afterCmd;
          while (pos < text.length && text[pos] === ' ') pos++;
          continue;
        }
        if (cmd === 'qquad') { plainBuf += '        '; pos = afterCmd; continue; }
        if (cmd === 'quad') { plainBuf += '    '; pos = afterCmd; continue; }
        if (cmd === 'enspace' || cmd === 'thinspace') { plainBuf += ' '; pos = afterCmd; continue; }

        // Bold / Italic / Underline / Code
        if (cmd === 'textbf' || cmd === 'indam' || cmd === 'indamm' || cmd === 'inden' || cmd === 'ind') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<strong key={`${keyPrefix}-b-${nodeIdx++}`} style={{ fontWeight: 700 }}>{renderLatexInlineNodes(arg.content, `${keyPrefix}-b-${nodeIdx}`)}</strong>);
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'textit' || cmd === 'emph' || cmd === 'textsl') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<em key={`${keyPrefix}-i-${nodeIdx++}`}>{renderLatexInlineNodes(arg.content, `${keyPrefix}-i-${nodeIdx}`)}</em>);
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'underline' || cmd === 'uline' || cmd === 'uuline') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<u key={`${keyPrefix}-u-${nodeIdx++}`}>{renderLatexInlineNodes(arg.content, `${keyPrefix}-u-${nodeIdx}`)}</u>);
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'texttt') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(
              <code key={`${keyPrefix}-c-${nodeIdx++}`} style={{ fontFamily: 'monospace', background: 'rgba(148,163,184,0.16)', padding: '1px 5px', borderRadius: '4px', fontSize: '0.92em' }}>
                {renderLatexInlineNodes(arg.content, `${keyPrefix}-c-${nodeIdx}`)}
              </code>
            );
            pos = arg.endPos;
            continue;
          }
        }

        // Boxed inline commands
        if (cmd === 'fbox' || cmd === 'framebox' || cmd === 'boxed' || cmd === 'ovalbox' || cmd === 'shadowbox') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          while (text[scan] === '[') {
            const opt = extractBalancedGroupAt(text, scan, '[', ']');
            if (opt) scan = opt.endPos; else break;
          }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(
              <span
                key={`${keyPrefix}-bx-${nodeIdx++}`}
                style={{
                  display: 'inline-block',
                  border: '1px solid currentColor',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  margin: '0 2px',
                }}
              >
                {renderLatexInlineNodes(arg.content, `${keyPrefix}-bx-${nodeIdx}`)}
              </span>
            );
            pos = arg.endPos;
            continue;
          }
        }

        // Colored text & colorbox
        if (cmd === 'textcolor' || cmd === 'colorbox') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '[') {
            const opt = extractBalancedGroupAt(text, scan, '[', ']');
            if (opt) scan = opt.endPos;
          }
          const colorArg = extractBalancedGroupAt(text, scan, '{', '}');
          const bodyArg = colorArg ? extractBalancedGroupAt(text, colorArg.endPos, '{', '}') : null;
          if (colorArg && bodyArg) {
            flushPlain();
            const c = mapLatexColor(colorArg.content);
            const style = cmd === 'colorbox'
              ? { backgroundColor: c, padding: '1px 5px', borderRadius: '4px', display: 'inline-block' }
              : { color: c };
            nodes.push(<span key={`${keyPrefix}-cl-${nodeIdx++}`} style={style}>{renderLatexInlineNodes(bodyArg.content, `${keyPrefix}-cl-${nodeIdx}`)}</span>);
            pos = bodyArg.endPos;
            continue;
          }
        }

        // Unwrapped inline \color{teal}... when not inside braces
        if (cmd === 'color') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '[') {
            const opt = extractBalancedGroupAt(text, scan, '[', ']');
            if (opt) scan = opt.endPos;
          }
          const colorArg = extractBalancedGroupAt(text, scan, '{', '}');
          if (colorArg) {
            pos = colorArg.endPos;
            continue;
          }
        }

        // Scaling & resizing
        if (cmd === 'scalebox' || cmd === 'raisebox') {
          let scan = afterCmd;
          const a1 = extractBalancedGroupAt(text, scan, '{', '}');
          if (a1) {
            scan = a1.endPos;
            while (scan < text.length && /\s/.test(text[scan])) scan++;
            if (text[scan] === '[') { const o1 = extractBalancedGroupAt(text, scan, '[', ']'); if (o1) scan = o1.endPos; }
            if (text[scan] === '[') { const o2 = extractBalancedGroupAt(text, scan, '[', ']'); if (o2) scan = o2.endPos; }
            const body = extractBalancedGroupAt(text, scan, '{', '}');
            if (body) {
              flushPlain();
              nodes.push(<React.Fragment key={`${keyPrefix}-sc-${nodeIdx++}`}>{renderLatexInlineNodes(body.content, `${keyPrefix}-sc-${nodeIdx}`)}</React.Fragment>);
              pos = body.endPos;
              continue;
            }
          }
        }
        if (cmd === 'resizebox') {
          const w = extractBalancedGroupAt(text, afterCmd, '{', '}');
          const h = w ? extractBalancedGroupAt(text, w.endPos, '{', '}') : null;
          const body = h ? extractBalancedGroupAt(text, h.endPos, '{', '}') : null;
          if (body) {
            flushPlain();
            nodes.push(<React.Fragment key={`${keyPrefix}-rs-${nodeIdx++}`}>{renderLatexInlineNodes(body.content, `${keyPrefix}-rs-${nodeIdx}`)}</React.Fragment>);
            pos = body.endPos;
            continue;
          }
        }

        // Links \href{url}{label} & \url{url}
        if (cmd === 'href') {
          const u = extractBalancedGroupAt(text, afterCmd, '{', '}');
          const lbl = u ? extractBalancedGroupAt(text, u.endPos, '{', '}') : null;
          if (u && lbl) {
            flushPlain();
            nodes.push(
              <a key={`${keyPrefix}-hr-${nodeIdx++}`} href={u.content.trim()} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-color, #4f46e5)', textDecoration: 'underline' }}>
                {renderLatexInlineNodes(lbl.content, `${keyPrefix}-hr-${nodeIdx}`)}
              </a>
            );
            pos = lbl.endPos;
            continue;
          }
        }
        if (cmd === 'url') {
          const u = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (u) {
            flushPlain();
            nodes.push(
              <a key={`${keyPrefix}-ur-${nodeIdx++}`} href={u.content.trim()} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-color, #4f46e5)', textDecoration: 'underline' }}>
                {u.content.trim()}
              </a>
            );
            pos = u.endPos;
            continue;
          }
        }

        // ex_test & book decorations (\tron, \circled, \circEX, \circT, \circF, \boxmini...)
        if (cmd === 'tron' || cmd === 'circled' || cmd === 'circEX' || cmd === 'circTF' || cmd === 'circX') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '[') { const opt = extractBalancedGroupAt(text, scan, '[', ']'); if (opt) scan = opt.endPos; }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(
              <span
                key={`${keyPrefix}-cr-${nodeIdx++}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '1.4em',
                  height: '1.4em',
                  padding: '0 0.35em',
                  borderRadius: '9999px',
                  backgroundColor: cmd === 'tron' ? '#1d4ed8' : 'rgba(250, 204, 21, 0.35)',
                  color: cmd === 'tron' ? '#ffffff' : '#dc2626',
                  border: cmd === 'tron' ? 'none' : '1px solid #ef4444',
                  fontWeight: 700,
                  fontSize: '0.88em',
                  margin: '0 2px',
                  verticalAlign: 'middle',
                }}
              >
                {renderLatexInlineNodes(arg.content, `${keyPrefix}-cr-${nodeIdx}`)}
              </span>
            );
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'circT' || cmd === 'circF') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '[') { const opt = extractBalancedGroupAt(text, scan, '[', ']'); if (opt) scan = opt.endPos; }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            flushPlain();
            const isT = cmd === 'circT';
            nodes.push(
              <span key={`${keyPrefix}-ctf-${nodeIdx++}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', margin: '0 2px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '1.35em', height: '1.35em', padding: '0 4px', borderRadius: '9999px', backgroundColor: 'rgba(250,204,21,0.45)', border: '1px solid #dc2626', color: '#dc2626', fontWeight: 700, fontSize: '0.85em' }}>
                  {renderLatexInlineNodes(arg.content, `${keyPrefix}-ctf-${nodeIdx}`)}
                </span>
                <strong style={{ color: isT ? '#059669' : '#dc2626', fontSize: '0.85em' }}>{isT ? 'Đ' : 'S'}</strong>
              </span>
            );
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'boxmini' || cmd === 'boxminit' || cmd === 'squareEX') {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '[') { const opt = extractBalancedGroupAt(text, scan, '[', ']'); if (opt) scan = opt.endPos; }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(
              <span key={`${keyPrefix}-sq-${nodeIdx++}`} style={{ display: 'inline-block', border: '1.5px solid #0891b2', backgroundColor: 'rgba(8,145,178,0.06)', padding: '1px 7px', borderRadius: '4px', fontWeight: 700, margin: '0 2px' }}>
                {renderLatexInlineNodes(arg.content, `${keyPrefix}-sq-${nodeIdx}`)}
              </span>
            );
            pos = arg.endPos;
            continue;
          }
        }
        if (cmd === 'tagEX') {
          const arg = extractBalancedGroupAt(text, afterCmd, '{', '}');
          if (arg) {
            flushPlain();
            nodes.push(<React.Fragment key={`${keyPrefix}-tg-${nodeIdx++}`}> ({renderLatexInlineNodes(arg.content, `${keyPrefix}-tg-${nodeIdx}`)})</React.Fragment>);
            pos = arg.endPos;
            continue;
          }
        }

        // Pass-through 1-arg wrappers
        if (UNWRAP_ONE_ARG_CMDS.has(cmd)) {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          while (text[scan] === '[') { const opt = extractBalancedGroupAt(text, scan, '[', ']'); if (opt) scan = opt.endPos; else break; }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            flushPlain();
            const scStyle = cmd === 'textsc' ? { fontVariant: 'small-caps' } : cmd === 'textsf' ? { fontFamily: 'sans-serif' } : undefined;
            const inner = renderLatexInlineNodes(arg.content, `${keyPrefix}-un-${nodeIdx}`);
            nodes.push(scStyle ? <span key={`${keyPrefix}-un-${nodeIdx++}`} style={scStyle}>{inner}</span> : <React.Fragment key={`${keyPrefix}-un-${nodeIdx++}`}>{inner}</React.Fragment>);
            pos = arg.endPos;
            continue;
          }
        }

        // Skip layout commands with 1 arg
        if (SKIP_ONE_ARG_CMDS.has(cmd)) {
          let scan = afterCmd;
          while (scan < text.length && /\s/.test(text[scan])) scan++;
          if (text[scan] === '(') { const p = extractBalancedGroupAt(text, scan, '(', ')'); if (p) scan = p.endPos; }
          if (text[scan] === '[') { const opt = extractBalancedGroupAt(text, scan, '[', ']'); if (opt) scan = opt.endPos; }
          const arg = extractBalancedGroupAt(text, scan, '{', '}');
          if (arg) {
            pos = arg.endPos;
            continue;
          }
        }

        // Known standalone Unicode math/text symbols outside math mode
        if (UNICODE_MATH_SYMBOLS[cmd] !== undefined) {
          plainBuf += UNICODE_MATH_SYMBOLS[cmd];
          pos = afterCmd;
          // Consume trailing single space only if followed by a letter (LaTeX token delimiter)
          if (text[pos] === ' ' && /[a-zA-ZÀ-ỹ0-9]/.test(text[pos + 1] || '')) {
            plainBuf += ' ';
            pos++;
          }
          continue;
        }

        // Standalone 0-arg formatting switches (consume optional trailing whitespace)
        if (SKIP_NO_ARG_CMDS.has(cmd)) {
          pos = afterCmd;
          if (text[pos] === ' ') pos++;
          continue;
        }
      }
    }

    plainBuf += ch;
    pos++;
  }

  flushPlain();
  return nodes;
}
