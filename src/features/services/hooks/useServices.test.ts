import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MOCK_SERVICES } from "../data/mockServices";
import { useServices } from "./useServices";

describe("useServices", () => {
  it("fetches services from API and updates state", async () => {
    const apiServices = [MOCK_SERVICES[0], MOCK_SERVICES[2]];
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => apiServices,
    } as Response);

    const { result } = renderHook(() => useServices());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.services).toEqual(apiServices);
    expect(result.current.filteredServices).toHaveLength(2);
    expect(result.current.error).toBeNull();
  });

  it("falls back to MOCK_SERVICES when backend is unavailable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useServices());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.services).toEqual(MOCK_SERVICES);
    expect(result.current.error).toBeNull();
  });

  it("filters services by category (including lawn + garden grouping) and search query", async () => {
    const { result } = renderHook(() => useServices({ autoFetch: false }));

    act(() => {
      result.current.setSelectedCategory("lawn");
    });
    expect(
      result.current.filteredServices.every((s) => s.category === "lawn" || s.category === "garden")
    ).toBe(true);

    act(() => {
      result.current.setSelectedCategory("plumbing");
    });
    expect(result.current.filteredServices.every((s) => s.category === "plumbing")).toBe(true);

    act(() => {
      result.current.setSelectedCategory("all");
      result.current.setSearchQuery("замків");
    });
    expect(result.current.filteredServices).toHaveLength(1);
    expect(result.current.filteredServices[0].id).toBe("lock-replacement");
  });
});
