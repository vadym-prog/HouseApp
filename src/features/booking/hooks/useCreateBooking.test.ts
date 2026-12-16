import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getStoredBookings, setUser } from "../../../config/api";
import { useCreateBooking, validateBookingData } from "./useCreateBooking";

describe("validateBookingData", () => {
  it("rejects invalid phone numbers and too-short client names", () => {
    expect(validateBookingData({ phone: "12345" }).isValid).toBe(false);
    expect(validateBookingData({ phone: "0501234567", clientName: "А" }).isValid).toBe(false);
  });

  it("accepts valid booking payload", () => {
    expect(validateBookingData({ phone: "+380 50 123 45 67", clientName: "Іван" })).toEqual({
      isValid: true,
    });
  });
});

describe("useCreateBooking", () => {
  it("sets validation error without calling fetch when phone is invalid", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { result } = renderHook(() => useCreateBooking());

    let response: unknown;
    await act(async () => {
      response = await result.current.createBooking({ phone: "123" });
    });

    expect(response).toBeNull();
    expect(result.current.isSuccess).toBe(false);
    expect(result.current.error).toContain("номер телефону");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("creates booking via API and resets state cleanly", async () => {
    const mockResponse = {
      id: "bk_api_1",
      status: "pending" as const,
      createdAt: "2026-12-16T10:00:00.000Z",
      data: {
        phone: "0501234567",
        address: "м. Ужгород, вул. Собранецька, буд. 14",
      },
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    const { result } = renderHook(() => useCreateBooking());

    await act(async () => {
      await result.current.createBooking({
        phone: "0501234567",
        structuredAddress: { city: "ужгород", street: "собранецька", house: "14" },
      });
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.lastBooking?.id).toBe("bk_api_1");
    expect(getStoredBookings()).toHaveLength(1);

    act(() => {
      result.current.resetState();
    });
    expect(result.current.isSuccess).toBe(false);
    expect(result.current.lastBooking).toBeNull();
  });

  it("falls back to localStorage with active userId when backend is offline", async () => {
    setUser({ id: "usr_99", name: "Марія" });
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Offline"));

    const { result } = renderHook(() => useCreateBooking());

    await act(async () => {
      await result.current.createBooking({
        phone: "0671112233",
        category: "plumbing",
        structuredAddress: { city: "київ", street: "садова", house: "5" },
      });
    });

    expect(result.current.isSuccess).toBe(true);
    expect(result.current.lastBooking?.userId).toBe("usr_99");
    expect(result.current.lastBooking?.data.address).toBe("м. Київ, вул. Садова, буд. 5");
  });
});
