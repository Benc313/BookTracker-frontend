import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookDetail } from "./BookDetail";
import type { UserBook } from "./shelfApi";

const { patchMock, deleteMock } = vi.hoisted(() => ({
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  api: { PATCH: patchMock, DELETE: deleteMock },
}));

const userBook = {
  id: "ub-1",
  user_id: "user-1",
  book_id: "book-1",
  status: "READING",
  current_page: 10,
  custom_total_pages: null,
  rating: 3,
  review_text: null,
  review_visibility: "friends",
  started_at: null,
  finished_at: null,
  book: {
    id: "book-1",
    title: "Dune",
    author: "Frank Herbert",
    cover_url: null,
    total_pages: 500,
  },
} as unknown as UserBook;

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderDetail() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  render(
    <Wrapper>
      <BookDetail userBook={userBook} onClose={() => {}} onSaved={() => {}} />
    </Wrapper>,
  );
}

beforeEach(() => {
  patchMock.mockReset();
  deleteMock.mockReset();
});

describe("BookDetail mutation failures", () => {
  it("keeps the previous status when the PATCH fails", async () => {
    patchMock.mockResolvedValue({
      error: { detail: "server says no" },
      response: jsonResponse({ detail: "server says no" }, 500),
    });
    const user = userEvent.setup();
    renderDetail();

    const status = screen.getByLabelText("Reading status");
    expect(status).toHaveValue("READING");

    await user.selectOptions(status, "FINISHED");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "server says no",
    );
    expect(status).toHaveValue("READING");
  });

  it("keeps the previous rating when the PATCH fails", async () => {
    patchMock.mockResolvedValue({
      error: { detail: "server says no" },
      response: jsonResponse({ detail: "server says no" }, 500),
    });
    const user = userEvent.setup();
    renderDetail();

    expect(screen.getByRole("radio", { name: "3 out of 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await user.click(screen.getByRole("radio", { name: "4 out of 5" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "server says no",
    );
    expect(screen.getByRole("radio", { name: "3 out of 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "4 out of 5" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });
});

describe("BookDetail page count", () => {
  it("clears the custom page count with a null body when the input is empty", async () => {
    patchMock.mockResolvedValue({
      data: { ...userBook, custom_total_pages: null },
      response: jsonResponse({}, 200),
    });
    const user = userEvent.setup();
    renderDetail();

    const pageCount = screen.getByLabelText(/page count/i);
    await user.clear(pageCount);
    await user.click(screen.getByRole("button", { name: "Set page count" }));

    await waitFor(() => expect(patchMock).toHaveBeenCalledTimes(1));
    expect(patchMock).toHaveBeenCalledWith(
      "/api/v1/user-books/{user_book_id}",
      expect.objectContaining({
        params: { path: { user_book_id: "ub-1" } },
        body: { custom_total_pages: null },
      }),
    );
  });
});

describe("BookDetail remove confirmation", () => {
  it("asks in-app instead of using window.confirm", async () => {
    const user = userEvent.setup();
    renderDetail();

    await user.click(screen.getByRole("button", { name: "Remove from shelf" }));

    expect(
      screen.getByRole("alertdialog", { name: "Confirm removal from shelf" }),
    ).toBeInTheDocument();
    expect(deleteMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("alertdialog", { name: "Confirm removal from shelf" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove from shelf" }),
    ).toBeInTheDocument();
  });

  it("moves focus to the confirm button and back on cancel", async () => {
    const user = userEvent.setup();
    renderDetail();

    await user.click(screen.getByRole("button", { name: "Remove from shelf" }));

    expect(
      screen.getByRole("button", { name: "Remove book" }),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.getByRole("button", { name: "Remove from shelf" }),
    ).toHaveFocus();
  });
});
