const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const GROUP_FORMATTER = new Intl.NumberFormat('en-US');
const DECIMAL_FORMATTER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/**
 * Pure domain-level number formatting helper (no DOM access).
 * Single source of truth for every numeric value the user sees or types:
 *  - group():    "10,000,000"       (Latin digits, used by live inputs)
 *  - number():   "۱۰,۰۰۰,۰۰۰"       (Persian digits + thousand separators)
 *  - decimal():  "۱٫۵"              (share counts, percents)
 *  - toman():    "۱۰,۰۰۰,۰۰۰ تومان"
 * The presentation layer (AmountFormat) extends this class with DOM helpers.
 */
export class NumberFormat {
  /** Strips everything but digits (Persian digits included) and returns a Number or null. */
  static parseDigits(value) {
    const normalized = String(value ?? '')
      .replace(/[۰-۹]/g, (d) => PERSIAN_DIGITS.indexOf(d))
      .replace(/[^\d]/g, '');
    return normalized ? Number(normalized) : null;
  }

  static toPersianDigits(value) {
    return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }

  /** Groups raw digits with "," — used for editable inputs ("10,000,000"). */
  static group(value) {
    const number = NumberFormat.parseDigits(value);
    return number === null ? '' : GROUP_FORMATTER.format(number);
  }

  /** Groups a numeric amount for display with Persian digits and "," separators. */
  static number(value) {
    return NumberFormat.toPersianDigits(GROUP_FORMATTER.format(Math.round(value || 0)));
  }

  /** Keeps up to one decimal digit (share counts / percentages: ۰٫۵ / ۱ / ۱٫۵). */
  static decimal(value) {
    return NumberFormat.toPersianDigits(DECIMAL_FORMATTER.format(value || 0)).replace('.', '٫');
  }

  static toman(value) {
    return `${NumberFormat.number(value)} تومان`;
  }
}
