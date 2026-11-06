import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { throwApiError, toAppError } from "./errors";
import type { components } from "./schema";

export type User = components["schemas"]["UserRead"];

export const meQueryKey = ["users", "me"] as const;

async function fetchMe(): Promise<User> {
  const { data, error, response } = await api.GET("/api/v1/users/me");
  if (!response.ok) {
    throwApiError(response.status, error as unknown);
  }
  if (!data) {
    throw new Error("The API returned no profile.");
  }
  return data;
}

export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: fetchMe,
    staleTime: 60_000,
  });
}

/**
 * The backend uses the timezone for streaks and stats. On the first successful
 * `/users/me` load, push the browser timezone when it differs.
 */
export function useSyncTimezone() {
  const queryClient = useQueryClient();
  const { data, dataUpdatedAt } = useMe();
  const attempted = useRef(false);

  const { mutate } = useMutation({
    mutationFn: async (timezone: string) => {
      const { data: updated, error, response } = await api.PATCH(
        "/api/v1/users/me",
        { body: { timezone } },
      );
      if (error || !updated) {
        throwApiError(response.status, error);
      }
      return updated;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(meQueryKey, updated);
    },
    onError: (error) => {
      // A rejected timezone must not break the app; the profile screen shows
      // the stored value. Release the guard so a later mount/refetch in this
      // session can try again.
      attempted.current = false;
      console.warn("Could not sync timezone:", toAppError(error).message);
    },
  });

  useEffect(() => {
    if (!data || attempted.current) {
      return;
    }
    const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!browserTimezone || browserTimezone === data.timezone) {
      return;
    }
    attempted.current = true;
    mutate(browserTimezone);
  }, [data, dataUpdatedAt, mutate]);
}
