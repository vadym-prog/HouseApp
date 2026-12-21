import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../features/auth/context/authContextDef";
import type { AuthContextType, User } from "../features/auth/types";
import { AuthPage } from "./AuthPage";

const createMockAuth = (overrides: Partial<AuthContextType> = {}): AuthContextType => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  login: vi.fn().mockResolvedValue(true),
  register: vi.fn().mockResolvedValue(true),
  updateProfile: vi.fn().mockResolvedValue(true),
  logout: vi.fn(),
  clearError: vi.fn(),
  isAuthModalOpen: false,
  authModalMode: "login",
  openAuthModal: vi.fn(),
  closeAuthModal: vi.fn(),
  ...overrides,
});

const renderAuthPage = (ctx: AuthContextType) =>
  render(
    <MemoryRouter>
      <AuthContext.Provider value={ctx}>
        <AuthPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );

describe("AuthPage", () => {
  it("validates @gmail.com on guest login and switches between Client/Master registration fields", async () => {
    const user = userEvent.setup();
    const ctx = createMockAuth();
    renderAuthPage(ctx);

    await user.type(screen.getByPlaceholderText("example@gmail.com"), "invalid@meta.ua");
    await user.type(screen.getByPlaceholderText("Введіть ваш пароль"), "123456");
    await user.click(screen.getByRole("button", { name: /Увійти як клієнт/i }));

    expect(screen.getByRole("alert")).toHaveTextContent("@gmail.com");
    expect(ctx.login).not.toHaveBeenCalled();

    // Switch to Register tab and Master role
    await user.click(screen.getByRole("button", { name: "Реєстрація" }));
    expect(screen.getByText(/Адреса за замовчуванням/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Я Майстер/i }));
    expect(screen.queryByText(/Адреса за замовчуванням/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Спеціальність / профіль робіт")).toBeInTheDocument();
  });

  it("renders empty state for new client and allows adding formatted structured address", async () => {
    const user = userEvent.setup();
    const updateProfileMock = vi.fn().mockResolvedValue(true);
    const clientUser: User = {
      id: "usr_new_client",
      name: "Марія Тест",
      email: "maria.test@gmail.com",
      phone: "+380 50 111 22 33",
      role: "client",
      city: "Ужгород",
      structuredAddresses: [],
      addresses: [],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    } as Response);

    renderAuthPage(
      createMockAuth({
        user: clientUser,
        token: "jwt_client",
        isAuthenticated: true,
        updateProfile: updateProfileMock,
      })
    );

    await waitFor(() => {
      expect(screen.getByText("У вас поки немає замовлень")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Додати адресу/i }));
    await user.type(screen.getByPlaceholderText("Собранецька"), "соборна");
    await user.type(screen.getByPlaceholderText("14"), "7");
    await user.type(screen.getByPlaceholderText("25"), "12");

    expect(screen.getByText("м. Ужгород, вул. Соборна, буд. 7, кв. 12")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Зберегти адресу" }));
    expect(updateProfileMock).toHaveBeenCalledWith(
      expect.objectContaining({
        formattedAddress: "м. Ужгород, вул. Соборна, буд. 7, кв. 12",
      })
    );
  });

  it("renders Master cabinet without address block, filters requests by specialty, and accepts a booking", async () => {
    const user = userEvent.setup();
    const masterUser: User = {
      id: "usr_master_1",
      name: "Іван Петренко",
      email: "master.plumbing@gmail.com",
      phone: "+380 50 777 11 22",
      role: "master",
      city: "Ужгород",
      specialization: "plumbing",
      experience: "5+",
    };

    const mockBookings = [
      {
        id: "bk_plumb_1",
        userId: "usr_1",
        masterId: null,
        category: "plumbing",
        status: "pending",
        createdAt: "2026-12-10T10:00:00.000Z",
        data: {
          clientName: "Олег",
          phone: "0501234567",
          serviceName: "Сантехнічні роботи",
          category: "plumbing",
          date: "2026-12-11",
          timeSlot: "09:00 - 12:00",
          address: "м. Ужгород, вул. Собранецька, буд. 14, кв. 25",
          description: "Тече кран",
        },
      },
      {
        id: "bk_elec_2",
        userId: "usr_2",
        masterId: null,
        category: "electric",
        status: "pending",
        createdAt: "2026-12-10T11:00:00.000Z",
        data: {
          clientName: "Анна",
          phone: "0671234567",
          serviceName: "Монтаж електрики",
          category: "electric",
          date: "2026-12-12",
          timeSlot: "12:00 - 15:00",
          address: "м. Київ, вул. Садова, буд. 5",
          description: "Встановити розетку",
        },
      },
    ];

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockBookings,
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          booking: {
            ...mockBookings[0],
            status: "in_progress",
            masterId: "usr_master_1",
          },
        }),
      } as Response);

    renderAuthPage(
      createMockAuth({
        user: masterUser,
        token: "jwt_master",
        isAuthenticated: true,
      })
    );

    // Master does not see client saved addresses block
    expect(screen.queryByText("Збережені адреси")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Спеціальність / профіль робіт")).toBeInTheDocument();

    // Default tab is "За моєю спеціальністю" -> only plumbing booking shown
    await waitFor(() => {
      expect(screen.getByText("Сантехнічні роботи")).toBeInTheDocument();
    });
    expect(screen.queryByText("Монтаж електрики")).not.toBeInTheDocument();

    // Switch to "Усі заявки" -> both shown
    await user.click(screen.getByRole("tab", { name: /Усі заявки/i }));
    expect(screen.getByText("Монтаж електрики")).toBeInTheDocument();

    // Accept the first booking
    const acceptButtons = screen.getAllByRole("button", { name: /Прийняти заявку/i });
    await user.click(acceptButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Прийнято вами")).toBeInTheDocument();
    });
  });
});
