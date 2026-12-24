import express from 'express';
import cors from 'cors';
import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import util from 'util';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { optimize as optimizeSvg } from 'svgo';

const HEAVY_SVG_THRESHOLD_BYTES = 300 * 1024; // 300 KB: ưu tiên giữ vector SVG sắc nét, chỉ chuyển sang PNG khi quá nặng

function optimizeCompiledSvg(rawSvg) {
  try {
    const result = optimizeSvg(rawSvg, {
      multipass: true,
      plugins: [
        {
          name: 'preset-default',
          params: {
            overrides: {
              cleanupIds: {
                minify: false,
                preservePrefixes: ['glyph', 'surface', 'clip'],
              },
              convertPathData: {
                floatPrecision: 2,
              },
              cleanupNumericValues: {
                floatPrecision: 2,
              },
            },
          },
        },
        'removeComments',
        'removeMetadata',
      ],
    });
    if (result && typeof result.data === 'string' && result.data.includes('<svg')) {
      return result.data;
    }
  } catch (err) {
    console.warn('[tikz-compiler] SVGO fallback:', err.message);
  }
  return rawSvg;
}

const execAsync = util.promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LATEX_PACKAGES_DIR = path.join(__dirname, 'latex_packages');

const PACKAGE_STY_FILES = fs.existsSync(LATEX_PACKAGES_DIR)
  ? fs.readdirSync(LATEX_PACKAGES_DIR).filter(f => f.endsWith('.sty'))
  : [];

// ==========================================
// Setup Cache Directory
// ==========================================
const CACHE_DIR = path.join(process.cwd(), 'tikz_cache');
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

// ==========================================
// Concurrency Queue (giới hạn luồng chạy đồng thời)
// ==========================================
class TaskQueue {
  constructor(concurrency) {
    this.concurrency = concurrency;
    this.running = 0;
    this.queue = [];
  }

  async add(taskFn) {
    if (this.running >= this.concurrency) {
      await new Promise(resolve => this.queue.push(resolve));
    }
    this.running++;
    try {
      return await taskFn();
    } finally {
      this.running--;
      if (this.queue.length > 0) {
        const next = this.queue.shift();
        next();
      }
    }
  }
}
// Cho phép cấu hình giới hạn luồng chạy đồng thời qua biến môi trường (mặc định là 3)
const CONCURRENCY_LIMIT = process.env.CONCURRENCY_LIMIT ? parseInt(process.env.CONCURRENCY_LIMIT) : 3;
const compilerQueue = new TaskQueue(CONCURRENCY_LIMIT);
console.log(`[tikz-compiler] Khởi tạo hàng đợi với số luồng đồng thời: ${CONCURRENCY_LIMIT}`);

const app = express();
const port = process.env.PORT || 3001;

// Enable CORS for frontend requests
app.use(cors());

// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));

