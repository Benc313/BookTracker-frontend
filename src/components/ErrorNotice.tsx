import { toAppError } from "../api/errors";

export function ErrorNotice({ error }: { error: unknown }) {
  const mapped = toAppError(error);

  return (
    <div
      role="alert"
      className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
    >
      <p>{mapped.message}</p>

      {mapped.kind === "premium" ? (
        <p className="mt-1 font-medium">
          Upgrade to premium to unlock{" "}
          <span className="font-mono">{mapped.feature}</span>.
        </p>
      ) : null}

      {mapped.kind === "validation" && mapped.fields?.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {mapped.fields.map((issue) => (
            <li key={`${issue.field}-${issue.message}`}>
              <span className="font-medium">{issue.field}</span>:{" "}
              {issue.message}
            </li>
          ))}
        </ul>
      ) : null}

      {mapped.kind === "network" || mapped.kind === "unavailable" ? (
        <p className="mt-1 text-amber-800">
          Check your connection, then try again.
        </p>
      ) : null}
    </div>
  );
}
