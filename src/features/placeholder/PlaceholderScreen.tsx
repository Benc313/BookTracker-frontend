import { Sheet } from "../../components/Sheet";
import { useCloseSheet } from "../../room/useCloseSheet";

const DESCRIPTIONS: Record<string, string> = {
  Trophies: "Your reading achievements and unlockable trophies live here.",
  Read: "Start a reading session and log your pages.",
  Friends: "Add friends, peek at their shelves and swap recommendations.",
  Avatar: "Dress up your paper-doll avatar.",
  Stats: "Your reading wrapped: books, pages, streaks and best hours.",
};

/** Phase-1 placeholder that still exercises routing and the sheet overlay. */
export function PlaceholderScreen({ title }: { title: string }) {
  const close = useCloseSheet();

  return (
    <Sheet title={title} onClose={close}>
      <div className="mx-auto max-w-xl px-4 py-10">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-stone-600">
          {DESCRIPTIONS[title] ?? "This part of the room is being built."}
        </p>
        <p className="mt-6 inline-block rounded-full bg-stone-200 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-stone-600">
          Coming in phase 2
        </p>
      </div>
    </Sheet>
  );
}