// Hàm tiện ích: Đổi ID ngẫu nhiên cho thẻ SVG để tránh trùng lặp DOM trên web
function namespaceSvg(svgContent) {
  const uniqueId = Math.random().toString(36).substring(2, 9);
  return svgContent
    .replace(/id="([^"]+)"/g, `id="$1-${uniqueId}"`)
    .replace(/href="#([^"]+)"/g, `href="#$1-${uniqueId}"`)
    .replace(/url\(\s*#([^)]+)\s*\)/g, `url(#$1-${uniqueId})`);
}

// Lọc bỏ các lệnh không tương thích với standalone class
function isIncompatibleLine(trimmed) {
  return /^(?:\\(?:geometry|setlength|pagestyle|thispagestyle|fancyhf|fancyhead|fancyfoot|headheight|headsep|footskip|textheight|textwidth|topmargin|oddsidemargin|evensidemargin|marginpar|pagenumbering|newgeometry|restoregeometry|setcounter|stepcounter|refstepcounter|counterwithin|listenumerate|strictpagecheck|contentsmargin|maketitle|tableofcontents|title|author|date|begin\{document\}|end\{document\}|documentclass|font\\|DeclareMathVersion|SetSymbolFont|theoremstyle|theorembodyfont|theoremseparator|theoremheaderfont|newlength|newif|ghichep\w*|tatghichep|let\\widering|let\\myghichep|AnBangdapan|muclucchinh|colorlet\{tcbcol@|renewcommand\{\\(?:footrulewidth|headrulewidth|baselinestretch|nameex|thechapter|thesection|thesubsection|thesubsubsection|labelitemi+|labelenumi+|rmdefault|sfdefault|familydefault|tabcolsep)\b)|\\usepackage(?:\[.*?\])?\{(?:geometry|fancyhdr|lastpage|hyperref|titlesec|titletoc|titledot|tocloft|longtable|pdfpages|currfile|changepage|ex_test|vietnam|fouriernc|framed|xlop|polynom|lipsum|slashbox|tasks|qrcode|ifoddpage|tcolorbox|ex_tkz-euclide)\})/.test(trimmed);
}

// Trích nhóm ngoặc cân bằng bắt đầu tại openPos
function skipBalancedGroup(str, openPos, openCh = '{', closeCh = '}') {
  if (openPos < 0 || openPos >= str.length || str[openPos] !== openCh) return -1;
  let depth = 0;
  for (let i = openPos; i < str.length; i++) {
    let slashes = 0;
    for (let k = i - 1; k >= 0 && str[k] === '\\'; k--) slashes++;
    if (slashes % 2 === 1) continue;
    if (str[i] === openCh) depth++;
    else if (str[i] === closeCh) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function extractSafeTikzDeclarations(src) {
  const safePackagesBlacklist = /^(?:geometry|fancyhdr|lastpage|hyperref|titlesec|titletoc|titledot|tocloft|longtable|pdfpages|currfile|changepage|ex_test|vietnam|fouriernc|framed|xlop|polynom|lipsum|slashbox|tasks|qrcode|ifoddpage|tcolorbox|ex_tkz-euclide|tikz|xcolor|amsmath|amssymb)$/;
  const out = [];
  let i = 0;

  while (i < src.length) {
    // Bỏ qua comment %
    if (src[i] === '%' && (i === 0 || src[i - 1] !== '\\')) {
      const eol = src.indexOf('\n', i);
      i = eol === -1 ? src.length : eol + 1;
      continue;
    }

    if (src[i] === '\\') {
      const cmdMatch = src.slice(i).match(/^\\([a-zA-Z@]+)/);
      if (cmdMatch) {
        const cmd = cmdMatch[1];
        let pos = i + cmdMatch[0].length;
        const readNextGroups = (count) => {
          let p = pos;
          const args = [];
          while (p < src.length && args.length < count) {
            while (p < src.length && /[ \t\r\n]/.test(src[p])) p++;
            if (src[p] === '[') {
              const e = skipBalancedGroup(src, p, '[', ']');
              if (e === -1) break;
              args.push({ kind: 'opt', raw: src.slice(p, e), end: e });
              p = e;
            } else if (src[p] === '{') {
              const e = skipBalancedGroup(src, p, '{', '}');
              if (e === -1) break;
              args.push({ kind: 'brace', raw: src.slice(p + 1, e - 1), end: e });
              p = e;
            } else break;
          }
          return { args, end: p };
        };

        if (cmd === 'usepackage') {
          const { args, end } = readNextGroups(2);
          const braceArg = args.find(a => a.kind === 'brace');
          if (braceArg) {
            const optArg = args.find(a => a.kind === 'opt');
            const pkgs = braceArg.raw.split(',').map(s => s.trim()).filter(Boolean);
            const allowed = pkgs.filter(p => !safePackagesBlacklist.test(p));
            if (allowed.length > 0) {
              out.push(`\\usepackage${optArg ? optArg.raw : ''}{${allowed.join(',')}}`);
            }
            i = end;
            continue;
          }
        } else if (cmd === 'usetikzlibrary' || cmd === 'usepgfplotslibrary' || cmd === 'pgfplotsset' || cmd === 'tikzset') {
          const { args, end } = readNextGroups(1);
          if (args.length > 0) {
            // Bỏ qua tikzset chứa font/header đặc thù nếu có \@ hoặc \damEX
            const chunk = src.slice(i, end);
            if (!chunk.includes('damEX') && !chunk.includes('HLButlong')) {
              out.push(chunk);
            }
            i = end;
            continue;
          }
        } else if (cmd === 'definecolor' || cmd === 'providecolor') {
          const { args, end } = readNextGroups(3);
          if (args.length === 3) {
            out.push(src.slice(i, end));
            i = end;
            continue;
          }
        } else if (cmd === 'colorlet') {
          const { args, end } = readNextGroups(2);
          if (args.length === 2 && !args[0].raw.includes('tcbcol@')) {
            out.push(src.slice(i, end));
            i = end;
            continue;
          }
        } else if (cmd === 'def') {
          const defMatch = src.slice(i).match(/^\\def\s*\\([a-zA-Z]+)\s*\{([^}]*)\}/);
          if (defMatch && /^(mau[A-Za-z]+|nen[A-Za-z]+|vec|overrightarrow|colorInterval|skipInterval)$/.test(defMatch[1])) {
            out.push(defMatch[0]);
            i += defMatch[0].length;
            continue;
          }
        } else if (cmd === 'newcommand' || cmd === 'providecommand') {
          const ncMatch = src.slice(i).match(/^\\(?:newcommand|providecommand)\s*\{\\(hoac|heva|sh)\}/);
          if (ncMatch) {
            const p0 = i + ncMatch[0].length;
            let p = p0;
            while (p < src.length && /[ \t\r\n]/.test(src[p])) p++;
            if (src[p] === '[') { const e = skipBalancedGroup(src, p, '[', ']'); if (e !== -1) p = e; }
            while (p < src.length && /[ \t\r\n]/.test(src[p])) p++;
            if (src[p] === '{') {
              const e = skipBalancedGroup(src, p, '{', '}');
              if (e !== -1) { out.push(src.slice(i, e)); i = e; continue; }
            }
          }
        }
      }
    }
    i++;
  }
  return out.join('\n');
}

// Giải quyết \input{...}: đọc file, lọc lệnh không tương thích với standalone
function resolveAndSanitizePreamble(preamble) {
  if (!preamble) return '';
  // Giải quyết tất cả \input{...} trước
  const expanded = preamble.split('\n').map((line) => {
    const trimmed = line.trim();
    const inputMatch = trimmed.match(/^\\input\{(.+?)\}$/);
    if (!inputMatch) return line;
    const rawInputPath = inputMatch[1].replace(/\\/g, '/');
    const fallbackPkgPath = path.join(LATEX_PACKAGES_DIR, path.basename(rawInputPath));
    const resolvedPath = fs.existsSync(rawInputPath)
      ? rawInputPath
      : (fs.existsSync(fallbackPkgPath) ? fallbackPkgPath : null);
    try {
      if (resolvedPath) {
        return fs.readFileSync(resolvedPath, 'utf8');
      }
    } catch { /* ignore missing */ }
    return `% WARNING: File not found: ${rawInputPath}`;
  }).join('\n');

  // Nếu là file khai báo sách/đề đầy đủ (chứa titlesec, fancyhdr, AddToHook, ex_test, tcolorbox...)
  // thì trích lọc an toàn chỉ lấy packages/libraries/colors/tikzset/math-macros tương thích standalone
  if (/\\(?:titleformat|titlecontents|fancyhf|AddToHook|newtcolorbox|ghichep|usepackage(?:\[[^\]]*\])?\{ex_test\})/.test(expanded)) {
    return extractSafeTikzDeclarations(expanded);
  }

  return expanded
    .split('\n')
    .filter((line) => !isIncompatibleLine(line.trim()))
    .join('\n');
}

const BOOK_DEFAULT_COLORS = `
\\@ifundefinedcolor{myblue}{\\definecolor{myblue}{RGB}{0,90,170}}{}
\\@ifundefinedcolor{darkmidnightblue}{\\definecolor{darkmidnightblue}{RGB}{0,51,102}}{}
\\@ifundefinedcolor{colexam}{\\colorlet{colexam}{red!75!black}}{}
\\@ifundefinedcolor{mybluei}{\\definecolor{mybluei}{RGB}{5,0,100}}{}
\\@ifundefinedcolor{chapnumberbg}{\\definecolor{chapnumberbg}{RGB}{26,40,105}}{}
\\@ifundefinedcolor{chapname}{\\definecolor{chapname}{RGB}{100,117,158}}{}
`;

const BOOK_COMPATIBILITY_MACROS = `
\\providecommand{\\mauVD}{magenta!90!black}
\\providecommand{\\mauEX}{violet}
\\providecommand{\\mauBT}{orange!80!black}
\\providecommand{\\maucham}{cyan}
\\providecommand{\\mauVIDU}{green!70!black}
\\providecommand{\\mauLUYENTAP}{orange!70!black}
\\providecommand{\\mauVANDUNG}{cyan}
\\providecommand{\\mauBAITAP}{magenta}
\\providecommand{\\mauchuong}{cyan}
\\providecommand{\\maufoot}{magenta}
\\providecommand{\\mauphan}{\\mauchuong}
\\providecommand{\\maubai}{red!70!black}
\\providecommand{\\maudang}{violet}
\\providecommand{\\mauVuong}{cyan}
\\providecommand{\\mauLG}{magenta}
\\providecommand{\\nenLG}{cyan}
\\providecommand{\\vv}[1]{\\vec{#1}}
\\providecommand{\\hoac}[1]{\\left[\\begin{aligned}#1\\end{aligned}\\right.}
\\providecommand{\\heva}[1]{\\left\\{\\begin{aligned}#1\\end{aligned}\\right.}
\\providecommand{\\sh}[1]{\\text{#1}}
\\providecommand{\\dangersign}[1][2ex]{\\triangle}
\\tikzset{
  laphuong/.pic={\\path[pic actions,line join=round] (0,0)--++(27.5:r)--++(152.5:r)--+(-152.5:r)--cycle (0,0)--++(0,-r)--++(152.5:r)--+(0,r)--cycle (0,0)--++(0,-r)--++(27.5:r)--+(0,r)--cycle;},
  ghichep vline/.style={draw=black!55, line width=0.6pt},
  ghichep dline/.style={draw=black!45, line width=0.5pt, dash pattern=on 0.6pt off 2.2pt}
}
% Bộ vẽ khoảng / đoạn trên trục số từ ex_test.sty
\\providecommand{\\colorInterval}{black}
\\providecommand{\\skipInterval}{0.4cm}
\\providecommand{\\pre}{0}
\\providecommand{\\next}{2}
\\providecommand{\\Interval}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (#2,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (#4,0);
  \\draw[color=\\colorInterval] decorate[decoration={ticks,amplitude=3pt,segment length=1mm}] {(a)--(b)};
}
\\providecommand{\\IntervalR}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (#2,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (#4,0);
  \\draw decorate[decoration={markings,mark=between positions 0 and 1 step 1mm with {\\draw[color=\\colorInterval] (-3pt,-3pt) -- (3pt,3pt);}}] {(a)--(b)};
}
\\providecommand{\\IntervalL}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (#2,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (#4,0);
  \\draw decorate[decoration={markings,mark=between positions 0 and 1 step 1mm with {\\draw[color=\\colorInterval] (-3pt,3pt) -- (3pt,-3pt);}}] {(a)--(b)};
}
\\providecommand{\\IntervalLF}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (#2,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (#4,0);
  \\fill[pattern=north west lines,pattern color=\\colorInterval](#2,-3pt)rectangle(#4,3pt);
}
\\providecommand{\\IntervalRF}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (#2,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (#4,0);
  \\fill[pattern=north east lines,pattern color=\\colorInterval](#2,-3pt)rectangle(#4,3pt);
}
\\providecommand{\\IntervalLR}[2]{\\def\\pre{#1}\\def\\next{#2}}
\\providecommand{\\IntervalG}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (\\pre,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (\\next,0);
  \\draw[color=\\colorInterval] decorate[decoration={ticks,amplitude=3pt,segment length=1mm}] {(a)--(b)};
}
\\providecommand{\\IntervalGL}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (\\pre,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (\\next,0);
  \\draw decorate[decoration={markings,mark=between positions 0 and 1 step 1mm with {\\draw[color=\\colorInterval] (-3pt,3pt) -- (3pt,-3pt);}}] {(a)--(b)};
}
\\providecommand{\\IntervalGR}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (\\pre,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (\\next,0);
  \\draw decorate[decoration={markings,mark=between positions 0 and 1 step 1mm with {\\draw[color=\\colorInterval] (-3pt,-3pt) -- (3pt,3pt);}}] {(a)--(b)};
}
\\providecommand{\\IntervalGLF}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (\\pre,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (\\next,0);
  \\fill[pattern=north west lines,pattern color=\\colorInterval](\\pre,-3pt)rectangle(\\next,3pt);
}
\\providecommand{\\IntervalGRF}[4]{%
  \\coordinate [label={center:$#1$},label=below:$\\rule{0pt}{\\skipInterval}#2$] (a) at (\\pre,0);
  \\coordinate [label={center:$#3$},label=below:$\\rule{0pt}{\\skipInterval}#4$] (b) at (\\next,0);
  \\fill[pattern=north east lines,pattern color=\\colorInterval](\\pre,-3pt)rectangle(\\next,3pt);
}
`;

export function buildTikzStandaloneDocument(tikzCode, preamble = '') {
  const defaultPreamble = `\\usepackage{amsmath,amssymb,mathrsfs}
\\usepackage[table]{xcolor}
\\usepackage{tikz}
\\usepackage{tkz-tab}
\\usepackage{tkz-euclide}
\\usepackage{tikz-3dplot}
\\usepackage{pgfplots}
\\pgfplotsset{compat=1.9}
\\usepgfplotslibrary{fillbetween}
\\usepackage{ex_tkz-euclide}
\\usetikzlibrary{calc,intersections,angles,quotes,patterns,positioning,arrows,arrows.meta,decorations.pathreplacing,decorations.markings,decorations.pathmorphing,decorations.text,shapes,shapes.geometric,shapes.misc,shadows,fadings,shadings,through,math,matrix,chains}`;

  const rawPreamble = preamble && preamble.trim().length > 0
    ? preamble.trim()
    : defaultPreamble;

  const cleanPreamble = resolveAndSanitizePreamble(rawPreamble);

  const hasTkzEuclide = /tkz-euclide/.test(cleanPreamble);
  const tkzAltitudeShim = `\\makeatletter
\\@ifundefined{tkzDrawAltitude}{%
  \\def\\tkzDrawAltitude[#1](#2,#3,#4){\\tkzDefPointBy[projection=onto #2--#4](#3)\\tkzDrawSegment[#1](#3,tkzPointResult)}%
}{}
\\makeatother\n`;
  const autoExTkz = (hasTkzEuclide ? '' : '\\usepackage{tkz-euclide}\n') +
    tkzAltitudeShim +
    '\\usepackage{ex_tkz-euclide}\n';

  const fixedTikzCode = tikzCode
    .replace(/\/\s*[+-]?\s*\$\$\s*([,}])/g, '/$1')
    .replace(/\xA0/g, ' ')
    .replace(/(?<!line\s)\bjoin\s*=\s*(round|bevel|miter)\b/gi, 'line join=$1')
    .replace(/(?<!line\s)\bcap\s*=\s*(round|butt|rect)\b/gi, 'line cap=$1')
    .replace(/font=\\footnotesize/g, '')
    .replace(/\\overrightarrow/g, '\\vec');

  return `\\PassOptionsToPackage{table}{xcolor}
\\documentclass[tikz,margin=2mm]{standalone}
\\usepackage[utf8]{inputenc}
\\usepackage[T5]{fontenc}
\\usepackage{amsmath,amssymb}
\\usepackage[table]{xcolor}
\\usepackage{tikz}
\\usetikzlibrary{calc,intersections,angles,quotes,patterns,positioning,arrows,arrows.meta,decorations.pathreplacing,decorations.markings,shapes.geometric,math}
\\makeatletter
${BOOK_DEFAULT_COLORS}
\\makeatother
${cleanPreamble}
${autoExTkz}\\makeatletter
${BOOK_COMPATIBILITY_MACROS}
\\makeatother
\\begin{document}
${fixedTikzCode}
\\end{document}
`;
}

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    svgo: true,
    concurrency: CONCURRENCY_LIMIT,
    packages: PACKAGE_STY_FILES.length,
  });
});

