import { SignOutButton } from "@clerk/react";
import { ErrorNotice } from "../../components/ErrorNotice";
import { Sheet } from "../../components/Sheet";
import { useCloseSheet } from "../../room/useCloseSheet";
import { useMe } from "../../api/users";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-stone-200 py-2">
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="max-w-[65%] break-words text-right text-sm font-medium">
        {value}
      </dd>
    </div>
  );
}

export function SettingsScreen() {
  const close = useCloseSheet();
  const me = useMe();

  return (
    <Sheet title="Settings" onClose={close}>
      <div className="mx-auto max-w-xl space-y-8 px-4 py-6">
        <section aria-labelledby="account-heading">
          <h2 id="account-heading" className="text-base font-semibold">
            Account
          </h2>

          {me.isPending ? (
            <p className="mt-3 text-sm text-stone-500" role="status">
              Loading your profile…
            </p>
          ) : null}

          {me.error ? (
            <div className="mt-3">
              <ErrorNotice error={me.error} />
            </div>
          ) : null}

          {me.data ? (
            <dl className="mt-3">
              <Row label="Username" value={me.data.username ?? "Not set"} />
              <Row label="Email" value={me.data.email ?? "Not set"} />
              <Row label="Timezone" value={me.data.timezone} />
              <Row
                label="Streak"
                value={`${me.data.current_streak} day${
                  me.data.current_streak === 1 ? "" : "s"
                } (best ${me.data.longest_streak})`}
              />
            </dl>
          ) : null}
        </section>

        <section aria-labelledby="session-heading" className="space-y-3">
          <h2 id="session-heading" className="text-base font-semibold">
            Session
          </h2>
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="rounded border border-stone-400 px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700"
            >
              Sign out
            </button>
          </SignOutButton>
        </section>
      </div>
    </Sheet>
  );
}
