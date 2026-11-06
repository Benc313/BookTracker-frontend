import { useEffect, useRef, useState } from "react";
import { toAppError } from "../../api/errors";
import {
  useDeleteUserBook,
  useUpdateUserBook,
  type BookStatus,
  type UserBook,
  type UserBookUpdate,
} from "./shelfApi";
import { BookCover } from "./BookCover";
import { RatingInput } from "./RatingInput";
import { progressPercent } from "./progress";

const STATUSES: BookStatus[] = ["TBR", "READING", "FINISHED", "DNF"];
const STATUS_LABEL: Record<BookStatus, string> = {
  TBR: "To be read",
  READING: "Reading",
  FINISHED: "Finished",
  DNF: "Did not finish",
};

interface BookDetailProps {
  userBook: UserBook;
  onClose: () => void;
  onSaved: (updated: UserBook) => void;
}

export function BookDetail({ userBook, onClose, onSaved }: BookDetailProps) {
  const [status, setStatus] = useState<BookStatus>(userBook.status);
  const [currentPage, setCurrentPage] = useState(String(userBook.current_page));
  const [customTotal, setCustomTotal] = useState(
    userBook.custom_total_pages === null || userBook.custom_total_pages === undefined
      ? ""
      : String(userBook.custom_total_pages),
  );
  const [rating, setRating] = useState<number | null>(userBook.rating ?? null);
  const [review, setReview] = useState(userBook.review_text ?? "");
  const [visibility, setVisibility] = useState<"public" | "friends">(
    userBook.review_visibility === "public" ? "public" : "friends",
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const update = useUpdateUserBook();
  const remove = useDeleteUserBook();

  const removeTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmRemoveRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // When the inline confirmation opens, move focus to its confirm button; when
  // it closes (cancel or a failed removal), return focus to the trigger so
  // keyboard users aren't stranded.
  const prevConfirming = useRef(confirmingRemove);
  useEffect(() => {
    if (prevConfirming.current === confirmingRemove) {
      return;
    }
    prevConfirming.current = confirmingRemove;
    if (confirmingRemove) {
      confirmRemoveRef.current?.focus();
    } else {
      removeTriggerRef.current?.focus();
    }
  }, [confirmingRemove]);

  const totalPages =
    userBook.custom_total_pages ?? userBook.book.total_pages ?? null;
  const percent = progressPercent(userBook.current_page, totalPages);

  const save = async (body: UserBookUpdate) => {
    setNotice(null);
    try {
      const updated = await update.mutateAsync({ id: userBook.id, body });
      onSaved(updated);
      return updated;
    } catch (error) {
      setNotice(toAppError(error).message);
      return null;
    }
  };

  const changeStatus = async (next: BookStatus) => {
    // The server is the source of truth: only show the new status once the
    // PATCH resolves, otherwise the select keeps the last saved value.
    const updated = await save({ status: next });
    if (updated) {
      setStatus(updated.status);
      setCurrentPage(String(updated.current_page));
    }
  };

  const savePage = async () => {
    const page = Number(currentPage);
    if (!Number.isInteger(page) || page < 0) {
      setNotice("Current page must be a whole number of 0 or more.");
      return;
    }
    const updated = await save({ current_page: page });
    if (updated) {
      setCurrentPage(String(updated.current_page));
    }
  };

  const savePageCount = async () => {
    const trimmed = customTotal.trim();
    if (trimmed === "") {
      // The backend accepts null here, which clears the custom page count.
      const updated = await save({ custom_total_pages: null });
      if (updated) {
        setCustomTotal(
          updated.custom_total_pages === null ||
            updated.custom_total_pages === undefined
            ? ""
            : String(updated.custom_total_pages),
        );
      }
      return;
    }
    const total = Number(trimmed);
    if (!Number.isInteger(total) || total < 1) {
      setNotice("Page count must be a whole number of at least 1.");
      return;
    }
    const updated = await save({ custom_total_pages: total });
    if (updated) {
      setCustomTotal(
        updated.custom_total_pages === null ||
          updated.custom_total_pages === undefined
          ? ""
          : String(updated.custom_total_pages),
      );
    }
  };

  const saveRating = async (next: number | null) => {
    // Do not paint the rating optimistically; a failed PATCH leaves the last
    // server value visible next to the error message.
    const updated = await save({ rating: next });
    if (updated) {
      setRating(updated.rating ?? null);
    }
  };

  const saveReview = async () => {
    const updated = await save({
      review_text: review,
      review_visibility: visibility,
    });
    if (updated) {
      setReview(updated.review_text ?? "");
      setVisibility(
        updated.review_visibility === "public" ? "public" : "friends",
      );
    }
  };

  const removeBook = async () => {
    setNotice(null);
    try {
      await remove.mutateAsync(userBook.id);
      onClose();
    } catch (error) {
      setNotice(toAppError(error).message);
      setConfirmingRemove(false);
    }
  };

  const busy = update.isPending || remove.isPending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${userBook.book.title} details`}
      data-detail-open="true"
      className="fixed inset-0 z-50 flex flex-col bg-[#fbf7ef] text-stone-900"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-stone-300/70 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-1 text-sm font-medium text-stone-600 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-stone-700"
        >
          Back
        </button>
        <span className="truncate px-2 text-sm font-semibold">Book details</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close book details"
          className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-stone-600 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-stone-700"
        >
          ×
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-7 px-4 py-5">
          <div className="flex gap-4">
            <BookCover
              bookId={userBook.book_id}
              title={userBook.book.title}
              author={userBook.book.author}
              coverUrl={userBook.book.cover_url}
              className="h-36 w-24 shrink-0 rounded"
            />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold leading-tight">
                {userBook.book.title}
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                {userBook.book.author ?? "Unknown author"}
              </p>
              <p className="mt-3 text-sm text-stone-700">
                {percent === null
                  ? "Page count unknown"
                  : `${percent}% complete`}{" "}
                <span className="text-stone-500">
                  ({userBook.current_page}
                  {totalPages === null ? "" : ` / ${totalPages}`} pages)
                </span>
              </p>
              {percent !== null ? (
                <div
                  className="mt-2 h-2 w-40 overflow-hidden rounded bg-stone-200"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-label="Reading progress"
                >
                  <div
                    className="h-full bg-stone-700"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              ) : null}
            </div>
          </div>

          {notice ? (
            <p
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
            >
              {notice}
            </p>
          ) : null}

          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Status
            </h3>
            <select
              aria-label="Reading status"
              value={status}
              disabled={busy}
              onChange={(event) =>
                void changeStatus(event.target.value as BookStatus)
              }
              className="w-full rounded border border-stone-300 bg-white px-3 py-2"
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABEL[option]}
                </option>
              ))}
            </select>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Progress
            </h3>
            <div className="flex items-end gap-2">
              <label className="flex-1 text-sm">
                Current page
                <input
                  type="number"
                  min={0}
                  value={currentPage}
                  onChange={(event) => setCurrentPage(event.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2"
                />
              </label>
              <button
                type="button"
                onClick={() => void savePage()}
                disabled={busy}
                className="rounded bg-stone-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
              >
                Save page
              </button>
            </div>

            <div className="flex items-end gap-2">
              <label className="flex-1 text-sm">
                Page count
                <input
                  type="number"
                  min={1}
                  placeholder={
                    userBook.book.total_pages === null
                      ? "Set page count"
                      : String(userBook.book.total_pages)
                  }
                  value={customTotal}
                  onChange={(event) => setCustomTotal(event.target.value)}
                  className="mt-1 w-full rounded border border-stone-300 bg-white px-3 py-2"
                />
              </label>
              <button
                type="button"
                onClick={() => void savePageCount()}
                disabled={busy}
                className="rounded border border-stone-400 px-3 py-2 text-sm font-medium disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
              >
                Set page count
              </button>
            </div>
            {totalPages === null ? (
              <p className="text-xs text-stone-500">
                The edition has no page count. Set one to track progress.
              </p>
            ) : null}
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Rating
            </h3>
            <RatingInput value={rating} onChange={(next) => void saveRating(next)} />
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Review
            </h3>
            <textarea
              value={review}
              onChange={(event) => setReview(event.target.value)}
              rows={5}
              maxLength={10000}
              placeholder="What did you think?"
              className="w-full rounded border border-stone-300 bg-white px-3 py-2"
            />
            <div className="flex items-center gap-2">
              <label className="text-sm">
                Visibility
                <select
                  value={visibility}
                  onChange={(event) =>
                    setVisibility(event.target.value as "public" | "friends")
                  }
                  className="ml-2 rounded border border-stone-300 bg-white px-2 py-1"
                >
                  <option value="friends">Friends</option>
                  <option value="public">Public</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => void saveReview()}
                disabled={busy}
                className="ml-auto rounded bg-stone-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
              >
                Save review
              </button>
            </div>
          </section>

          <section className="border-t border-stone-300 pt-4">
            {confirmingRemove ? (
              <div
                role="alertdialog"
                aria-label="Confirm removal from shelf"
                className="space-y-3 rounded-lg border border-red-300 bg-red-50 p-3"
              >
                <p className="text-sm text-red-900">
                  Remove “{userBook.book.title}” from your shelf? This cannot be
                  undone.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    ref={confirmRemoveRef}
                    onClick={() => void removeBook()}
                    disabled={busy}
                    className="rounded bg-red-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                  >
                    {remove.isPending ? "Removing…" : "Remove book"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingRemove(false)}
                    disabled={busy}
                    className="rounded border border-stone-400 px-3 py-2 text-sm font-medium disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                ref={removeTriggerRef}
                onClick={() => {
                  setNotice(null);
                  setConfirmingRemove(true);
                }}
                disabled={busy}
                className="rounded border border-red-400 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Remove from shelf
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
