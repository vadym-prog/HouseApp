import { describe, expect, it } from "vitest";
import { formatAddress, GMAIL_ERROR_MESSAGE, isValidGmail } from "./validation";

describe("isValidGmail", () => {
  it("accepts valid @gmail.com addresses including uppercase and surrounding spaces", () => {
    expect(isValidGmail("user@gmail.com")).toBe(true);
    expect(isValidGmail("  Alex.Koval+test_1@GMAIL.COM  ")).toBe(true);
    expect(isValidGmail("master.plumbing@gmail.com")).toBe(true);
  });

  it("rejects non-gmail domains, malformed emails, and empty values", () => {
    expect(isValidGmail("")).toBe(false);
    expect(isValidGmail("   ")).toBe(false);
    expect(isValidGmail("user@ukr.net")).toBe(false);
    expect(isValidGmail("user@yahoo.com")).toBe(false);
    expect(isValidGmail("user@gmail.com.ua")).toBe(false);
    expect(isValidGmail("@gmail.com")).toBe(false);
    expect(isValidGmail("usergmail.com")).toBe(false);
    expect(isValidGmail("user name@gmail.com")).toBe(false);
  });

  it("exports a clear Ukrainian error message", () => {
    expect(GMAIL_ERROR_MESSAGE).toContain("@gmail.com");
  });
});

describe("formatAddress", () => {
  it("formats full structured address with city, street, house, and apartment", () => {
    expect(
      formatAddress({
        city: "ужгород",
        street: "собранецька",
        house: "14",
        apartment: "25",
      })
    ).toBe("м. Ужгород, вул. Собранецька, буд. 14, кв. 25");
  });

  it("formats private house address without apartment", () => {
    expect(
      formatAddress({
        city: "київ",
        street: "садова",
        house: "14",
        apartment: "",
      })
    ).toBe("м. Київ, вул. Садова, буд. 14");
  });

  it("strips redundant prefixes and normalizes extra spaces", () => {
    expect(
      formatAddress({
        city: "  м.   ужгород ",
        street: " вул.   велика   гірська ",
        house: " буд. 7А ",
        apartment: " кв.  3 ",
      })
    ).toBe("м. Ужгород, вул. Велика Гірська, буд. 7А, кв. 3");
  });

  it("ignores literal undefined/null apartment strings and handles partial inputs", () => {
    expect(
      formatAddress({
        city: "львів",
        street: "городоцька",
        house: "10",
        apartment: "undefined",
      })
    ).toBe("м. Львів, вул. Городоцька, буд. 10");

    expect(formatAddress({ city: "київ" })).toBe("м. Київ");
    expect(formatAddress({})).toBe("");
  });
});
