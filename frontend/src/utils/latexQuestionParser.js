// Bộ phân tích & xuất câu hỏi LaTeX dùng chung (Đề thi, Bài tập, Trình xem)
import {
  stripLatexComments,
  cleanQuestionObj,
  extractBalancedGroupAt,
  extractBracedBlocks,
  parseImminiBlock,
} from './latexUtils';

export const EXAM_SECTION_DEFS = {
  multiple_choice: {
    type: 'multiple_choice',
    macro: '\\caulc',
    label: 'Trắc nghiệm nhiều phương án lựa chọn.',
    shortLabel: 'Trắc nghiệm 4 lựa chọn',
  },
  true_false: {
    type: 'true_false',
    macro: '\\cauds',
    label: 'Trắc nghiệm đúng sai.',
    shortLabel: 'Trắc nghiệm đúng sai',
  },
  short_answer: {
    type: 'short_answer',
    macro: '\\caukq',
    label: 'Trắc nghiệm trả lời ngắn.',
    shortLabel: 'Trắc nghiệm trả lời ngắn',
  },
  essay: {
    type: 'essay',
    macro: '\\cautl',
    label: 'Tự luận.',
    shortLabel: 'Tự luận',
  },
};

const MACRO_TO_SECTION_TYPE = {
  caulc: 'multiple_choice',
  cauds: 'true_false',
  caukq: 'short_answer',
  cautl: 'essay',
};

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/**
 * Nhóm danh sách câu hỏi theo từng phần (Phần I, II, III, IV...) và reset đánh số câu về 1 ở mỗi phần.
 * Bảo toàn globalIndex để chấm điểm, xáo trộn và cuộn trang chính xác.
 */
export const groupQuestionsBySection = (questions = []) => {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  const sections = [];
  let currentSection = null;

  questions.forEach((q, globalIndex) => {
    const qType = q?.questionType && EXAM_SECTION_DEFS[q.questionType]
      ? q.questionType
      : 'multiple_choice';

    if (!currentSection || currentSection.questionType !== qType) {
      const partIdx = sections.length;
      const roman = ROMAN_NUMERALS[partIdx] || String(partIdx + 1);
      const def = EXAM_SECTION_DEFS[qType] || EXAM_SECTION_DEFS.multiple_choice;

      currentSection = {
        partIndex: partIdx,
        roman,
        questionType: qType,
        macro: def.macro,
        title: `Phần ${roman}. ${def.label}`,
        shortTitle: `Phần ${roman} • ${def.shortLabel}`,
        items: [],
      };
      sections.push(currentSection);
    }

    currentSection.items.push({
      question: q,
      globalIndex,
      localNumber: currentSection.items.length + 1,
    });
  });

  return sections;
};

export const LATEX_QUESTION_PLACEHOLDER = `\\caulc
\tNhập câu hỏi với công thức LaTeX $...$
\t\\choice
\t{Phương án A}
\t{\\True Phương án B đúng}
\t{Phương án C}
\t{Phương án D}
\t\\loigiai{
\t\tLời giải chi tiết bài toán...
\t}
\\end{ex}`;

/**
 * Xóa các token placeholder nội bộ tạo bởi normalizeLatexString khi tìm kiếm ngược về mã nguồn .tex.
 */
export const stripLatexPlaceholders = (text = '') =>
  String(text || '')
    .replace(/__(?:BEGIN|END|MID)_[A-Z_]+__|__(?:SECTION|END_SECTION|SUBSECTION|SUBSUBSECTION)__[^_]*__/g, ' ')
    .trim();

