import React from 'react';
import MathView from '../../../../components/MathView';

/**
 * Tách các cặp **...** nằm ngoài vùng công thức $...$ / $$...$$
 * để hiển thị chữ in đậm mà không làm hỏng cú pháp LaTeX.
 */
function splitMarkdownBold(input) {
  if (!input.includes('**')) {
    return [{ bold: false, value: input }];
  }

  const markers = [];
  let mathDelim = null;

  for (let i = 0; i < input.length; i += 1) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      i += 1;
      continue;
    }
    if (input[i] === '$' && input[i + 1] === '$') {
      if (mathDelim === '$$') mathDelim = null;
      else if (!mathDelim) mathDelim = '$$';
      i += 1;
      continue;
    }
    if (input[i] === '$') {
      if (mathDelim === '$') mathDelim = null;
      else if (!mathDelim) mathDelim = '$';
      continue;
    }
    if (!mathDelim && input[i] === '*' && input[i + 1] === '*') {
      markers.push(i);
      i += 1;
    }
  }

  const pairCount = Math.floor(markers.length / 2);
  if (pairCount === 0) {
    return [{ bold: false, value: input }];
  }

  const segments = [];
  let cursor = 0;

  for (let p = 0; p < pairCount; p += 1) {
    const start = markers[p * 2];
    const end = markers[p * 2 + 1];

    if (start > cursor) {
      segments.push({ bold: false, value: input.slice(cursor, start) });
    }
    const inner = input.slice(start + 2, end);
    if (inner) {
      segments.push({ bold: true, value: inner });
    }
    cursor = end + 2;
  }

  if (cursor < input.length) {
    segments.push({ bold: false, value: input.slice(cursor) });
  }

  return segments;
}

/**
 * Bọc MathView để chống tràn ngang công thức KaTeX trên Mobile/iPad,
 * hỗ trợ cú pháp **in đậm** và chặn xung đột cảm ứng khi vuốt ngang công thức.
 */
export default function ArenaMathText({ text = '', className = '', cachedSvgs = null, inline = false }) {
  if (!text) return null;

  const stopHorizontalSwipePropagation = (e) => {
    const el = e.currentTarget;
    if (el && el.scrollWidth > el.clientWidth + 2) {
      e.stopPropagation();
    }
  };

  const Tag = inline ? 'span' : 'div';
  const segments = splitMarkdownBold(String(text));

  // MathView trims every content segment internally, so preserve boundary spaces explicitly.
  const renderSegmentContent = (raw) => {
    if (!raw.trim()) return raw;
    const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const leading = match ? match[1] : '';
    const core = match ? match[2] : raw;
    const trailing = match ? match[3] : '';
    return (
      <>
        {leading}
        <MathView text={core} cachedSvgs={cachedSvgs} />
        {trailing}
      </>
    );
  };

  return (
    <Tag
      className={`arena-math-scroll ${inline ? 'is-inline' : ''} ${className}`.trim()}
      onPointerDown={stopHorizontalSwipePropagation}
      onTouchStart={stopHorizontalSwipePropagation}
      onTouchMove={stopHorizontalSwipePropagation}
    >
      {segments.map((seg, idx) =>
        seg.bold ? (
          <strong key={idx} className="arena-math-bold">
            {renderSegmentContent(seg.value)}
          </strong>
        ) : (
          <React.Fragment key={idx}>{renderSegmentContent(seg.value)}</React.Fragment>
        )
      )}
    </Tag>
  );
}
