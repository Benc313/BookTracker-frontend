export function MissingConfig() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f3ede1] px-6 py-10 text-stone-900">
      <div className="max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">myshelf needs Clerk</h1>
        <p className="text-sm text-stone-700">
          <code className="rounded bg-stone-200 px-1 py-0.5">
            VITE_CLERK_PUBLISHABLE_KEY
          </code>{" "}
          is missing, so sign-in cannot start.
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-stone-700">
          <li>
            Copy <code>.env.example</code> to <code>.env.local</code>.
          </li>
          <li>Paste your Clerk publishable key into the new file.</li>
          <li>Restart the dev server.</li>
        </ol>
        <p className="text-xs text-stone-500">
          The key is safe to expose in the browser. Never put a Clerk secret
          key in a Vite environment variable.
        </p>
      </div>
    </main>
  );
}
