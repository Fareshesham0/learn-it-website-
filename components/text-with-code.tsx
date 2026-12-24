/** Shows `commands` in backticks as code, the way the lesson and guide texts mark them. */
export function TextWithCode({ text }: { text: string }) {
  return text.split(/`([^`]+)`/).map((piece, i) => (i % 2 ? <code className="inline-code" key={i}>{piece}</code> : piece));
}
