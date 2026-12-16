import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "./Logo";
import { UserAvatar } from "./UserAvatar";

describe("UserAvatar", () => {
  it("renders fallback silhouette SVG when src is missing and shows online indicator", () => {
    const { container } = render(<UserAvatar alt="Анонім" size="lg" showOnline />);

    expect(screen.getByLabelText("Анонім")).toBeInTheDocument();
    expect(container.querySelector('[title="В мережі"]')).toBeInTheDocument();
  });

  it("switches to fallback SVG if image fails to load", () => {
    render(<UserAvatar src="https://broken.example/avatar.png" alt="Тест" />);
    const img = screen.getByAltText("Тест");
    fireEvent.error(img);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Тест")).toBeInTheDocument();
  });
});

describe("Logo", () => {
  it("renders vector SVG logo and optional brand title", () => {
    const { container } = render(<Logo size="md" showText />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("МайстерДім")).toBeInTheDocument();
  });
});
