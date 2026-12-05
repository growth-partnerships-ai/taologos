/** Multi-line text typed in the editor: Enter is a line break, a blank line starts a new paragraph. */
export function TextBlock({
  text,
  className = "",
}: {
  text: string | undefined;
  className?: string;
}) {
  const paragraphs = (text ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/)
    .map((p) => p.replace(/^\n+|\n+$/g, ""))
    .filter((p) => p.trim());
  if (!paragraphs.length) return null;
  return (
    <div className={`space-y-[0.9em] ${className}`}>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}
