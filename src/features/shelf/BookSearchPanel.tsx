import { useState } from "react";
import { ErrorNotice } from "../../components/ErrorNotice";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { BookCover } from "./BookCover";
import {
  useAddUserBook,
  useBookSearch,
  type BookSearchResult,
  type BookStatus,
} from "./shelfApi";

const STATUSES: BookStatus[] = ["TBR", "READING", "FINISHED", "DNF"];

export function BookSearchPanel() {
  const [query, setQuery] = useState("");
  const [statuses, setStatuses] = useState<Record<string, BookStatus>>({});
  const [addedIds, setAddedIds] = useState<string[]>([]);

  const debounced = useDebouncedValue(query.trim(), 300);
  const search = useBookSearch(debounced);
  const add = useAddUserBook();

  const addBook = (book: BookSearchResult) => {
    add.mutate(
      {
        book_id: book.id,
        status: statuses[book.id] ?? "TBR",
        current_page: 0,
        title: book.title,
        author: book.author,
        cover_url: book.cover_url,
        total_pages: book.total_pages,
      },
      {
        onSuccess: () => {
          setAddedIds((current) => [...current, book.id]);
        },
      },
    );
  };

  return (
    <section className="space-y-3" aria-labelledby="book-search-heading">
      <div>
        <h2 id="book-search-heading" className="text-base font-semibold">
          Add a book
        </h2>
        <p className="text-sm text-stone-600">
          Search by title, author or ISBN. Results come from Google Books.
        </p>
      </div>

      <label className="block text-sm">
        <span className="sr-only">Search books</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search books…"
          className="w-full rounded border border-stone-300 bg-white px-3 py-2"
        />
      </label>

      {debounced.length > 0 && debounced.length < 2 ? (
        <p className="text-xs text-stone-500">
          Type at least 2 characters to search.
        </p>
      ) : null}

      {search.isFetching ? (
        <p className="text-sm text-stone-500" role="status">
          Searching…
        </p>
      ) : null}

      {search.error ? <ErrorNotice error={search.error} /> : null}

      {add.error ? <ErrorNotice error={add.error} /> : null}

      {search.data && search.data.length === 0 && !search.isFetching ? (
        <p className="text-sm text-stone-500">No books found.</p>
      ) : null}

      {search.data && search.data.length > 0 ? (
        <ul className="divide-y divide-stone-200 rounded border border-stone-200 bg-white">
          {search.data.map((book) => {
            const added = addedIds.includes(book.id);
            return (
              <li key={book.id} className="flex gap-3 p-3">
                <BookCover
                  bookId={book.id}
                  title={book.title}
                  author={book.author}
                  coverUrl={book.cover_url}
                  className="h-20 w-14 shrink-0 rounded"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-tight">
                    {book.title}
                  </p>
                  <p className="text-xs text-stone-600">
                    {book.author ?? "Unknown author"}
                    {book.total_pages === null
                      ? ""
                      : ` · ${book.total_pages} pages`}
                  </p>

                  <div className="mt-2 flex items-center gap-2">
                    <label className="text-xs">
                      <span className="sr-only">
                        Status for {book.title}
                      </span>
                      <select
                        value={statuses[book.id] ?? "TBR"}
                        onChange={(event) =>
                          setStatuses((current) => ({
                            ...current,
                            [book.id]: event.target.value as BookStatus,
                          }))
                        }
                        className="rounded border border-stone-300 bg-white px-2 py-1 text-xs"
                      >
                        {STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => addBook(book)}
                      disabled={add.isPending || added}
                      className="rounded bg-stone-800 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
                    >
                      {added ? "Added" : "Add to shelf"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
