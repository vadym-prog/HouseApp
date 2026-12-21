import { describe, expect, it } from "vitest";
import { getCategoryLabel, SERVICE_CATEGORY_OPTIONS } from "./categories";

describe("SERVICE_CATEGORY_OPTIONS & getCategoryLabel", () => {
  it("contains all expected master service categories", () => {
    const keys = SERVICE_CATEGORY_OPTIONS.map((c) => c.value);
    expect(keys).toEqual(["plumbing", "electric", "lawn", "garden", "furniture", "repair"]);
  });

  it("returns Ukrainian label for known category keys", () => {
    expect(getCategoryLabel("plumbing")).toBe("Сантехніка");
    expect(getCategoryLabel("electric")).toBe("Електрика");
    expect(getCategoryLabel("lawn")).toBe("Газон та догляд за ділянкою");
  });

  it("falls back gracefully for unknown or empty categories", () => {
    expect(getCategoryLabel("custom_cat")).toBe("custom_cat");
    expect(getCategoryLabel(undefined)).toBe("Загальні роботи");
    expect(getCategoryLabel("")).toBe("Загальні роботи");
  });
});
