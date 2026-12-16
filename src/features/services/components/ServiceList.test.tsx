import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ServiceList } from "./ServiceList";

describe("ServiceList", () => {
  it("filters services by search input, shows empty state, and resets filters", async () => {
    const user = userEvent.setup();
    const onOrderMock = vi.fn();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Offline"));

    render(
      <MemoryRouter>
        <ServiceList onOrder={onOrderMock} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Покіс газону та трави")).toBeInTheDocument();
    });

    // Click category tab "Електрика"
    await user.click(screen.getByRole("tab", { name: "Електрика" }));
    expect(screen.getByText("Монтаж та ремонт електрики")).toBeInTheDocument();
    expect(screen.queryByText("Покіс газону та трави")).not.toBeInTheDocument();

    // Type non-matching query -> empty state
    const searchInput = screen.getByLabelText("Пошук послуги в каталозі");
    await user.type(searchInput, "неіснуюча_послуга_xyz");
    expect(screen.getByText("За вашим запитом нічого не знайдено")).toBeInTheDocument();

    // Reset filters
    await user.click(screen.getByRole("button", { name: "Скинути фільтри" }));
    expect(screen.getByText("Покіс газону та трави")).toBeInTheDocument();
  });
});
