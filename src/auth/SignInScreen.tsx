import { SignIn } from "@clerk/react";

export function SignInScreen() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#f3ede1] px-4 py-10 text-stone-900">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">myshelf</h1>
        <p className="mt-1 text-sm text-stone-600">
          Sign in to step into your reading room.
        </p>
      </div>
      <SignIn routing="hash" />
    </main>
  );
}
