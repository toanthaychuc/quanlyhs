// Bộ xử lý và chuẩn hóa toàn diện theo ex_test.sty và LaTeX chuẩn

export const stripLatexComments = (text = '') => {
  if (!text) return '';
  return text
    .replace(/(^|[^\\])%(?!\s*\[).*$/gm, '$1')
    .trim();
};

// Chuẩn hóa và làm sạch câu hỏi (xóa bỏ \par thừa, chuẩn hóa dấu phẩy số thập phân 7,2)
export const cleanQuestionObj = (q) => {
  if (!q) return q;
  let content = (q.content || '')
    .replace(/\\par\s*$/gi, '')
    .replace(/\\par\s*(?=\\shortans)/gi, '')
    .trim();
  if (content === '\\par') content = '';

  let correctAnswer = q.correctAnswer || '';
  if (q.questionType === 'short_answer') {
    correctAnswer = String(correctAnswer)
      .replace(/\{,\}/g, ',')
      .replace(/\$/g, '')
      .trim();
  }

  return {
    ...q,
    content,
    correctAnswer
  };
};

// Kiểm tra ký tự tại pos có bị escape bởi số lẻ dấu '\' phía trước không
export const isEscapedAt = (str, pos) => {
  let backslashes = 0;
  for (let i = pos - 1; i >= 0 && str[i] === '\\'; i--) {
    backslashes++;
  }
  return backslashes % 2 === 1;
};

// Trích xuất một nhóm cân bằng {...} hoặc [...] bắt đầu từ startPos (bỏ qua khoảng trắng)
export const extractBalancedGroupAt = (str, fromPos, openCh = '{', closeCh = '}') => {
  let pos = fromPos;
  while (pos < str.length && /\s/.test(str[pos])) pos++;
  if (pos >= str.length || str[pos] !== openCh) return null;

  let depth = 0;
  const startContent = pos + 1;
  for (let i = pos; i < str.length; i++) {
    if (str[i] === openCh && !isEscapedAt(str, i)) {
      depth++;
    } else if (str[i] === closeCh && !isEscapedAt(str, i)) {
      depth--;
      if (depth === 0) {
        return {
          content: str.slice(startContent, i),
          startPos: pos,
          endPos: i + 1
        };
      }
    }
  }
  return null;
};

export const extractBracedBlocks = (text = '') => {
  const list = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{' && !isEscapedAt(text, i)) {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (text[i] === '}' && !isEscapedAt(text, i)) {
      depth--;
      if (depth === 0 && start !== -1) {
        list.push(text.slice(start, i));
        start = -1;
      }
    }
  }
  return list;
};

// Hàm bóc tách cấu trúc \immini / \imminiL kèm mọi tham số tuỳ chọn [thm], [d], [1]...
export const parseImminiBlock = (text = '', startFrom = 0, { allowPartial = false } = {}) => {
  if (!text) return null;
  const sub = text.slice(startFrom);
  const match = sub.match(/\\(?:immini|imminiL)\b/);
  if (!match) return null;
  const imIdx = startFrom + match.index;
  const isLeftMode = match[0] === '\\imminiL';

  let pos = imIdx + match[0].length;
  // Bỏ qua khoảng trắng và toàn bộ các ngoặc vuông tuỳ chọn [thm], [d], [1]...
  while (pos < text.length) {
    if (/\s/.test(text[pos])) {
      pos++;
    } else if (text[pos] === '[') {
      const optGroup = extractBalancedGroupAt(text, pos, '[', ']');
      if (optGroup) pos = optGroup.endPos;
      else break;
    } else {
      break;
    }
  }

  const firstArg = extractBalancedGroupAt(text, pos, '{', '}');
  if (!firstArg) {
    if (!allowPartial) return null;
    return {
      imIdx,
      fullEndPos: pos,
      isLeftMode,
      leftPart: null,
      rightPart: null,
      malformed: true,
      beforeText: text.slice(0, imIdx),
      afterText: text.slice(pos)
    };
  }

  const secondArg = extractBalancedGroupAt(text, firstArg.endPos, '{', '}');
  if (!secondArg) {
    if (!allowPartial) return null;
    return {
      imIdx,
      fullEndPos: firstArg.endPos,
      isLeftMode,
      leftPart: firstArg.content,
      rightPart: null,
      singleArg: true,
      beforeText: text.slice(0, imIdx),
      afterText: text.slice(firstArg.endPos)
    };
  }

  return {
    imIdx,
    fullEndPos: secondArg.endPos,
    isLeftMode,
    leftPart: firstArg.content,
    rightPart: secondArg.content,
    beforeText: text.slice(0, imIdx),
    afterText: text.slice(secondArg.endPos)
  };
};

