import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../context/authContextDef";
import type { AuthContextType } from "../types";
import { AuthModal } from "./AuthModal";

const createMockAuthContext = (overrides: Partial<AuthContextType> = {}): AuthContextType => ({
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
  isAuthModalOpen: true,
  authModalMode: "login",
  openAuthModal: vi.fn(),
  closeAuthModal: vi.fn(),
  ...overrides,
});

describe("AuthModal", () => {
  it("does not render when modal is closed", () => {
    const ctx = createMockAuthContext({ isAuthModalOpen: false });
    render(
      <AuthContext.Provider value={ctx}>
        <AuthModal />
      </AuthContext.Provider>
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("blocks login when email is not @gmail.com and shows error alert", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    const ctx = createMockAuthContext({ login: loginMock });

    render(
      <AuthContext.Provider value={ctx}>
        <AuthModal />
      </AuthContext.Provider>
    );

    await user.type(screen.getByPlaceholderText("example@gmail.com"), "test@ukr.net");
    await user.type(screen.getByPlaceholderText("••••••••"), "password123");
    await user.click(screen.getByRole("button", { name: "Увійти в кабінет" }));

    expect(screen.getByRole("alert")).toHaveTextContent("@gmail.com");
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("shows specialization selector for Master in register mode and submits valid registration", async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn().mockResolvedValue(true);
    const ctx = createMockAuthContext({
      authModalMode: "register",
      register: registerMock,
    });

    render(
      <AuthContext.Provider value={ctx}>
        <AuthModal />
      </AuthContext.Provider>
    );

    await user.click(screen.getByRole("button", { name: /Я Майстер/i }));
    expect(screen.getByLabelText("Основна спеціальність")).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Олександр Коваль"), "Іван Майстер");
    await user.type(screen.getByPlaceholderText("+380 50 123 45 67"), "+380501234567");
    await user.selectOptions(screen.getByLabelText("Основна спеціальність"), "electric");
    await user.type(screen.getByPlaceholderText("example@gmail.com"), "ivan.master@gmail.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "password123");

    await user.click(screen.getByRole("button", { name: "Зареєструватися" }));

    expect(registerMock).toHaveBeenCalledWith({
      name: "Іван Майстер",
      email: "ivan.master@gmail.com",
      phone: "+380501234567",
      password: "password123",
      role: "master",
      specialization: "electric",
    });
  });
});