app.post('/api/compile-tikz', async (req, res) => {
  try {
    const { tikzCode, preamble } = req.body;
    
    if (!tikzCode) {
      return res.status(400).json({ error: 'tikzCode is required' });
    }

    const texContent = buildTikzStandaloneDocument(tikzCode, preamble);
    
    // ==========================================
    // 1. Kiểm tra Cache (SVG tối ưu hoặc PNG @2x cho hình nặng)
    // ==========================================
    const hash = crypto.createHash('md5').update(texContent).digest('hex');
    const cachedPngPath = path.join(CACHE_DIR, `${hash}.png`);
    const cachedSvgPath = path.join(CACHE_DIR, `${hash}.svg`);
    
    if (fs.existsSync(cachedPngPath)) {
      const pngBuf = fs.readFileSync(cachedPngPath);
      const base64 = pngBuf.toString('base64');
      console.log(`[Cache Hit PNG] Trả về ảnh nén từ cache: ${hash} (${Math.round(pngBuf.length / 1024)} KB)`);
      return res.json({
        format: 'png',
        contentType: 'image/png',
        base64,
        dataUrl: `data:image/png;base64,${base64}`,
        bytes: pngBuf.length,
      });
    }

    if (fs.existsSync(cachedSvgPath)) {
      const svgText = fs.readFileSync(cachedSvgPath, 'utf8');
      console.log(`[Cache Hit SVG] Trả về ảnh từ cache: ${hash} (${Math.round(Buffer.byteLength(svgText, 'utf8') / 1024)} KB)`);
      return res.json({
        format: 'svg',
        contentType: 'image/svg+xml',
        svg: namespaceSvg(svgText),
        bytes: Buffer.byteLength(svgText, 'utf8'),
      });
    }
    
    // ==========================================
    // 2. Nếu chưa có cache, đưa vào Hàng đợi (Queue)
    // ==========================================
    console.log(`[Cache Miss] Đưa vào hàng đợi biên dịch: ${hash}`);
    const compileTask = async () => {
      let tmpDir;
      try {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tikz-'));
        const texFile = path.join(tmpDir, 'main.tex');
        const pdfFile = path.join(tmpDir, 'main.pdf');
        const svgFile = path.join(tmpDir, 'main.svg');
        const pngPrefix = path.join(tmpDir, 'main_hi');

        fs.writeFileSync(texFile, texContent);
        // Sao chép các gói .sty nội bộ (casio580x, ex_tkz-euclide, ex_test) vào thư mục biên dịch
        for (const styName of PACKAGE_STY_FILES) {
          fs.copyFileSync(path.join(LATEX_PACKAGES_DIR, styName), path.join(tmpDir, styName));
        }

        // Biên dịch ra PDF (có timeout 60 giây để cho phép server cấu hình thấp kịp chạy)
        try {
          await execAsync(`pdflatex -interaction=nonstopmode -halt-on-error -output-directory=${tmpDir} ${texFile}`, {
            timeout: 60000,
            cwd: tmpDir,
          });
        } catch (compileErr) {
          const logFile = path.join(tmpDir, 'main.log');
          let errorDetail = compileErr.message || 'Compilation failed';
          if (fs.existsSync(logFile)) {
            const logContent = fs.readFileSync(logFile, 'utf8');
            const errorLines = logContent.match(/^!.*$/gm);
            if (errorLines && errorLines.length > 0) {
              errorDetail = errorLines.slice(0, 3).join('\n');
            } else {
              // Get the last 10 lines of the log to understand the failure
              const allLines = logContent.split('\n');
              const lastLines = allLines.slice(Math.max(allLines.length - 15, 0)).join('\n');
              errorDetail = `LaTeX Log (No ! error):\n${lastLines}`;
            }
          }
          throw new Error(errorDetail);
        }
        
        // Chuyển đổi PDF sang SVG và nén bằng SVGO
        await execAsync(`pdftocairo -svg ${pdfFile} ${svgFile}`, { timeout: 30000 });
        
        const rawSvgContent = fs.readFileSync(svgFile, 'utf8');
        const optimizedSvg = optimizeCompiledSvg(rawSvgContent);
        const optimizedBytes = Buffer.byteLength(optimizedSvg, 'utf8');

        // Nếu SVG sau nén vẫn vượt ngưỡng 300 KB (đồ thị/tô bóng cực nặng), tự động xuất PNG nét cao 350 DPI
        if (optimizedBytes > HEAVY_SVG_THRESHOLD_BYTES) {
          try {
            await execAsync(`pdftocairo -png -r 350 -singlefile ${pdfFile} ${pngPrefix}`, { timeout: 30000 });
            const pngPath = `${pngPrefix}.png`;
            if (fs.existsSync(pngPath)) {
              const pngBuf = fs.readFileSync(pngPath);
              if (pngBuf.length > 0 && pngBuf.length < optimizedBytes) {
                fs.writeFileSync(cachedPngPath, pngBuf);
                const base64 = pngBuf.toString('base64');
                console.log(`[Cache Saved PNG] Hình nặng (${Math.round(optimizedBytes / 1024)} KB SVG -> ${Math.round(pngBuf.length / 1024)} KB PNG): ${hash}`);
                return {
                  format: 'png',
                  contentType: 'image/png',
                  base64,
                  dataUrl: `data:image/png;base64,${base64}`,
                  bytes: pngBuf.length,
                };
              }
            }
          } catch (pngErr) {
            console.warn('[tikz-compiler] PNG fallback failed, keeping optimized SVG:', pngErr.message);
          }
        }
        
        // Lưu SVG tối ưu vào bộ nhớ đệm
        fs.writeFileSync(cachedSvgPath, optimizedSvg);
        console.log(`[Cache Saved SVG] ${Math.round(Buffer.byteLength(rawSvgContent, 'utf8') / 1024)} KB -> ${Math.round(optimizedBytes / 1024)} KB (${hash})`);
        
        return {
          format: 'svg',
          contentType: 'image/svg+xml',
          svg: namespaceSvg(optimizedSvg),
          bytes: optimizedBytes,
        };
      } finally {
        if (tmpDir) {
          try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          } catch (e) { }
        }
      }
    };

    const result = await compilerQueue.add(compileTask);
    res.json(result);
    
  } catch (err) {
    console.error('TikZ Compilation Error:', err);
    res.status(500).json({ error: err.message || 'Compilation failed' });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  app.listen(port, () => {
    console.log(`TikZ compilation backend listening at http://localhost:${port}`);
  });
}