// Hàm thay thế các macro LaTeX có dấu ngoặc nhọn {...} lồng nhau cân bằng (hỗ trợ bỏ qua [opt])
export const replaceMacroWithBraces = (text, macroName, transformFn, allowOptionalBracket = false) => {
  let result = '';
  let i = 0;
  let centerGuard = 0;
  while (i < text.length && centerGuard++ < 500) {
    const idx = text.indexOf(macroName, i);
    if (idx === -1) {
      result += text.slice(i);
      break;
    }

    // Đảm bảo match đúng tên lệnh (không khớp tiền tố của lệnh dài hơn)
    const charAfter = text[idx + macroName.length];
    if (charAfter && /[a-zA-Z]/.test(charAfter)) {
      result += text.slice(i, idx + macroName.length);
      i = idx + macroName.length;
      continue;
    }

    result += text.slice(i, idx);
    let scanPos = idx + macroName.length;
    while (scanPos < text.length && /\s/.test(text[scanPos])) scanPos++;

    if (allowOptionalBracket && text[scanPos] === '[') {
      const opt = extractBalancedGroupAt(text, scanPos, '[', ']');
      if (opt) {
        scanPos = opt.endPos;
        while (scanPos < text.length && /\s/.test(text[scanPos])) scanPos++;
      }
    }

    const argGroup = extractBalancedGroupAt(text, scanPos, '{', '}');
    if (!argGroup) {
      result += macroName;
      i = idx + macroName.length;
      continue;
    }

    let trailingMath = '';
    let nextIdx = argGroup.endPos;
    const remaining = text.slice(nextIdx);
    const trailingMatch = remaining.match(/^(\s*\\(?:Rightarrow|Leftrightarrow|=)\s*[^$\n\r]+)/);
    if (trailingMatch) {
      trailingMath = trailingMatch[1];
      nextIdx += trailingMatch[0].length;
    }

    result += transformFn(argGroup.content, trailingMath);
    i = nextIdx;
  }
  return result;
};

export const replaceTwoArgMacro = (text, macroName, transformFn, allowOptionalBracket = false) => {
  let result = '';
  let i = 0;
  let centerGuard = 0;
  while (i < text.length && centerGuard++ < 500) {
    const idx = text.indexOf(macroName, i);
    if (idx === -1) {
      result += text.slice(i);
      break;
    }

    const charAfter = text[idx + macroName.length];
    if (charAfter && /[a-zA-Z]/.test(charAfter)) {
      result += text.slice(i, idx + macroName.length);
      i = idx + macroName.length;
      continue;
    }

    result += text.slice(i, idx);
    let scanPos = idx + macroName.length;
    while (scanPos < text.length && /\s/.test(text[scanPos])) scanPos++;

    if (allowOptionalBracket && text[scanPos] === '[') {
      const opt = extractBalancedGroupAt(text, scanPos, '[', ']');
      if (opt) {
        scanPos = opt.endPos;
        while (scanPos < text.length && /\s/.test(text[scanPos])) scanPos++;
      }
    }

    const arg1 = extractBalancedGroupAt(text, scanPos, '{', '}');
    if (!arg1) {
      result += macroName;
      i = idx + macroName.length;
      continue;
    }

    const arg2 = extractBalancedGroupAt(text, arg1.endPos, '{', '}');
    if (!arg2) {
      result += text.slice(idx, arg1.endPos);
      i = arg1.endPos;
      continue;
    }

    result += transformFn(arg1.content, arg2.content);
    i = arg2.endPos;
  }
  return result;
};

// Xóa bỏ các khai báo preamble/macro không render nội dung (hỗ trợ nhiều cặp {...} và [...])
const stripDeclarationMacro = (text, regexPattern, argSpecs) => {
  const regex = new RegExp(regexPattern, 'g');
  let result = '';
  let pos = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index < pos) continue;
    result += text.slice(pos, match.index);
    let scan = match.index + match[0].length;

    for (const spec of argSpecs) {
      while (scan < text.length && /\s/.test(text[scan])) scan++;
      if (spec === '?[]' && text[scan] === '[') {
        const g = extractBalancedGroupAt(text, scan, '[', ']');
        if (g) scan = g.endPos;
      } else if (spec === '{}') {
        if (text[scan] === '{') {
          const g = extractBalancedGroupAt(text, scan, '{', '}');
          if (g) scan = g.endPos;
        } else if (text[scan] === '\\') {
          // Hỗ trợ \renewcommand\arraystretch{1.3} hoặc \def\dotEX{}
          const cmdMatch = text.slice(scan).match(/^\\[a-zA-Z@]+/);
          if (cmdMatch) scan += cmdMatch[0].length;
        }
      }
    }

    pos = scan;
    regex.lastIndex = scan;
  }

  result += text.slice(pos);
  return result;
};

