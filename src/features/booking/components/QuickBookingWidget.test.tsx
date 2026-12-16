import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { QuickBookingWidget } from "./QuickBookingWidget";

describe("QuickBookingWidget", () => {
  it("validates short phone number and prevents submission", async () => {
    const user = userEvent.setup();
    const onSuccessMock = vi.fn();

    render(
      <MemoryRouter>
        <QuickBookingWidget onSuccess={onSuccessMock} />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText("Номер телефону"), "1234");
    await user.click(screen.getByRole("button", { name: /Викликати майстра/i }));

    expect(screen.getByText("Введіть коректний номер телефону")).toBeInTheDocument();
    expect(onSuccessMock).not.toHaveBeenCalled();
  });

  it("selects category chip, submits valid phone, and triggers onSuccess", async () => {
    const user = userEvent.setup();
    const onSuccessMock = vi.fn();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: "bk_quick_1",
        status: "pending",
        createdAt: "2026-12-16T10:00:00.000Z",
        data: { phone: "501234567", category: "electric" },
      }),
    } as Response);

    render(
      <MemoryRouter>
        <QuickBookingWidget onSuccess={onSuccessMock} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: "Електрика" }));
    await user.type(screen.getByLabelText("Номер телефону"), "501234567");
    await user.click(screen.getByRole("button", { name: /Викликати майстра/i }));

    await waitFor(() => {
      expect(onSuccessMock).toHaveBeenCalledWith("501234567", "electric");
    });
    expect(screen.getByTestId("booking-success-message")).toBeInTheDocument();
  });
});