const pushChoiceLines = (latexLines, q) => {
  if (q.questionType === 'true_false') {
    latexLines.push('\t\\choiceTF');
    (q.options || []).forEach((opt) => {
      latexLines.push(opt.isCorrectTrue ? `\t{\\True ${opt.text}}` : `\t{${opt.text}}`);
    });
  } else if (q.questionType === 'short_answer') {
    const cleanAns = String(q.correctAnswer || '').replace(/\{,\}/g, ',').replace(/\$/g, '').trim();
    latexLines.push(`\t\\shortans{${cleanAns}}`);
  } else if (!q.questionType || q.questionType === 'multiple_choice') {
    latexLines.push('\t\\choice');
    (q.options || []).forEach((opt) => {
      latexLines.push(opt.key === q.correctAnswer ? `\t{\\True ${opt.text}}` : `\t{${opt.text}}`);
    });
  }

  if (q.explanation) {
    latexLines.push(`\t\\loigiai{\n\t\t${q.explanation}\n\t}`);
  }
};

/**
 * Chuyển danh sách câu hỏi thành chuỗi mã LaTeX chuẩn (ex_test.sty) kèm lệnh phân phần \caulc, \cauds, \caukq, \cautl.
 */
export const questionsToLatexString = (questions) => {
  if (!questions || questions.length === 0) return '';
  const latexLines = [];
  let i = 0;
  let lastSectionMacro = null;

  while (i < questions.length) {
    const q = questions[i];
    const qType = q?.questionType && EXAM_SECTION_DEFS[q.questionType] ? q.questionType : 'multiple_choice';
    const sectionMacro = EXAM_SECTION_DEFS[qType].macro;

    if (sectionMacro !== lastSectionMacro) {
      if (latexLines.length > 0) latexLines.push('');
      latexLines.push(sectionMacro);
      lastSectionMacro = sectionMacro;
    }

    if (q.clusterContext && q.clusterLength > 1) {
      latexLines.push(`%%%=== Cụm câu ${i + 1} đến ${i + q.clusterLength} ===%%%`);
      let exLine = '\\begin{ex}';
      if (q.tags && q.tags.length > 0) {
        exLine += q.tags.map((t) => `%[${t}]`).join('');
      }
      latexLines.push(exLine);
      latexLines.push(`\\sochc{${q.clusterLength}}`);
      latexLines.push(`${q.clusterContext}`);

      for (let j = 0; j < q.clusterLength; j++) {
        const subQ = questions[i + j];
        if (!subQ) break;

        let chcLine = '\\begin{chc}';
        if (subQ.tags && subQ.tags.length > 0) {
          chcLine += subQ.tags.map((t) => `%[${t}]`).join('');
        }
        latexLines.push(chcLine);
        latexLines.push(`\t${subQ.content}`);
        pushChoiceLines(latexLines, subQ);
        latexLines.push('\\end{chc}');
      }

      latexLines.push('\\end{ex}');
      i += q.clusterLength;
    } else {
      latexLines.push(`%%%=== Câu ${i + 1} ===%%%`);
      let exLine = '\\begin{ex}';
      if (q.tags && q.tags.length > 0) {
        exLine += q.tags.map((t) => `%[${t}]`).join('');
      }
      latexLines.push(exLine);
      latexLines.push(`\t${q.content}`);
      pushChoiceLines(latexLines, q);
      latexLines.push('\\end{ex}');
      i++;
    }
  }

  return latexLines.join('\n');
};

const extractChoiceOptions = (choicesPart, isTrueFalse) => {
  const rawChoices = extractBracedBlocks(choicesPart);
  const keys = isTrueFalse ? ['a', 'b', 'c', 'd'] : ['A', 'B', 'C', 'D'];
  let detectedCorrect = 'A';
  const options = [];

  rawChoices.slice(0, 4).forEach((cText, optIdx) => {
    const key = keys[optIdx] || (isTrueFalse ? `ý ${optIdx + 1}` : 'A');
    const isTrue = /\\True/i.test(cText);
    const cleanedText = cText.replace(/\\True/gi, '').trim();

    if (isTrueFalse) {
      options.push({ key, text: cleanedText, isCorrectTrue: isTrue });
    } else {
      if (isTrue) detectedCorrect = key;
      options.push({ key, text: cleanedText });
    }
  });

  return { options, detectedCorrect };
};