export const extractBalancedTabulars = (text) => {
  const beginRegex = /\\begin\{(tabular\*?|xtabular\*?|longtable\*?)\}/gi;
  const blocks = [];
  let result = '';
  let lastIdx = 0;

  let match;
  while ((match = beginRegex.exec(text)) !== null) {
    const beginIdx = match.index;
    if (beginIdx < lastIdx) continue;

    result += text.slice(lastIdx, beginIdx);

    const envName = match[1];
    let pos = beginIdx + match[0].length;

    // Bỏ qua tuỳ chọn [t], [b], v.v.
    while (pos < text.length && /\s/.test(text[pos])) pos++;
    if (text[pos] === '[') {
      const opt = extractBalancedGroupAt(text, pos, '[', ']');
      if (opt) pos = opt.endPos;
    }

    // Với tabular*: bỏ qua width {len} trước {cols}
    if (envName.toLowerCase().startsWith('tabular*')) {
      const widthArg = extractBalancedGroupAt(text, pos, '{', '}');
      if (widthArg) pos = widthArg.endPos;
    }

    // Bỏ qua định nghĩa cột {cols}, có thể lồng ngoặc nhọn như {*{3}{c}}
    const colArg = extractBalancedGroupAt(text, pos, '{', '}');
    if (colArg) pos = colArg.endPos;

    const contentStart = pos;
    let depth = 1;
    let contentEnd = -1;
    let fullEnd = -1;

    const anyBeginRegex = /\\begin\{(?:tabular\*?|xtabular\*?|longtable\*?)\}/gi;
    const anyEndRegex = /\\end\{(?:tabular\*?|xtabular\*?|longtable\*?)\}/gi;

    let scanPos = contentStart;

    while (scanPos < text.length) {
      anyBeginRegex.lastIndex = scanPos;
      anyEndRegex.lastIndex = scanPos;

      const nextBegin = anyBeginRegex.exec(text);
      const nextEnd = anyEndRegex.exec(text);

      if (!nextEnd) break;

      if (nextBegin && nextBegin.index < nextEnd.index) {
        depth++;
        scanPos = nextBegin.index + nextBegin[0].length;
      } else {
        depth--;
        if (depth === 0) {
          contentEnd = nextEnd.index;
          fullEnd = nextEnd.index + nextEnd[0].length;
          break;
        }
        scanPos = nextEnd.index + nextEnd[0].length;
      }
    }

    if (fullEnd !== -1) {
      const content = text.slice(contentStart, contentEnd);
      const placeholder = `__TABULAR_RAW_BLOCK_${blocks.length}__`;
      blocks.push({
        envName,
        content
      });
      result += placeholder;
      lastIdx = fullEnd;
      beginRegex.lastIndex = fullEnd;
    } else {
      result += text.slice(beginIdx, beginIdx + match[0].length);
      lastIdx = beginIdx + match[0].length;
    }
  }

  result += text.slice(lastIdx);
  return { text: result, blocks };
};

