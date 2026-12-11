import { NumberFormat } from '../../domain/valueobjects/NumberFormat.js';

const DIGIT_PATTERN = /[0-9۰-۹]/;

/**
 * Presentation helper for Toman amounts. Extends the pure domain NumberFormat
 * with DOM-specific helpers (live input grouping while typing).
 *  - display: Persian digits with a "," every three digits (e.g. ۱۰,۰۰۰,۰۰۰ تومان)
 *  - input:   live "10,000,000" grouping while typing, caret position preserved
 *  - decimal: one fraction digit for share counts such as ۱٫۵
 */
export class AmountFormat extends NumberFormat {
  /** Formats an existing value and groups every keystroke, preserving the caret. */
  static bindGroupedInput(input) {
    if (!input) return;
    input.value = AmountFormat.group(input.value);

    input.addEventListener('input', () => {
      const caret = input.selectionStart ?? input.value.length;
      let digitsBeforeCaret = 0;
      for (const char of input.value.slice(0, caret)) {
        if (DIGIT_PATTERN.test(char)) digitsBeforeCaret += 1;
      }

      input.value = AmountFormat.group(input.value);

      let position = 0;
      let seen = 0;
      while (position < input.value.length && seen < digitsBeforeCaret) {
        if (DIGIT_PATTERN.test(input.value[position])) seen += 1;
        position += 1;
      }
      input.setSelectionRange(position, position);
    });
  }
}
