import { act, renderHook } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { getToken, getUser } from "../../../config/api";
import { useAuth } from "../hooks/useAuth";
import { AuthProvider } from "./AuthContext";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe("AuthProvider & useAuth", () => {
  it("throws if useAuth is used outside AuthProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth must be used within an AuthProvider"
    );
    spy.mockRestore();
  });

  it("rejects non-@gmail.com login and short passwords", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    let ok = true;
    await act(async () => {
      ok = await result.current.login({
        emailOrPhone: "bad@ukr.net",
        password: "password123",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toContain("@gmail.com");

    await act(async () => {
      ok = await result.current.login({
        emailOrPhone: "valid@gmail.com",
        password: "12",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toContain("4 символи");
  });

  it("logs in via API, updates profile, opens/closes modal, and logs out", async () => {
    const apiUser = {
      id: "usr_1",
      name: "Олександр",
      email: "alex@gmail.com",
      role: "client" as const,
      city: "Ужгород",
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ token: "jwt_tok_1", user: apiUser }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: { ...apiUser, city: "Київ" },
        }),
      } as Response);

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.openAuthModal("register");
    });
    expect(result.current.isAuthModalOpen).toBe(true);
    expect(result.current.authModalMode).toBe("register");

    await act(async () => {
      await result.current.login({
        emailOrPhone: "alex@gmail.com",
        password: "password123",
      });
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isAuthModalOpen).toBe(false);
    expect(getToken()).toBe("jwt_tok_1");
    expect(getUser()).toEqual(apiUser);

    await act(async () => {
      await result.current.updateProfile({ city: "Київ" });
    });
    expect(result.current.user?.city).toBe("Київ");

    act(() => {
      result.current.logout();
    });
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(getToken()).toBeNull();
  });

  it("registers master in offline fallback mode and persists to localStorage", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Failed to fetch"));
    const { result } = renderHook(() => useAuth(), { wrapper });

    let ok = false;
    await act(async () => {
      ok = await result.current.register({
        name: "Василь Майстер",
        email: "vasyl.master@gmail.com",
        phone: "+380 67 000 11 22",
        password: "password123",
        role: "master",
        specialization: "plumbing",
      });
    });

    expect(ok).toBe(true);
    expect(result.current.user?.role).toBe("master");
    expect(result.current.user?.specialization).toBe("plumbing");
  });

  it("validates registration fields and rejects invalid email on profile update", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    const invalidCases = [
      {
        name: "А",
        email: "ok@gmail.com",
        phone: "+380501234567",
        password: "password123",
        role: "client" as const,
        expected: "2 символи",
      },
      {
        name: "Олександр",
        email: "bad@ukr.net",
        phone: "+380501234567",
        password: "password123",
        role: "client" as const,
        expected: "@gmail.com",
      },
      {
        name: "Олександр",
        email: "ok@gmail.com",
        phone: "123",
        password: "password123",
        role: "client" as const,
        expected: "номер телефону",
      },
      {
        name: "Олександр",
        email: "ok@gmail.com",
        phone: "+380501234567",
        password: "123",
        role: "client" as const,
        expected: "6 символів",
      },
      {
        name: "Майстер",
        email: "ok@gmail.com",
        phone: "+380501234567",
        password: "password123",
        role: "master" as const,
        expected: "спеціальність",
      },
    ];

    for (const testCase of invalidCases) {
      let ok = true;
      await act(async () => {
        ok = await result.current.register(testCase);
      });
      expect(ok).toBe(false);
      expect(result.current.error).toContain(testCase.expected);
    }

    let updated = true;
    await act(async () => {
      updated = await result.current.updateProfile({ email: "bad@yahoo.com" });
    });
    expect(updated).toBe(false);
    expect(result.current.error).toContain("@gmail.com");
  });
});