export const normalizeLatexString = (str = '') => {
  if (!str) return '';

  let text = stripLatexComments(String(str).normalize('NFC'));

  // Khử các khoảng trắng/tab thụt lề thừa từ source code LaTeX ở đầu mỗi dòng
  text = text.replace(/^[ \t]+/gm, '');

  // [BẢO VỆ TIKZ ĐÃ ĐƯỢC TAG TRƯỚC ĐÓ] (khi gọi lại normalizeLatexString trên cell của bảng)
  const protectedTikzBlocks = [];
  text = text.replace(/__BEGIN_TIKZ__([\s\S]*?)__END_TIKZ__/g, (match, inner) => {
    protectedTikzBlocks.push(inner.trim());
    return `__TIKZ_RAW_BLOCK_${protectedTikzBlocks.length - 1}__`;
  });

  // 0. Xử lý các dạng \immini, \imminiL kèm mọi tuỳ chọn [thm], [d]... (resilient với khối thiếu arg)
  let imSearchStart = 0;
  let imGuard = 0;
  while (imGuard++ < 100) {
    const imData = parseImminiBlock(text, imSearchStart, { allowPartial: true });
    if (!imData) break;

    if (imData.malformed) {
      // Bỏ token \immini lỗi để không lọt ra văn bản
      text = text.slice(0, imData.imIdx) + text.slice(imData.fullEndPos);
      imSearchStart = imData.imIdx;
      continue;
    }

    if (imData.singleArg) {
      // Nếu chỉ có 1 đối số {...}, giữ lại nội dung bên trong
      const unwrapped = imData.leftPart.trim();
      text = text.slice(0, imData.imIdx) + unwrapped + text.slice(imData.fullEndPos);
      imSearchStart = imData.imIdx;
      continue;
    }

    const mode = imData.isLeftMode ? 'IMMINI_LEFT' : 'IMMINI_RIGHT';
    const replacement = `\n\n__BEGIN_${mode}__\n\n${imData.leftPart.trim()}\n\n__MID_IMMINI__\n\n${imData.rightPart.trim()}\n\n__END_${mode}__\n\n`;
    text = text.slice(0, imData.imIdx) + replacement + text.slice(imData.fullEndPos);
    imSearchStart = imData.imIdx + replacement.length;
  }

  // Loại bỏ cặp ngoặc nhọn bao quanh toàn bộ hình vẽ TikZ (do người dùng hay gõ nhóm hình)
  const tikzBraceRegex = /\{\s*(?:\\(?:par|centering|noindent|raggedright|raggedleft|hfill|vspace\b\*?(?:\{[^}]*\})?|hspace\b\*?(?:\{[^}]*\})?)\s*)*((?:(?:\\definecolor\{[^}]+\}\{[^}]+\}\{[^}]+\}\s*|\\colorlet\{[^}]+\}\{[^}]+\}\s*)*)\\begin\{tikzpicture\}[^]*?\\end\{tikzpicture\})\s*(?:\\(?:par|centering|noindent|raggedright|raggedleft|hfill|vspace\b\*?(?:\{[^}]*\})?|hspace\b\*?(?:\{[^}]*\})?)\s*)*\}/gi;
  let prevText = text;
  let tikzBraceGuard = 0;
  while (tikzBraceGuard++ < 30) {
    text = text.replace(tikzBraceRegex, '$1');
    if (text === prevText) break;
    prevText = text;
  }

  // [BẢO VỆ TIKZ] Trích xuất nguyên vẹn các khối TikZ trước khi các hàm biến đổi văn bản làm sai lệch cú pháp & hash
  const tikzExtractRegex = /((?:(?:\\definecolor\{[^}]+\}\{[^}]+\}\{[^}]+\}\s*|\\colorlet\{[^}]+\}\{[^}]+\}\s*)*)\\begin\{tikzpicture(?:\[[^\]]*\])?\}?(?:\[[^\]]*\])?[\s\S]*?\\end\{tikzpicture\})/gi;
  text = text.replace(tikzExtractRegex, (match) => {
    protectedTikzBlocks.push(match.trim());
    return `__TIKZ_RAW_BLOCK_${protectedTikzBlocks.length - 1}__`;
  });

  // 1. Tự động loại bỏ Preamble khai báo gói, lệnh định nghĩa & cài đặt trang (dùng balanced brace)
  text = stripDeclarationMacro(text, '\\\\documentclass\\b', ['?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\usepackage\\b', ['?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\usetikzlibrary\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\usepgfplotslibrary\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\pgfplotsset\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\tikzset\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\definecolor\\b', ['{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\providecolor\\b', ['{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\colorlet\\b', ['{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\DeclareSymbolFont\\b', ['{}', '{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\DeclareMathSymbol\\b', ['{}', '{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\SetSymbolFont\\b', ['{}', '{}', '{}', '{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:DeclareMathVersion|newlength|newif|listenumerate|listtheorem|theoremstyle|theorembodyfont|theoremseparator|theoremheaderfont|RequirePackage)\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\(?:titlespacing|titleformat|titlecontents)\\*?', ['{}', '?[]', '{}', '?{}', '?{}', '?{}', '?[]']);
  text = stripDeclarationMacro(text, '\\\\newcolumntype\\b', ['{}', '?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:new|renew|provide)command\\*?', ['{}', '?[]', '?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:NewDocumentCommand|RenewDocumentCommand|DeclareRobustCommand)\\*?', ['{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:newenvironment|renewenvironment|newtcolorbox)\\*?', ['?[]', '{}', '?[]', '?[]', '{}', '?{}']);
  text = stripDeclarationMacro(text, '\\\\(?:tcbset|fancyhead|fancyfoot|fancypagestyle|AtBeginDocument|AtEndDocument|AddToHook|AddToHookNext)\\b', ['?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:AtBeginEnvironment|AtEndEnvironment)\\b', ['{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\newtheorem\\*?', ['{}', '?[]', '{}', '?[]']);
  text = stripDeclarationMacro(text, '\\\\(?:g|e|x)?def\\b', ['{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:newcounter|setcounter|stepcounter|refstepcounter|addtocounter|setlength|addtolength|settowidth|counterwithin\\*?)\\b', ['{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\label\\b', ['{}']);
  text = stripDeclarationMacro(text, '\\\\addcontentsline\\b', ['{}', '{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\markboth\\b', ['{}', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:lhead|rhead|chead|lfoot|rfoot|fancyhfoffset|geometry|newgeometry|nameex|loigiaiEX|dotlinefull)\\b', ['?[]', '{}']);
  text = stripDeclarationMacro(text, '\\\\(?:vspace|hspace|socaulc|socauds|socaukq|socautl|contentsmargin|fiximmini|choicew)\\*?', ['?[]', '{}']);
  text = text.replace(/\\(?:makeatletter|makeatother|ExplSyntaxOn|ExplSyntaxOff|tableofcontents|cleardoublepage|thispagestyle|pagestyle|pagenumbering|Closesolutionfile|Opensolutionfile|indapan|AnBangdapan|muclucchinh|strictpagecheck|ghichep|tatghichep|fancyhf|exitdapso|showdapso|exitshowansEX|exithideansEX|AutoSplit|CancelSplit|hidedotlineEX|restoregeometry)\b(?:\[[^\]]*\])*(?:\{[^}]*\})*/gi, '');

  // 2. Chuyển đổi các tiêu đề phần trắc nghiệm trong file của giáo viên (\caulc, \cauds, \caukq, \cautl)
  text = text.replace(/\\caulc\b/gi, '\n\n__SECTION__📋 PHẦN 1. CÂU TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN__END_SECTION__\n\n');
  text = text.replace(/\\cauds\b/gi, '\n\n__SECTION__⚖️ PHẦN 2. CÂU TRẮC NGHIỆM ĐÚNG SAI__END_SECTION__\n\n');
  text = text.replace(/\\caukq\b/gi, '\n\n__SECTION__✍️ PHẦN 3. CÂU TRẮC NGHIỆM TRẢ LỜI NGẮN__END_SECTION__\n\n');
  text = text.replace(/\\cautl\b/gi, '\n\n__SECTION__📝 PHẦN 4. CÂU HỎI TỰ LUẬN__END_SECTION__\n\n');

  // Xử lý section, subsection, subsubsection, paragraph
  const toRoman = (num) => {
    const lookup = { M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50, XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1 };
    let roman = '';
    for (let i in lookup) {
      while (num >= lookup[i]) { roman += i; num -= lookup[i]; }
    }
    return roman;
  };
  const toAlpha = (num) => String.fromCharCode(96 + num);

  let subsectionCounter = 0;
  let subsubsectionCounter = 0;
  let paragraphCounter = 0;

  const extractHeading = (src, type, formatter) => {
    let result = '';
    let currentIndex = 0;
    const regex = new RegExp(`\\\\${type}\\*?(?![a-zA-Z])`, 'gi');

    while (true) {
      regex.lastIndex = currentIndex;
      const match = regex.exec(src);
      if (!match) {
        result += src.slice(currentIndex);
        break;
      }

      const startIdx = match.index;
      result += src.slice(currentIndex, startIdx);

      let scanPos = startIdx + match[0].length;
      while (scanPos < src.length && /\s/.test(src[scanPos])) scanPos++;
      if (src[scanPos] === '[') {
        const opt = extractBalancedGroupAt(src, scanPos, '[', ']');
        if (opt) scanPos = opt.endPos;
      }

      const titleGroup = extractBalancedGroupAt(src, scanPos, '{', '}');
      if (titleGroup) {
        result += formatter(titleGroup.content);
        currentIndex = titleGroup.endPos;
      } else {
        result += match[0];
        currentIndex = startIdx + match[0].length;
      }
    }
    return result;
  };

  text = extractHeading(text, 'chapter', (title) => `\n\n__SECTION__CHƯƠNG: ${title}__END_SECTION__\n\n`);
  text = extractHeading(text, 'part', (title) => `\n\n__SECTION__PHẦN: ${title}__END_SECTION__\n\n`);

  text = extractHeading(text, 'section', (title) => {
    subsectionCounter = 0;
    return `\n\n__SECTION__${title}__END_SECTION__\n\n`;
  });

  text = extractHeading(text, 'subsection', (title) => {
    subsectionCounter++;
    subsubsectionCounter = 0;
    return `\n\n__SUBSECTION__${toRoman(subsectionCounter)}__${title}__END_SUBSECTION__\n\n`;
  });

  text = extractHeading(text, 'subsubsection', (title) => {
    subsubsectionCounter++;
    paragraphCounter = 0;
    return `\n\n__SUBSUBSECTION__${subsubsectionCounter}__${title}__END_SUBSUBSECTION__\n\n`;
  });

  text = extractHeading(text, 'paragraph', (title) => {
    paragraphCounter++;
    return `\n\n__SECTION__${toAlpha(paragraphCounter)}) ${title}__END_SECTION__\n\n`;
  });

  // 3. Khử môi trường bao bọc, căn lề và khoảng trắng:
  text = text.replace(/\\begin\{center\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_CENTER__\n\n');
  text = text.replace(/\\end\{center\}/gi, '\n\n__END_CENTER__\n\n');

  // Parse blocks like {\par\centering ... }
  let i = 0;
  let centerGuard = 0;
  while (i < text.length && centerGuard++ < 500) {
    const match = text.substring(i).match(/\{\s*(?:\\par\s*)?\\centering\b/);
    if (!match) break;
    const startIdx = i + match.index;
    const group = extractBalancedGroupAt(text, startIdx, '{', '}');
    if (!group) {
      i = startIdx + match[0].length;
      continue;
    }
    let inner = text.slice(startIdx + match[0].length, group.endPos - 1);
    inner = inner.replace(/\\par\s*$/, '').trim();
    const innerGroup = extractBalancedGroupAt(inner, 0, '{', '}');
    if (innerGroup && innerGroup.endPos === inner.length) {
      inner = innerGroup.content;
    }
    text = text.slice(0, startIdx) + '\n\n__BEGIN_CENTER__\n\n' + inner.trim() + '\n\n__END_CENTER__\n\n' + text.slice(group.endPos);
    i = startIdx + 20;
  }

  // Strip balanced optional args from tcolorbox, figure, table, minipage, adjustwidth, name, etc.
  text = stripDeclarationMacro(text, '\\\\begin\\{(?:tcolorbox|figure|table|minipage|wrapfigure|adjustwidth|varwidth)\\*?\\}', ['?[]', '?[]', '?{}', '?{}']);
  text = text.replace(/\\end\{(?:tcolorbox|figure|table|minipage|wrapfigure|adjustwidth|varwidth|name)\*?\}/gi, '');
  text = replaceTwoArgMacro(text, '\\begin{name}', (org, examTitle) =>
    `\n\n__SECTION__${org.trim()} — ${examTitle.trim()}__END_SECTION__\n\n`, true);
  text = replaceTwoArgMacro(text, '\\parbox', (_, body) => body, true);
  text = replaceMacroWithBraces(text, '\\qrcode', (url) => `🔗 ${url}`, true);
  text = replaceTwoArgMacro(text, '\\diagbox', (a, b) => `${a.trim()} / ${b.trim()}`, true);
  text = replaceTwoArgMacro(text, '\\slashbox', (a, b) => `${a.trim()} / ${b.trim()}`, true);
  text = replaceMacroWithBraces(text, '\\dapso', (ans) => `\n\n\\textbf{🔑 Đáp số: }${ans}`, true);
  text = replaceMacroWithBraces(text, '\\dapsoSA', (ans) => `\n\n\\textbf{🔑 Đáp số: }${ans}`, true);
  text = replaceMacroWithBraces(text, '\\dapsoTL', (ans) => `\n\n\\textbf{🔑 Đáp số: }${ans}`, true);
  text = replaceMacroWithBraces(text, '\\dotlineEX', (n) => {
    const count = Math.min(Math.max(parseInt(n, 10) || 1, 1), 6);
    return '\n' + Array(count).fill('............................................................................').join('\n') + '\n';
  }, true);
  text = replaceMacroWithBraces(text, '\\cham', (n) => {
    const count = Math.min(Math.max(parseInt(n, 10) || 1, 1), 6);
    return '\n' + Array(count).fill('............................................................................').join('\n') + '\n';
  }, true);
  text = replaceMacroWithBraces(text, '\\dongcham', (n) => {
    const count = Math.min(Math.max(parseInt(n, 10) || 1, 1), 6);
    return '\n' + Array(count).fill('............................................................................').join('\n') + '\n';
  }, true);
  text = text.replace(/\\(?:begin|end)\{(?:flushleft|flushright|paracol|window|onlysolution|document|quote|quotation|theorem|proof|example|solution|remark|note|lemma|proposition|corollary)\*?\}(?:\[[^\]]*\])?/gi, '');
  text = text.replace(/\\(?:centering|noindent|raggedright|raggedleft|leavevmode|unskip|ignorespaces|hfill|vfill|dotfill|strut|filbreak|breakIM|vspaceIM|newpage|clearpage|pagebreak|break|columnbreak|smallskip|medskip|bigskip|hrule|allowdisplaybreaks|arraybackslash|dotEX|toprule|midrule|bottomrule|endfirsthead|endhead|endfoot|endlastfoot|damEX|qedEX)\b/gi, '');
  text = text.replace(/\\(?:cmidrule)(?:\([^)]*\))?\{[^}]*\}/gi, '');
  text = text.replace(/\\addlinespace(?:\[[^\]]*\])?/gi, '');

  // 4. Xử lý các môi trường khối lý thuyết / bài tập của giáo viên:
  text = text.replace(/\\begin\{multicols\}\s*\{\d+\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_MULTICOLS__\n\n');
  text = text.replace(/\\end\{multicols\}/gi, '\n\n__END_MULTICOLS__\n\n');

  text = text.replace(/\\begin\{(?:dn|boxdn|boxdl|tomtat)\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_BOX__\n\n');
  text = text.replace(/\\end\{(?:dn|boxdn|boxdl|tomtat)\}/gi, '\n\n__END_BOX__\n\n');

  text = text.replace(/\\begin\{chuy\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_CHUY__\n\n');
  text = text.replace(/\\end\{chuy\}/gi, '\n\n__END_CHUY__\n\n');

  text = text.replace(/\\begin\{luuy\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_LUUY__\n\n');
  text = text.replace(/\\end\{luuy\}/gi, '\n\n__END_LUUY__\n\n');

  text = text.replace(/\\begin\{nx\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_NX__\n\n');
  text = text.replace(/\\end\{nx\}/gi, '\n\n__END_NX__\n\n');

  text = text.replace(/\\begin\{tc\}(?:\[[^\]]*\])?/gi, '\n\n__BEGIN_TC__\n\n');
  text = text.replace(/\\end\{tc\}/gi, '\n\n__END_TC__\n\n');

  ['\\begin{dang}', '\\begin{noidung}', '\\begin{khung4}', '\\begin{boxkn}'].forEach(envCmd => {
    text = replaceMacroWithBraces(text, envCmd, (title) => `\n\\textbf{📍 ${title}}\n`, true);
  });
  text = text.replace(/\\(?:begin|end)\{(?:ex|bt|vd|cau|loigiai|vidu|luyentap|vandung|baitap|hoatdong|ghichu|myghichu|hd|dl|dn|kn|hq|pp|phuongphap|note|binhluan|gachsoc|mydn|mydl|mytc|myhq|mynx|dang|noidung|khung4|boxkn)\}(?:\[[^\]]*\])?/gi, '');

  // 5. Chuyển đổi FontAwesome, Casio/Book Icon symbols sang biểu tượng trực quan
  text = text.replace(/\\dangersign(?:\[[^\]]*\])?/g, '⚠️');
  const iconMap = {
    '\\faGg': '💠',
    '\\faCheckSquareO': '☑️',
    '\\faCheckCircleO': '🔘',
    '\\faCheckCircle': '✅',
    '\\faPencilSquareO': '📝',
    '\\faStar': '⭐',
    '\\faFolderOpen': '📂',
    '\\faFolderOpenO': '📂',
    '\\faSunO': '☀️',
    '\\faClose': '❌',
    '\\faCubes': '🧊',
    '\\faPaperclip': '📎',
    '\\faEdit': '✏️',
    '\\faBell': '🔔',
    '\\faToggleOn': '🟢',
    '\\faAlignRight': '📝',
    '\\faCommenting': '💬',
    '\\faMortarBoard': '🎓',
    '\\faClockO': '🕒',
    '\\faFileText': '📄',
    '\\faKey': '🔑',
    '\\faYoutubePlay': '▶️',
    '\\faQuestionCircle': '❓',
    '\\faLightbulbO': '💡',
    '\\faBook': '📖',
    '\\faInfoCircle': 'ℹ️',
    '\\iconGN': '📝',
    '\\iconNS': '⭐',
    '\\iconQS': '📂',
    '\\iconMT': '☀️',
    '\\iconX': '❌',
    '\\iconCH': '✅',
    '\\iconVD': '🧊',
    '\\iconCV': '📝',
    '\\itemKN': '☑️',
    '\\itemCI': '🔘'
  };

  Object.entries(iconMap).forEach(([macro, icon]) => {
    text = text.replaceAll(macro, icon);
  });

  // 6. Dấu ngoặc kép tiếng Việt \lq\lq ... \rq\rq
  text = text.replace(/\\lq\s*\\lq/g, '“');
  text = text.replace(/\\rq\s*\\rq/g, '”');
  text = text.replace(/\\lq(?![a-zA-Z])/g, '‘');
  text = text.replace(/\\rq(?![a-zA-Z])/g, '’');

  // 7. Môi trường danh sách: itemchoice, enumEX, enumEXV, listEX, taskEX, enumerate, itemize
  let prevTextList;
  let listGuard = 0;
  do {
    prevTextList = text;
    text = text.replace(/\\begin\{(enumerate|itemize|itemchoice|listEX|enumEX|enumEXV|taskEX)\}\s*(?:\[([^\]]*)\])?\s*(?:\([^)]*\))?\s*((?:(?!\\begin\{(?:enumerate|itemize|itemchoice|listEX|enumEX|enumEXV|taskEX)\})[\s\S])*?)\\end\{\1\}/gi, (match, envType, opt, inner) => {
      let counter = 0;
      let type = 'bullet';

      const envLower = envType.toLowerCase();

      if (envLower === 'enumerate' || envLower === 'enumex' || envLower === 'enumexv' || envLower === 'listex' || envLower === 'taskex') {
        type = 'number';
        if (opt) {
          if (opt.includes('a)') || opt.includes('a.') || opt.includes('\\alph') || opt === 'a') type = 'alpha';
          else if (opt.includes('A)') || opt.includes('A.') || opt.includes('\\Alph') || opt === 'A') type = 'upperAlpha';
          else if (opt.includes('i)') || opt.includes('i.') || opt.includes('\\roman') || opt === 'i') type = 'roman';
        }
      } else if (envLower === 'itemchoice') {
        type = 'choice';
      }

      let replacedInner = inner.replace(/\\(?:item|itemch|Eitem|Esubitemch)\b(?:\[([^\]]*)\])?\s*/gi, (itemMatch, itemOpt) => {
        if (itemOpt) {
          return `\n• \\textbf{${itemOpt}} `;
        }

        let label = '';
        if (type === 'alpha') {
          label = String.fromCharCode(97 + (counter % 26)) + ')';
        } else if (type === 'upperAlpha') {
          label = String.fromCharCode(65 + (counter % 26)) + ')';
        } else if (type === 'roman') {
          const romans = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
          label = (romans[counter] || (counter + 1)) + ')';
        } else if (type === 'number') {
          label = (counter + 1) + '.';
        } else if (type === 'choice') {
          const chars = ['a)', 'b)', 'c)', 'd)'];
          label = chars[counter % 4];
        } else {
          label = '•';
        }
        counter++;
        return label === '•' ? '\n• ' : `\n\\textbf{${label}} `;
      });
      return `\n\n__BEGIN_LIST__\n${replacedInner}\n__END_LIST__\n\n`;
    });
  } while (text !== prevTextList && listGuard++ < 30);

  // Fallback dự phòng cho các thẻ list lỗi hoặc chưa đóng
  text = text.replace(/\\begin\{(?:itemchoice|listEX|enumEX|enumEXV|taskEX|enumerate|itemize)\}\s*(?:\[[^\]]*\])?\s*(?:\([^)]*\))?/gi, '');
  text = text.replace(/\\end\{(?:itemchoice|listEX|enumEX|enumEXV|taskEX|enumerate|itemize)\}/gi, '');

  let itemchCounter = 0;
  text = text.replace(/\\itemch\b\s*/gi, () => {
    const chars = ['a)', 'b)', 'c)', 'd)'];
    const bullet = chars[itemchCounter % 4];
    itemchCounter++;
    return `\n\\textbf{${bullet}} `;
  });

  text = text.replace(/\\(?:item|Eitem|Esubitemch)\b(?:\[([^\]]*)\])?\s*/gi, (m, opt) =>
    opt ? `\n• \\textbf{${opt}} ` : '\n• '
  );

  // Loại bỏ các thẻ [thm] độc lập nếu còn sót lại ở đầu văn bản
  text = text.replace(/^\s*\[(?:thm|[a-zA-Z0-9_-]+)\]\s*\{?/gmi, '');

  // [BẢO VỆ BẢNG TABULAR] Trích xuất cân bằng các khối bảng trước khi biến đổi dấu ngắt dòng \par / \\ bên ngoài bảng
  const { text: textWithoutTabulars, blocks: protectedTabularBlocks } = extractBalancedTabulars(text);
  text = textWithoutTabulars;

  // Tạm bảo vệ các khối toán học chuẩn để xử lý \par và \\ an toàn trong văn bản thường
  const mathBlocks = [];
  text = text.replace(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\begin\{((?:aligned|eqnarray|align|equation|cases|dcases|rcases|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix|array|gather|gathered|multline|split|flalign|alignat|CD)\*?)\}(?:\[[^\]]*\])?[\s\S]*?\\end\{\2\}|\$(?:\\\$|[^$])+?\$|\\\([\s\S]*?\\\))/g, (match) => {
    mathBlocks.push(match);
    return `__MATH_BLOCK_PLACEHOLDER_${mathBlocks.length - 1}__`;
  });

  // Bọc các lệnh \hoac, \heva mồ côi (không nằm trong math block)
  text = replaceMacroWithBraces(text, '\\heva', c => `$\\heva{${c}}$`);
  text = replaceMacroWithBraces(text, '\\hoac', c => `$\\hoac{${c}}$`);

  // Chuẩn hóa tên macro định dạng cũ của giáo viên sang lệnh chuẩn để trình AST render thống nhất
  ['\\inden', '\\indam', '\\indamm', '\\ind'].forEach(m => {
    text = replaceMacroWithBraces(text, m, c => `\\textbf{${c}}`);
  });

  // Dấu xuống dòng \\ và lệnh \par trong văn bản (chỉ ngoài math và ngoài bảng)
  text = text.replace(/\\par\b\s*/gi, '\n\n');
  text = text.replace(/\\\\(?:\[[^\]]*\])?\s*/g, '\n');
  text = text.replace(/\\\s+/g, ' ');

  // Phục hồi math blocks
  text = text.replace(/__MATH_BLOCK_PLACEHOLDER_(\d+)__/g, (match, idx) => {
    return mathBlocks[parseInt(idx, 10)];
  });

  // Phục hồi các khối bảng Tabular
  text = text.replace(/__TABULAR_RAW_BLOCK_(\d+)__/g, (match, idx) => {
    return `\n\n__BEGIN_TABULAR__\n\n${protectedTabularBlocks[parseInt(idx, 10)].content}\n\n__END_TABULAR__\n\n`;
  });

  // Phục hồi các khối TikZ
  text = text.replace(/__TIKZ_RAW_BLOCK_(\d+)__/g, (match, idx) => {
    return `\n\n__BEGIN_TIKZ__\n\n${protectedTikzBlocks[parseInt(idx, 10)]}\n\n__END_TIKZ__\n\n`;
  });

  return text;
};
