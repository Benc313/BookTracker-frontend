import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useShelf, type ShelfFilters } from "./shelfApi";

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock("../../api/client", () => ({ api: { GET: getMock } }));

const filters: ShelfFilters = { q: "", sort: "date_added", order: "desc" };

function makeItems(prefix: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index}`,
  }));
}

function jsonResponse(
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

beforeEach(() => {
  getMock.mockReset();
});

describe("useShelf pagination", () => {
  it("keeps paging when X-Total-Count is missing", async () => {
    getMock.mockImplementation(
      async (
        _path: string,
        init: { params: { query: { offset: number } } },
      ) => {
        const offset = init.params.query.offset;
        // 20 items is a full page, so another page may exist; the second page
        // is short, which is the only signal that the list ended.
        const data = offset === 0 ? makeItems("a", 20) : makeItems("b", 3);
        return { data, response: jsonResponse(data) };
      },
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { result } = renderHook(() => useShelf(filters), {
      wrapper: wrapperFor(queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0]?.total).toBeNull();
    expect(result.current.hasNextPage).toBe(true);

    await result.current.fetchNextPage();

    await waitFor(() =>
      expect(result.current.data?.pages).toHaveLength(2),
    );
    expect(getMock).toHaveBeenCalledTimes(2);
    expect(
      (getMock.mock.calls[1]?.[1] as { params: { query: { offset: number } } })
        .params.query.offset,
    ).toBe(20);
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe("useShelf X-Total-Count parsing", () => {
  it.each([
    ["empty string", "", null],
    ["whitespace", "  ", null],
    ["negative integer", "-1", null],
    ["non-numeric", "abc", null],
    ["decimal", "1.5", null],
    ["valid integer", "42", 42],
  ])("treats %s as %s", async (_label, headerValue, expected) => {
    getMock.mockImplementation(async () => {
      const data = makeItems("a", 3);
      return {
        data,
        response: jsonResponse(data, { "X-Total-Count": headerValue }),
      };
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { result } = renderHook(() => useShelf(filters), {
      wrapper: wrapperFor(queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0]?.total).toBe(expected);
  });
});
