interface BookCoverProps {
  bookId: string;
  title: string;
  author?: string | null;
  coverUrl?: string | null;
  className?: string;
}

/** Stable hue derived from the book id, so a placeholder never changes colour. */
function coverColor(bookId: string): string {
  let hash = 0;
  for (let index = 0; index < bookId.length; index += 1) {
    hash = (hash * 31 + bookId.charCodeAt(index)) >>> 0;
  }
  return `hsl(${hash % 360} 44% 40%)`;
}

export function BookCover({
  bookId,
  title,
  author,
  coverUrl,
  className = "",
}: BookCoverProps) {
  if (coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={`Cover of ${title}`}
        loading="lazy"
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex flex-col justify-between overflow-hidden rounded-sm p-2 text-left text-white ${className}`}
      style={{ backgroundColor: coverColor(bookId) }}
      aria-label={`Placeholder cover of ${title}`}
    >
      <span className="line-clamp-4 text-xs font-semibold leading-tight">
        {title}
      </span>
      <span className="line-clamp-2 text-[10px] leading-tight text-white/80">
        {author ?? "Unknown author"}
      </span>
    </div>
  );
}
