/** Text with the honorific in a font that has it. Kufam doesn't. */
export function Said({ children }: { children: string }) {
  return children.split(/(ﷺ|ﷻ)/).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="ar" dir="rtl" className="honorific">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
