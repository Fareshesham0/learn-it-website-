"use client";

import { HelpCircle } from "lucide-react";

export function ExplainPopover({
  label = "Explain this",
  beginner,
  technical,
  source,
}: {
  label?: string;
  beginner: string;
  technical?: string;
  source?: string;
}) {
  return (
    <details className="explain-box">
      <summary>
        <HelpCircle size={14} aria-hidden="true" />
        <span>{label}</span>
      </summary>
      <div className="explain-box-body">
        <div>{beginner}</div>
        {technical && (
          <div className="explain-tech-note">
            <strong>Technical note:</strong> {technical}
          </div>
        )}
        {source && (
          <div className="explain-tech-note">
            <strong>Basis:</strong> {source}
          </div>
        )}
      </div>
    </details>
  );
}
