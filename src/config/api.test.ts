import { describe, expect, it } from "vitest";
import {
  clearAuth,
  getAuthHeaders,
  getStoredBookings,
  getToken,
  getUser,
  removeToken,
  removeUser,
  saveStoredBooking,
  setToken,
  setUser,
  STORAGE_KEYS,
} from "./api";

describe("config/api localStorage & header helpers", () => {
  it("saves, reads, and removes JWT token", () => {
    expect(getToken()).toBeNull();
    setToken("jwt_abc_123");
    expect(getToken()).toBe("jwt_abc_123");
    removeToken();
    expect(getToken()).toBeNull();
  });

  it("saves, reads, and removes user object safely", () => {
    const sampleUser = { id: "u1", name: "Олександр", role: "client" };
    setUser(sampleUser);
    expect(getUser()).toEqual(sampleUser);

    clearAuth();
    expect(getUser()).toBeNull();
    expect(getToken()).toBeNull();
  });

  it("returns null when stored user JSON is corrupted", () => {
    localStorage.setItem(STORAGE_KEYS.USER, "{bad-json");
    expect(getUser()).toBeNull();
    removeUser();
  });

  it("stores and retrieves bookings in newest-first order", () => {
    expect(getStoredBookings()).toEqual([]);
    saveStoredBooking({ id: "b1" });
    saveStoredBooking({ id: "b2" });
    expect(getStoredBookings<{ id: string }>()).toEqual([{ id: "b2" }, { id: "b1" }]);
  });

  it("builds auth headers with and without Bearer token", () => {
    expect(getAuthHeaders()).toEqual({ "Content-Type": "application/json" });

    setToken("my-secret-jwt");
    expect(getAuthHeaders({ "X-Custom": "yes" })).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer my-secret-jwt",
      "X-Custom": "yes",
    });
  });
});
