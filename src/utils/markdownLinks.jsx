import { Fragment } from 'react';

const TOKEN_RE = /\[([^\]]{1,120})\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"'`]+)/gi;

function isSafeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Renders plain text with safe Markdown masked links `[Label](https://...)`
 * and bare `https://...` URLs without using innerHTML.
 */
export function RichMessageText({ text = '' }) {
  if (!text) return null;

  const nodes = [];
  let lastIndex = 0;
  let match;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(text)) !== null) {
    const start = match.index;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }

    const maskedLabel = match[1];
    const maskedUrl = match[2];
    const bareUrl = match[3];
    const rawHref = maskedUrl || bareUrl;
    const cleanedHref = bareUrl ? rawHref.replace(/[.,;!?]+$/, '') : rawHref;
    const trailingPunct = bareUrl ? rawHref.slice(cleanedHref.length) : '';

    if (isSafeHttpUrl(cleanedHref)) {
      nodes.push(
        <a
          key={`${start}-${cleanedHref}`}
          href={cleanedHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-[#818CF8] underline decoration-[#6366F1]/50 underline-offset-2 hover:text-white break-all"
        >
          {maskedLabel || cleanedHref}
        </a>
      );
      if (trailingPunct) nodes.push(trailingPunct);
    } else {
      nodes.push(match[0]);
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return (
    <>
      {nodes.map((node, idx) => (
        <Fragment key={idx}>{node}</Fragment>
      ))}
    </>
  );
}
