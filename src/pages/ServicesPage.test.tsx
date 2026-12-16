import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../features/auth/context/authContextDef";
import type { AuthContextType } from "../features/auth/types";
import { ServicesPage } from "./ServicesPage";

const mockAuth: AuthContextType = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  login: vi.fn(),
  register: vi.fn(),
  updateProfile: vi.fn(),
  logout: vi.fn(),
  clearError: vi.fn(),
  isAuthModalOpen: false,
  authModalMode: "login",
  openAuthModal: vi.fn(),
  closeAuthModal: vi.fn(),
};

describe("ServicesPage", () => {
  it("filters by category, searches, sorts by price and name, and shows empty state", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Offline"));

    render(
      <MemoryRouter>
        <AuthContext.Provider value={mockAuth}>
          <ServicesPage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Каталог послуг майстрів")).toBeInTheDocument();
    });

    // Sort by price ascending, descending, and name
    const sortSelect = screen.getByLabelText("Сортування послуг");
    await user.selectOptions(sortSelect, "price-asc");
    await user.selectOptions(sortSelect, "price-desc");
    await user.selectOptions(sortSelect, "name");

    // Filter by category "Сантехніка"
    await user.click(screen.getByRole("button", { name: "Сантехніка" }));
    expect(screen.getByText("Сантехнічні роботи")).toBeInTheDocument();
    expect(screen.queryByText("Покіс газону та трави")).not.toBeInTheDocument();

    // Search for non-existent service -> empty state
    await user.type(screen.getByLabelText("Пошук послуги"), "неіснуюча_послуга");
    expect(screen.getByText("За вашим запитом нічого не знайдено")).toBeInTheDocument();
  });
});
