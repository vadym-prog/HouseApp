export const GMAIL_ERROR_MESSAGE =
  'Введіть коректну адресу електронної пошти у форматі example@gmail.com';

const GMAIL_REGEX = /^[a-z0-9._%+-]+@gmail\.com$/i;

export function isValidGmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return false;
  return GMAIL_REGEX.test(trimmed);
}

function capitalizeWords(text) {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => {
      if (!word) return '';
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function stripPrefix(value, prefixes) {
  return value.trim().replace(prefixes, '').trim();
}

export function formatAddress(addr = {}) {
  const parts = [];

  const rawCity = stripPrefix(addr.city || '', /^(м\.|місто|с\.|смт\.?)\s*/i);
  if (rawCity) {
    parts.push(`м. ${capitalizeWords(rawCity)}`);
  }

  const rawStreet = stripPrefix(
    addr.street || '',
    /^(вул\.|вулиця|пр\.|проспект|просп\.|пров\.|провулок|бульв\.|бульвар)\s*/i
  );
  if (rawStreet) {
    parts.push(`вул. ${capitalizeWords(rawStreet)}`);
  }

  const rawHouse = stripPrefix(addr.house || '', /^(буд\.|будинок|д\.|№)\s*/i).replace(/\s+/g, '');
  if (rawHouse) {
    parts.push(`буд. ${rawHouse}`);
  }

  const rawApt = stripPrefix(addr.apartment || '', /^(кв\.|квартира|оф\.|офіс|під'їзд)\s*/i).replace(
    /\s+/g,
    ' '
  );
  if (rawApt && rawApt.toLowerCase() !== 'undefined' && rawApt.toLowerCase() !== 'null') {
    parts.push(`кв. ${rawApt}`);
  }

  return parts.join(', ');
}
