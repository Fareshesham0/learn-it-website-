"use client";

import { Search } from "lucide-react";

export function NavSearchTrigger() {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label="Open AI Search"
      title="Ask Learn It AI"
      onClick={() => window.dispatchEvent(new CustomEvent("learn-it:open-ai"))}
    >
      <Search size={19} aria-hidden="true" />
    </button>
  );
}
