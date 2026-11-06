import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { Sheet } from "../components/Sheet";
import { RoomScene } from "./RoomScene";
import { ROOM_VIEWS } from "./roomConfig";

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderRoom() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <RoomScene />
      <LocationProbe />
    </MemoryRouter>,
  );
}

function activeView() {
  return ROOM_VIEWS.find(
    (view) =>
      screen.getByTestId(`room-view-${view.id}`).getAttribute("data-active") ===
      "true",
  );
}

describe("RoomScene navigation", () => {
  it("starts on the middle view", () => {
    renderRoom();

    expect(activeView()?.id).toBe("middle");
    expect(
      screen.getByRole("button", { name: "Go to middle view" }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("moves with the arrow buttons and stops without wrapping", async () => {
    const user = userEvent.setup();
    renderRoom();

    const previous = screen.getByRole("button", {
      name: "Previous room view",
    });
    const next = screen.getByRole("button", { name: "Next room view" });

    await user.click(previous);
    expect(activeView()?.id).toBe("left");
    expect(previous).toBeDisabled();

    await user.click(previous);
    expect(activeView()?.id).toBe("left");

    await user.click(next);
    await user.click(next);
    expect(activeView()?.id).toBe("right");
    expect(next).toBeDisabled();

    await user.click(next);
    expect(activeView()?.id).toBe("right");
  });

  it("navigates with keyboard arrows without wrapping", () => {
    renderRoom();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(activeView()?.id).toBe("right");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(activeView()?.id).toBe("right");

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(activeView()?.id).toBe("middle");

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(activeView()?.id).toBe("left");

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(activeView()?.id).toBe("left");
  });

  it("ignores arrow keys while a feature sheet is open", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <RoomScene />
        <Sheet title="Shelf" onClose={() => {}}>
          <p>Shelf content</p>
        </Sheet>
        <LocationProbe />
      </MemoryRouter>,
    );

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowRight" });

    expect(activeView()?.id).toBe("middle");
  });

  it("ignores arrow keys while the book detail dialog is open", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <RoomScene />
        {/* BookDetail renders exactly this modal dialog shell. */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Book details"
          data-detail-open="true"
        />
        <LocationProbe />
      </MemoryRouter>,
    );

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowRight" });

    expect(activeView()?.id).toBe("middle");
  });
});

describe("RoomScene hotspots", () => {
  it("renders every configured hotspot as a labelled button", async () => {
    const user = userEvent.setup();
    renderRoom();

    for (const view of ROOM_VIEWS) {
      await user.click(
        screen.getByRole("button", { name: `Go to ${view.id} view` }),
      );
      const panel = screen.getByTestId(`room-view-${view.id}`);

      for (const hotspot of view.hotspots) {
        expect(
          within(panel).getByRole("button", { name: hotspot.label }),
        ).toBeInTheDocument();
      }
    }
  });

  it("opens the configured route when a hotspot is clicked", async () => {
    const user = userEvent.setup();
    renderRoom();

    const middle = screen.getByTestId("room-view-middle");
    await user.click(
      within(middle).getByRole("button", { name: "Reading desk" }),
    );

    expect(screen.getByTestId("location")).toHaveTextContent("/read");
  });
});
