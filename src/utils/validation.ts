export interface StructuredAddress {
  city: string;
  street: string;
  house: string;
  apartment?: string;
}

export const GMAIL_ERROR_MESSAGE =
  "Введіть коректну адресу електронної пошти у форматі example@gmail.com";

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/i;

/**
 * Validates that an email address is non-empty and ends strictly with @gmail.com
 */
export const isValidGmail = (email: string): boolean => {
  const trimmed = (email || "").trim();
  if (!trimmed) return false;
  return GMAIL_REGEX.test(trimmed);
};

/**
 * Capitalizes the first letter of each word (supports Cyrillic and Latin)
 */
const capitalizeWords = (text: string): string => {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => {
      if (!word) return "";
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
};

/**
 * Removes common redundant prefixes so formatting doesn't duplicate them
 */
const stripPrefix = (value: string, prefixes: RegExp): string => {
  return value.trim().replace(prefixes, "").trim();
};

/**
 * Formats a structured address into a clean standardized string:
 * e.g. "м. Ужгород, вул. Собранецька, буд. 14, кв. 25"
 * or without apartment: "м. Ужгород, вул. Собранецька, буд. 14"
 */
export const formatAddress = (addr: Partial<StructuredAddress>): string => {
  const parts: string[] = [];

  const rawCity = stripPrefix(addr.city || "", /^(м\.|місто|с\.|смт\.?)\s*/i);
  if (rawCity) {
    parts.push(`м. ${capitalizeWords(rawCity)}`);
  }

  const rawStreet = stripPrefix(
    addr.street || "",
    /^(вул\.|вулиця|пр\.|проспект|просп\.|пров\.|провулок|бульв\.|бульвар)\s*/i
  );
  if (rawStreet) {
    parts.push(`вул. ${capitalizeWords(rawStreet)}`);
  }

  const rawHouse = stripPrefix(addr.house || "", /^(буд\.|будинок|д\.|№)\s*/i).replace(/\s+/g, "");
  if (rawHouse) {
    parts.push(`буд. ${rawHouse}`);
  }

  const rawApt = stripPrefix(
    addr.apartment || "",
    /^(кв\.|квартира|оф\.|офіс|під'їзд)\s*/i
  ).replace(/\s+/g, " ");
  if (rawApt && rawApt.toLowerCase() !== "undefined" && rawApt.toLowerCase() !== "null") {
    parts.push(`кв. ${rawApt}`);
  }

  return parts.join(", ");
};
