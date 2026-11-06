import { useEffect, useState, type ReactNode } from "react";
import { Show, useAuth } from "@clerk/react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { setAuthTokenGetter } from "./api/client";
import { useSyncTimezone } from "./api/users";
import { SignInScreen } from "./auth/SignInScreen";
import { PlaceholderScreen } from "./features/placeholder/PlaceholderScreen";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { ShelfScreen } from "./features/shelf/ShelfScreen";
import { RoomLayout } from "./room/RoomLayout";

function LoadingScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f3ede1] text-stone-700">
      <p role="status">Loading myshelf…</p>
    </main>
  );
}

/**
 * Installs Clerk's token getter before any child that can call the API mounts.
 * The cleanup removes it again on sign-out (and while a new getter is swapped
 * in), so a stale token getter can never outlive the session.
 */
function AuthBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAuthTokenGetter(getToken);
    setReady(true);
    return () => setAuthTokenGetter(null);
  }, [getToken]);

  if (!ready) {
    return <LoadingScreen />;
  }

  return <>{children}</>;
}

function SignedInRoutes() {
  // Only mounted once the token getter is installed, so the first `/users/me`
  // request is authenticated.
  useSyncTimezone();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoomLayout />}>
          <Route path="shelf" element={<ShelfScreen />} />
          <Route path="trophies" element={<PlaceholderScreen title="Trophies" />} />
          <Route path="read" element={<PlaceholderScreen title="Read" />} />
          <Route path="friends" element={<PlaceholderScreen title="Friends" />} />
          <Route path="avatar" element={<PlaceholderScreen title="Avatar" />} />
          <Route path="stats" element={<PlaceholderScreen title="Stats" />} />
          <Route path="settings" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function SignedInApp() {
  return (
    <AuthBridge>
      <SignedInRoutes />
    </AuthBridge>
  );
}

export default function App() {
  const { isLoaded } = useAuth();

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  return (
    <>
      <Show when="signed-out">
        <SignInScreen />
      </Show>
      <Show when="signed-in">
        <SignedInApp />
      </Show>
    </>
  );
}