/**
 * Phân tích mã nguồn LaTeX đa năng dùng chung cho cả Đề thi, Bài tập và Xem trước.
 * Hỗ trợ đủ 4 dạng câu hỏi (4 phương án, Đúng/Sai, Trả lời ngắn, Tự luận),
 * cụm câu hỏi \begin{chc}, \immini, ID %[...], \loigiai và dạng văn bản A./B./C./D.
 */
export const parseLatexStringToQuestions = (rawText, optionsOrExisting = {}) => {
  if (!rawText || !rawText.trim()) return [];

  const opts = Array.isArray(optionsOrExisting)
    ? { existingQuestions: optionsOrExisting }
    : (optionsOrExisting || {});
  const {
    existingQuestions = [],
    defaultExplanation = 'Xem lại kiến thức lý thuyết và phương pháp giải.',
  } = opts;

  try {
    const cleanSource = stripLatexComments(rawText.normalize('NFC'));

    // Xác định vị trí các lệnh phân phần \caulc, \cauds, \caukq, \cautl trong mã nguồn
    const sectionMarkers = [];
    const markerRegex = /\\(caulc|cauds|caukq|cautl)\b/gi;
    let markerMatch;
    while ((markerMatch = markerRegex.exec(cleanSource)) !== null) {
      sectionMarkers.push({
        index: markerMatch.index,
        type: MACRO_TO_SECTION_TYPE[markerMatch[1].toLowerCase()],
      });
    }

    const findSectionHintBefore = (pos) => {
      let hint = null;
      for (const m of sectionMarkers) {
        if (m.index <= pos) hint = m.type;
        else break;
      }
      return hint;
    };

    const rawBlocksWithHints = [];
    const envRegex = /\\begin\s*\{\s*(?:ex|bt|vd|cau)\s*\}(?:\[[^\]]*\])*([\s\S]*?)\\end\s*\{\s*(?:ex|bt|vd|cau)\s*\}/gi;
    let match;
    while ((match = envRegex.exec(cleanSource)) !== null) {
      rawBlocksWithHints.push({
        text: match[1],
        sectionHint: findSectionHintBefore(match.index),
      });
    }

    if (rawBlocksWithHints.length === 0) {
      const strippedSections = cleanSource.replace(/\\(?:caulc|cauds|caukq|cautl)\b/gi, '');
      strippedSections
        .split(/(?:^|\n)(?:Câu\s*\d+[:.]|Bài\s*\d+[:.])/i)
        .filter((b) => b.trim().length > 0)
        .forEach((b) => rawBlocksWithHints.push({ text: b, sectionHint: null }));
    }

    if (rawBlocksWithHints.length === 0) {
      rawBlocksWithHints.push({ text: cleanSource, sectionHint: null });
    }

    const expandedBlocks = [];
    rawBlocksWithHints.forEach(({ text: rawBlock, sectionHint }) => {
      const block = rawBlock.replace(/\\(?:caulc|cauds|caukq|cautl)\b/gi, '').trim();
      const chcRegex = /\\begin\s*\{chc\}(?:\[[^\]]*\])*([\s\S]*?)\\end\s*\{chc\}/gi;
      const firstChcIndex = block.indexOf('\\begin{chc}');

      if (firstChcIndex !== -1) {
        let clusterContext = block.substring(0, firstChcIndex).trim();
        clusterContext = clusterContext.replace(/\\sochc\s*\{[^}]*\}/g, '').trim();

        const subBlocks = [];
        let chcMatch;
        while ((chcMatch = chcRegex.exec(block)) !== null) {
          subBlocks.push(chcMatch[1].trim());
        }

        subBlocks.forEach((chcContent, idx) => {
          expandedBlocks.push({
            text: chcContent,
            sectionHint,
            clusterContext: idx === 0 ? clusterContext : null,
            clusterLength: subBlocks.length,
          });
        });
      } else {
        expandedBlocks.push({ text: block, sectionHint });
      }
    });

    return expandedBlocks.map((rawBlockObj, index) => {
      let block = rawBlockObj.text.trim();

      // Trích xuất ID và tag câu hỏi (%[1D1N2-4]%[...] hoặc [1D1N2-4][...])
      const tags = [];
      const tagPrefixMatch = block.match(/^\s*(?:%?\s*\[[^\]]+\]\s*)+/);
      if (tagPrefixMatch) {
        const prefix = tagPrefixMatch[0];
        const bracketRegex = /\[([^\]]+)\]/g;
        let bMatch;
        while ((bMatch = bracketRegex.exec(prefix)) !== null) {
          const t = bMatch[1].trim();
          if (t) tags.push(t);
        }
        block = block.slice(tagPrefixMatch[0].length).trim();
      }

      block = block.replace(/^\s*(?:\[[^\]]*\]\s*)+/g, '').trim();
      block = block.replace(/\\par\s*(?=\\shortans)/gi, '').trim();

      // Nếu \choice / \choiceTF / \shortans bị lồng trong đối số thứ nhất của \immini, tự động tách ra ngoài
      const imData = parseImminiBlock(block);
      if (imData) {
        const { isLeftMode, leftPart, rightPart, beforeText, afterText } = imData;
        const choiceMatch = leftPart.match(/\\(?:choice|haicot|boncot|motcot|choiceTF|shortans)\b/i);
        if (choiceMatch) {
          const pureText = leftPart.slice(0, choiceMatch.index).trim();
          const choicesPart = leftPart.slice(choiceMatch.index).trim();
          const macro = isLeftMode ? '\\imminiL' : '\\immini';
          block = `${beforeText}\n${macro}{${pureText}}{\n${rightPart}\n}\n${choicesPart}\n${afterText}`.trim();
        }
      }

      // 1. Tách lời giải (\begin{loigiai}, \loigiai{...}, hoặc "Lời giải:") bằng ngoặc cân bằng
      let explanation = '';
      const loigiaiEnvMatch = block.match(/\\begin\{loigiai\}([\s\S]*?)\\end\{loigiai\}/i);
      if (loigiaiEnvMatch) {
        explanation = loigiaiEnvMatch[1].trim();
        block = block.replace(loigiaiEnvMatch[0], '').trim();
      } else {
        const loigiaiMatch = block.match(/\\loigiai(?![a-zA-Z])/i);
        if (loigiaiMatch) {
          const loigiaiIdx = loigiaiMatch.index;
          const bracedGroup = extractBalancedGroupAt(block, loigiaiIdx + loigiaiMatch[0].length, '{', '}');
          if (bracedGroup) {
            explanation = bracedGroup.content.trim();
            block = (block.slice(0, loigiaiIdx) + block.slice(bracedGroup.endPos)).trim();
          } else {
            explanation = block.slice(loigiaiIdx + loigiaiMatch[0].length).trim();
            block = block.slice(0, loigiaiIdx).trim();
          }
        } else {
          const matchExp = block.match(/(?:Lời giải|HD|Hướng dẫn)[:\s]*([\s\S]+)/i);
          if (matchExp) {
            explanation = matchExp[1].trim();
            block = block.replace(matchExp[0], '').trim();
          }
        }
      }

      let questionType = 'multiple_choice';
      let options = [];
      let correctAnswer = 'A';
      let questionContent = block;

      // 2. Dạng Đúng / Sai (\choiceTF)
      const choiceTFMatch = block.match(/\\choiceTF\b/i);
      if (choiceTFMatch) {
        questionType = 'true_false';
        questionContent = block.slice(0, choiceTFMatch.index).trim();
        const choicesPart = block.slice(choiceTFMatch.index + choiceTFMatch[0].length).trim();
        ({ options } = extractChoiceOptions(choicesPart, true));
      }
      // 3. Dạng Trả lời ngắn (\shortans)
      else if (/\\shortans\b/i.test(block)) {
        questionType = 'short_answer';
        const shortansMatch = block.match(/\\shortans\b/i);
        questionContent = block.slice(0, shortansMatch.index).trim();
        if (questionContent.endsWith('\\par')) {
          questionContent = questionContent.slice(0, -4).trim();
        }
        const afterShortans = block.slice(shortansMatch.index + shortansMatch[0].length).trim();
        const braced = extractBracedBlocks(afterShortans);
        if (braced.length > 0) {
          correctAnswer = braced[0].replace(/\{,\}/g, ',').replace(/\$/g, '').trim();
        } else {
          const simpleMatch = afterShortans.match(/^\{?([^{}\n]+)\}?/);
          correctAnswer = simpleMatch ? simpleMatch[1].replace(/\{,\}/g, ',').replace(/\$/g, '').trim() : '';
        }
      }
      // 4. Dạng Trắc nghiệm 4 phương án (\choice, \haicot, \boncot, \motcot)
      else if (/\\(?:choice|haicot|boncot|motcot)\b/i.test(block)) {
        questionType = 'multiple_choice';
        const choiceMatch = block.match(/\\(?:choice|haicot|boncot|motcot)\b/i);
        questionContent = block.slice(0, choiceMatch.index).trim();
        const choicesPart = block.slice(choiceMatch.index + choiceMatch[0].length).trim();
        ({ options, detectedCorrect: correctAnswer } = extractChoiceOptions(choicesPart, false));
      }
      // 5. Dạng truyền thống A. ... B. ... C. ... D. ...
      else if (/[A-D][.]\s+/.test(block)) {
        questionType = 'multiple_choice';
        questionContent = block.split(/(?:[A-D][.]|\{[A-D]\}|Đáp án|Lời giải)/)[0].trim();

        const matchA = block.match(/A[.\s]+([^\nB-D]+)/);
        const matchB = block.match(/B[.\s]+([^\nC-D]+)/);
        const matchC = block.match(/C[.\s]+([^\nD\n]+)/);
        const matchD = block.match(/D[.\s]+([^\n]+)/);

        const matchAns = block.match(/(?:Đáp án|ĐA|Key)[:\s]*([A-D])/i);
        if (matchAns) {
          correctAnswer = matchAns[1].toUpperCase();
        }

        options = [
          { key: 'A', text: matchA ? matchA[1].trim() : 'Đáp án A' },
          { key: 'B', text: matchB ? matchB[1].trim() : 'Đáp án B' },
          { key: 'C', text: matchC ? matchC[1].trim() : 'Đáp án C' },
          { key: 'D', text: matchD ? matchD[1].trim() : 'Đáp án D' },
        ];
      }
      // 6. Tự luận (hoặc suy luận theo \cauds / \caukq nếu thiếu lệnh lựa chọn)
      else {
        questionType = rawBlockObj.sectionHint || 'essay';
        if (questionType === 'essay') {
          correctAnswer = 'Xem lời giải chi tiết';
        }
      }

      if (questionType === 'multiple_choice') {
        const defaultKeys = ['A', 'B', 'C', 'D'];
        while (options.length < 4) {
          const nextKey = defaultKeys[options.length];
          options.push({ key: nextKey, text: `Đáp án ${nextKey}` });
        }
      }

      return cleanQuestionObj({
        id: (existingQuestions && existingQuestions[index]?.id) || `q_${Date.now()}_${index}`,
        questionType,
        content: questionContent || `Câu hỏi ${index + 1}`,
        options,
        correctAnswer,
        explanation: explanation || defaultExplanation,
        _searchSnippet: rawBlockObj.text,
        clusterContext: rawBlockObj.clusterContext,
        clusterLength: rawBlockObj.clusterLength,
        tags: tags.length > 0 ? tags : undefined,
      });
    });
  } catch (err) {
    console.error('Error parsing LaTeX questions:', err);
    return [];
  }
};
