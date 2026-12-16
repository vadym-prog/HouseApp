import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../features/auth/context/authContextDef";
import type { AuthContextType, User } from "../features/auth/types";
import { BookingPage } from "./BookingPage";

const clientUser: User = {
  id: "usr_demo_1001",
  name: "Олександр Коваль",
  email: "client.koval@gmail.com",
  phone: "671234567",
  role: "client",
  city: "Ужгород",
  structuredAddress: {
    city: "Ужгород",
    street: "Собранецька",
    house: "14",
    apartment: "25",
  },
};

const mockAuthContext: AuthContextType = {
  user: clientUser,
  token: "jwt_123",
  isAuthenticated: true,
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

describe("BookingPage", () => {
  it("prefills structured address from authenticated client profile and submits booking", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch")
      // useServices call
      .mockRejectedValueOnce(new Error("Offline fallback"))
      // POST /api/bookings call
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: "bk_test_99",
          status: "pending",
          createdAt: "2026-12-16T12:00:00.000Z",
          data: {
            phone: "671234567",
            address: "м. Ужгород, вул. Собранецька, буд. 14, кв. 25",
          },
        }),
      } as Response);

    render(
      <MemoryRouter>
        <AuthContext.Provider value={mockAuthContext}>
          <BookingPage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByDisplayValue("Ужгород")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Собранецька")).toBeInTheDocument();
    expect(screen.getByDisplayValue("14")).toBeInTheDocument();
    expect(screen.getByDisplayValue("25")).toBeInTheDocument();
    expect(screen.getByText("м. Ужгород, вул. Собранецька, буд. 14, кв. 25")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Підтвердити замовлення майстра/i }));

    await waitFor(() => {
      expect(screen.getByText("Заявку успішно оформлено!")).toBeInTheDocument();
    });
    expect(screen.getByText(/#bk_test_99/)).toBeInTheDocument();
  });

  it("shows phone validation error when phone is too short", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Offline"));

    const guestCtx: AuthContextType = {
      ...mockAuthContext,
      user: null,
      token: null,
      isAuthenticated: false,
    };

    render(
      <MemoryRouter>
        <AuthContext.Provider value={guestCtx}>
          <BookingPage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    await user.type(screen.getByPlaceholderText("Собранецька"), "Головна");
    await user.type(screen.getByPlaceholderText("14"), "10");
    await user.type(screen.getByPlaceholderText("Олександр"), "Іван");
    await user.type(screen.getByLabelText("Номер телефону"), "123");
    await user.click(screen.getByRole("button", { name: /Підтвердити замовлення майстра/i }));

    expect(
      screen.getByText("Вкажіть номер телефону для підтвердження виклику")
    ).toBeInTheDocument();
  });
});
