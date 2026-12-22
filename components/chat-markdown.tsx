"use client";

import React from "react";
import Link from "next/link";

function isSafeHref(raw: string): boolean {
  const href = raw.trim();
  return href.startsWith("/") || href.startsWith("https://") || href.startsWith("http://");
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRe = /(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let idx = 0;

  for (const match of text.matchAll(tokenRe)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t-${idx++}`}>{text.slice(lastIndex, start)}</React.Fragment>);
    }
    const token = match[0];

    if (token.startsWith("[") && token.includes("](") && token.endsWith(")")) {
      const splitIdx = token.indexOf("](");
      const label = token.slice(1, splitIdx);
      const href = token.slice(splitIdx + 2, -1).trim();
      if (isSafeHref(href)) {
        if (href.startsWith("/")) {
          nodes.push(
            <Link key={`${keyPrefix}-a-${idx++}`} href={href}>
              {label}
            </Link>,
          );
        } else {
          nodes.push(
            <a key={`${keyPrefix}-a-${idx++}`} href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>,
          );
        }
      } else {
        nodes.push(<React.Fragment key={`${keyPrefix}-raw-${idx++}`}>{label}</React.Fragment>);
      }
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-b-${idx++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={`${keyPrefix}-c-${idx++}`} className="chat-md-code">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(<em key={`${keyPrefix}-i-${idx++}`}>{token.slice(1, -1)}</em>);
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(<React.Fragment key={`${keyPrefix}-end`}>{text.slice(lastIndex)}</React.Fragment>);
  }
  return nodes;
}

export function ChatMarkdown({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <h4 key={`b-${blockKey++}`} className="chat-md-h">
          {renderInline(headingMatch[1], `h-${blockKey}`)}
        </h4>,
      );
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      const listKey = `ul-${blockKey++}`;
      blocks.push(
        <ul key={listKey} className="chat-md-list">
          {items.map((item, li) => (
            <li key={`${listKey}-${li}`}>{renderInline(item, `${listKey}-${li}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      const listKey = `ol-${blockKey++}`;
      blocks.push(
        <ol key={listKey} className="chat-md-list is-ordered">
          {items.map((item, li) => (
            <li key={`${listKey}-${li}`}>{renderInline(item, `${listKey}-${li}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (preserve single line breaks inside consecutive non-block lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const pKey = `p-${blockKey++}`;
    blocks.push(
      <p key={pKey}>
        {paraLines.map((pl, pi) => (
          <React.Fragment key={`${pKey}-${pi}`}>
            {pi > 0 && <br />}
            {renderInline(pl, `${pKey}-${pi}`)}
          </React.Fragment>
        ))}
      </p>,
    );
  }

  return <div className="chat-md">{blocks}</div>;
}
