const HALF_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

interface RatingInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

/** Ten half-star steps; tapping the active rating clears it. */
export function RatingInput({ value, onChange }: RatingInputProps) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <div className="flex items-center" role="radiogroup" aria-label="Rating">
        {HALF_STEPS.map((rating) => {
          const checked = value === rating;
          return (
            <button
              key={rating}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={`${rating} out of 5`}
              onClick={() => onChange(checked ? null : rating)}
              className={[
                "flex h-7 w-6 items-center justify-center rounded text-lg leading-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-stone-700",
                checked ? "bg-stone-800 text-amber-300" : "text-stone-500 hover:bg-stone-200",
              ].join(" ")}
            >
              <span aria-hidden="true">
                {Number.isInteger(rating) ? "★" : "☆"}
              </span>
            </button>
          );
        })}
      </div>
      <span className="ml-1 text-sm text-stone-600">
        {value === null ? "No rating" : `${value} / 5`}
      </span>
    </div>
  );
}
