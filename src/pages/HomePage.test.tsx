import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../features/auth/context/authContextDef";
import type { AuthContextType } from "../features/auth/types";
import { HomePage } from "./HomePage";
import { NotFoundPage } from "./NotFoundPage";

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

describe("HomePage & NotFoundPage", () => {
  it("renders HomePage hero, quick booking widget, and popular services", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Offline"));

    render(
      <MemoryRouter>
        <AuthContext.Provider value={mockAuth}>
          <HomePage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText("Сервіс перевірених майстрів біля вас")).toBeInTheDocument();
    expect(screen.getByTestId("quick-booking-widget")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Покіс газону та трави")).toBeInTheDocument();
    });
  });

  it("renders NotFoundPage with 404 message and return home link", () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={mockAuth}>
          <NotFoundPage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByTestId("not-found-card")).toBeInTheDocument();
    expect(screen.getByText(/404/)).toBeInTheDocument();
    expect(screen.getByText("Сторінку не знайдено")).toBeInTheDocument();
  });
});
