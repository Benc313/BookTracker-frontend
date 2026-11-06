import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "../../api/client";
import { throwApiError } from "../../api/errors";
import type { components } from "../../api/schema";

export type BookStatus = components["schemas"]["BookStatus"];
export type UserBook = components["schemas"]["UserBookRead"];
export type BookSearchResult = components["schemas"]["BookSearchResult"];
export type UserBookCreate = components["schemas"]["UserBookCreate"];
export type UserBookUpdate = components["schemas"]["UserBookUpdate"];

export type ShelfSort =
  | "date_added"
  | "title"
  | "author"
  | "rating"
  | "finished_at"
  | "started_at"
  | "progress";

export interface ShelfFilters {
  status?: BookStatus;
  q: string;
  sort: ShelfSort;
  order: "asc" | "desc";
}

const PAGE_SIZE = 20;

export const shelfKeys = {
  all: ["user-books"] as const,
  list: (filters: ShelfFilters) =>
    [...shelfKeys.all, "list", filters] as const,
  search: (q: string) => ["books", "search", q] as const,
};

export function useShelf(filters: ShelfFilters) {
  return useInfiniteQuery({
    queryKey: shelfKeys.list(filters),
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET("/api/v1/user-books", {
        params: {
          query: {
            status: filters.status ?? null,
            q: filters.q || null,
            sort: filters.sort,
            order: filters.order,
            limit: PAGE_SIZE,
            offset: pageParam,
          },
        },
      });

      if (error || !data) {
        throwApiError(response.status, error);
      }

      const totalHeader = response.headers.get("X-Total-Count");
      // A missing/invalid header means "unknown", not "zero". Keep paging
      // until a page comes back shorter than the requested page size. Only a
      // non-negative integer string is a usable total.
      const trimmed = totalHeader === null ? "" : totalHeader.trim();
      const total = /^\d+$/.test(trimmed) ? Number(trimmed) : null;

      return {
        items: data,
        total,
        offset: pageParam,
      };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => {
      const nextOffset = lastPage.offset + lastPage.items.length;
      if (lastPage.total !== null) {
        return nextOffset < lastPage.total ? nextOffset : undefined;
      }
      return lastPage.items.length === PAGE_SIZE ? nextOffset : undefined;
    },
  });
}

export function useBookSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: shelfKeys.search(trimmed),
    enabled: trimmed.length >= 2,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/api/v1/books/search",
        { params: { query: { q: trimmed, max_results: 15 } } },
      );
      if (error || !data) {
        throwApiError(response.status, error);
      }
      return data.items;
    },
  });
}

export function useAddUserBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UserBookCreate) => {
      const { data, error, response } = await api.POST("/api/v1/user-books", {
        body: payload,
      });
      if (error || !data) {
        throwApiError(response.status, error);
      }
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shelfKeys.all });
    },
  });
}

export function useUpdateUserBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: string;
      body: UserBookUpdate;
    }) => {
      const { data, error, response } = await api.PATCH(
        "/api/v1/user-books/{user_book_id}",
        { params: { path: { user_book_id: id } }, body },
      );
      if (error || !data) {
        throwApiError(response.status, error);
      }
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shelfKeys.all });
    },
  });
}

export function useDeleteUserBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.DELETE(
        "/api/v1/user-books/{user_book_id}",
        { params: { path: { user_book_id: id } } },
      );
      if (error) {
        throwApiError(response.status, error);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shelfKeys.all });
    },
  });
}
