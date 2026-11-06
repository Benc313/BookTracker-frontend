import { useState } from "react";
import { ErrorNotice } from "../../components/ErrorNotice";
import { Sheet } from "../../components/Sheet";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useCloseSheet } from "../../room/useCloseSheet";
import { BookCover } from "./BookCover";
import { BookDetail } from "./BookDetail";
import { BookSearchPanel } from "./BookSearchPanel";
import { progressPercent } from "./progress";
import {
  useShelf,
  type BookStatus,
  type ShelfSort,
  type UserBook,
} from "./shelfApi";

type StatusTab = BookStatus | "ALL";

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "TBR", label: "TBR" },
  { value: "READING", label: "Reading" },
  { value: "FINISHED", label: "Finished" },
  { value: "DNF", label: "DNF" },
];

const SORTS: Array<{ value: ShelfSort; label: string }> = [
  { value: "date_added", label: "Date added" },
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "rating", label: "Rating" },
  { value: "finished_at", label: "Finished" },
  { value: "started_at", label: "Started" },
  { value: "progress", label: "Progress" },
];

export function ShelfScreen() {
  const close = useCloseSheet();
  const [status, setStatus] = useState<StatusTab>("ALL");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ShelfSort>("date_added");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [selected, setSelected] = useState<UserBook | null>(null);

  const debouncedQuery = useDebouncedValue(query.trim(), 300);

  const shelf = useShelf({
    status: status === "ALL" ? undefined : status,
    q: debouncedQuery,
    sort,
    order,
  });

  const items = shelf.data?.pages.flatMap((page) => page.items) ?? [];
  const total = shelf.data?.pages[0]?.total ?? null;
  const countLabel =
    total === null
      ? `${items.length} book${items.length === 1 ? "" : "s"} loaded`
      : `${total} book${total === 1 ? "" : "s"}`;

  return (
    <>
      <Sheet
        title="Shelf"
        onClose={close}
        headerExtra={
          <p className="text-xs text-stone-500">
            {shelf.data ? countLabel : "Loading…"}
          </p>
        }
      >
        <div className="mx-auto max-w-2xl space-y-7 px-4 py-5">
          <BookSearchPanel />

          <div className="border-t border-stone-300/70" />

          <section className="space-y-3" aria-labelledby="shelf-heading">
            <h2 id="shelf-heading" className="text-base font-semibold">
              Your shelf
            </h2>

            <div
              className="flex gap-1 overflow-x-auto pb-1"
              role="group"
              aria-label="Filter by status"
            >
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={status === tab.value}
                  onClick={() => setStatus(tab.value)}
                  className={[
                    "shrink-0 rounded-full px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700",
                    status === tab.value
                      ? "bg-stone-800 text-white"
                      : "bg-white text-stone-700 ring-1 ring-stone-300",
                  ].join(" ")}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-40 flex-1 text-sm">
                Filter your shelf
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Title or author"
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2"
                />
              </label>

              <label className="text-sm">
                Sort
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as ShelfSort)
                  }
                  className="mt-1 block rounded border border-stone-300 bg-white px-2 py-2"
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() =>
                  setOrder((current) => (current === "asc" ? "desc" : "asc"))
                }
                aria-label={`Sort ${order === "asc" ? "ascending" : "descending"}`}
                className="rounded border border-stone-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
              >
                {order === "asc" ? "↑ Asc" : "↓ Desc"}
              </button>
            </div>

            {shelf.isPending ? (
              <p className="text-sm text-stone-500" role="status">
                Loading your shelf…
              </p>
            ) : null}

            {shelf.error ? <ErrorNotice error={shelf.error} /> : null}

            {!shelf.isPending && !shelf.error && items.length === 0 ? (
              <p className="rounded border border-dashed border-stone-300 p-4 text-sm text-stone-600">
                {debouncedQuery || status !== "ALL"
                  ? "No books match these filters."
                  : "Your shelf is empty. Search above to add your first book."}
              </p>
            ) : null}

            {items.length > 0 ? (
              <ul className="space-y-2">
                {items.map((userBook) => {
                  const totalPages =
                    userBook.custom_total_pages ??
                    userBook.book.total_pages ??
                    null;
                  const percent = progressPercent(
                    userBook.current_page,
                    totalPages,
                  );

                  return (
                    <li key={userBook.id}>
                      <button
                        type="button"
                        onClick={() => setSelected(userBook)}
                        aria-label={`Open ${userBook.book.title}`}
                        className="flex w-full items-center gap-3 rounded-lg border border-stone-200 bg-white p-3 text-left hover:border-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
                      >
                        <BookCover
                          bookId={userBook.book_id}
                          title={userBook.book.title}
                          author={userBook.book.author}
                          coverUrl={userBook.book.cover_url}
                          className="h-20 w-14 shrink-0 rounded"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {userBook.book.title}
                          </span>
                          <span className="block truncate text-xs text-stone-600">
                            {userBook.book.author ?? "Unknown author"}
                          </span>
                          <span className="mt-1 block text-xs text-stone-500">
                            {userBook.status}
                            {percent === null
                              ? ""
                              : ` · ${percent}%`}
                            {userBook.rating === null ||
                            userBook.rating === undefined
                              ? ""
                              : ` · ${userBook.rating}★`}
                          </span>
                        </span>
                        <span className="text-xs text-stone-400">›</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {shelf.hasNextPage ? (
              <button
                type="button"
                onClick={() => void shelf.fetchNextPage()}
                disabled={shelf.isFetchingNextPage}
                className="w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm font-medium disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
              >
                {shelf.isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            ) : null}
          </section>
        </div>
      </Sheet>

      {selected ? (
        <BookDetail
          key={selected.id}
          userBook={selected}
          onClose={() => setSelected(null)}
          onSaved={(updated) => setSelected(updated)}
        />
      ) : null}
    </>
  );
}
