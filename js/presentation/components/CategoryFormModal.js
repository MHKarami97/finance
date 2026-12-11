import { DebtModal } from './DebtModal.js';
import { HtmlSanitizer } from '../utils/HtmlSanitizer.js';

/** Curated Font Awesome icon set offered when creating/editing a category. */
export const CATEGORY_ICONS = [
  { value: 'tag', label: 'عمومی' },
  { value: 'utensils', label: 'خوراک' },
  { value: 'mug-hot', label: 'کافه' },
  { value: 'cart-shopping', label: 'خرید' },
  { value: 'bag-shopping', label: 'پوشاک' },
  { value: 'shirt', label: 'لباس' },
  { value: 'car', label: 'خودرو' },
  { value: 'bus', label: 'حمل‌ونقل' },
  { value: 'taxi', label: 'تاکسی' },
  { value: 'plane', label: 'سفر' },
  { value: 'house', label: 'خانه' },
  { value: 'receipt', label: 'قبض' },
  { value: 'bolt', label: 'برق' },
  { value: 'droplet', label: 'آب' },
  { value: 'gas-pump', label: 'سوخت' },
  { value: 'wifi', label: 'اینترنت' },
  { value: 'phone', label: 'تلفن' },
  { value: 'credit-card', label: 'کارت بانکی' },
  { value: 'heart-pulse', label: 'سلامت' },
  { value: 'pills', label: 'دارو' },
  { value: 'gamepad', label: 'سرگرمی' },
  { value: 'film', label: 'فیلم' },
  { value: 'music', label: 'موسیقی' },
  { value: 'book', label: 'کتاب' },
  { value: 'graduation-cap', label: 'آموزش' },
  { value: 'dumbbell', label: 'ورزش' },
  { value: 'baby', label: 'کودک' },
  { value: 'paw', label: 'حیوان خانگی' },
  { value: 'gift', label: 'هدیه' },
  { value: 'money-bill-wave', label: 'حقوق' },
  { value: 'hand-holding-dollar', label: 'درآمد' },
  { value: 'laptop-code', label: 'فریلنسری' },
  { value: 'arrow-trend-up', label: 'سرمایه‌گذاری' },
  { value: 'piggy-bank', label: 'پس‌انداز' },
  { value: 'briefcase', label: 'کار' },
  { value: 'wrench', label: 'تعمیرات' },
  { value: 'ellipsis', label: 'سایر' },
];

export const CATEGORY_COLORS = [
  '#f43f5e', '#ec4899', '#a855f7', '#8b5cf6', '#6366f1', '#3b82f6',
  '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981', '#84cc16', '#f59e0b',
  '#f97316', '#64748b',
];

/**
 * Component: CategoryFormModal
 * Add/edit dialog for a category: name, type (only when creating), an icon
 * picker and a color palette (plus a custom color). Reuses the generic
 * DebtModal overlay so it matches the rest of the app's forms.
 */
export class CategoryFormModal {
  static open({ initial = null, type = 'expense', onSubmit }) {
    const selected = {
      icon: initial?.icon || 'tag',
      color: initial?.color || '#10b981',
    };
    const typeLabel = type === 'income' ? 'درآمد' : 'هزینه';

    const bodyHtml = `
      <form class="form category-form" id="category-form">
        <label class="form__label">نام دسته‌بندی</label>
        <input type="text" class="input" id="category-name" maxlength="30"
          value="${HtmlSanitizer.escape(initial?.name ?? '')}" placeholder="مثلاً خرید هفتگی" />

        ${initial ? `<p class="category-form__type">نوع: ${typeLabel}</p>` : `
          <p class="category-form__type">دسته‌بندی جدید برای «${typeLabel}»</p>
        `}

        <label class="form__label">آیکون</label>
        <div class="category-picker" id="category-icon-picker">
          ${CATEGORY_ICONS.map((icon) => `
            <button type="button" class="category-icon-option${icon.value === selected.icon ? ' category-icon-option--active' : ''}"
              data-icon="${icon.value}" title="${icon.label}" aria-label="${icon.label}">
              <i class="fa-solid fa-${icon.value}"></i>
            </button>`).join('')}
        </div>

        <label class="form__label">رنگ</label>
        <div class="category-color-picker" id="category-color-picker">
          ${CATEGORY_COLORS.map((color) => `
            <button type="button" class="category-color-option${color === selected.color ? ' category-color-option--active' : ''}"
              data-color="${color}" style="--swatch:${color}" aria-label="${color}"></button>`).join('')}
          <input type="color" class="category-color-custom" id="category-color-custom"
            value="${selected.color}" title="رنگ دلخواه" aria-label="رنگ دلخواه" />
        </div>

        <div class="category-form__preview-row">
          <span class="category-form__preview-label">پیش‌نمایش</span>
          <span class="category-pill category-form__preview" id="category-preview" style="--cat-color:${selected.color}">
            <i class="fa-solid fa-${selected.icon}"></i>
            <span>${HtmlSanitizer.escape(initial?.name || 'نام دسته')}</span>
          </span>
        </div>
      </form>
    `;

    return DebtModal.open({
      title: initial ? 'ویرایش دسته‌بندی' : 'افزودن دسته‌بندی',
      bodyHtml,
      submitLabel: initial ? 'ذخیره تغییرات' : 'افزودن',
      onMount: (bodyEl) => {
        const nameEl = bodyEl.querySelector('#category-name');
        const previewEl = bodyEl.querySelector('#category-preview');

        // The dialog is driven by the modal footer button; keep Enter from
        // submitting the inner form and reloading the page.
        bodyEl.querySelector('#category-form').addEventListener('submit', (e) => e.preventDefault());

        const updatePreview = () => {
          previewEl.style.setProperty('--cat-color', selected.color);
          previewEl.querySelector('i').className = `fa-solid fa-${selected.icon}`;
          previewEl.querySelector('span').textContent = nameEl.value.trim() || 'نام دسته';
        };

        const iconPicker = bodyEl.querySelector('#category-icon-picker');
        iconPicker.addEventListener('click', (e) => {
          const option = e.target.closest('[data-icon]');
          if (!option) return;
          selected.icon = option.dataset.icon;
          iconPicker.querySelectorAll('.category-icon-option')
            .forEach((btn) => btn.classList.toggle('category-icon-option--active', btn === option));
          updatePreview();
        });

        const colorPicker = bodyEl.querySelector('#category-color-picker');
        colorPicker.addEventListener('click', (e) => {
          const option = e.target.closest('[data-color]');
          if (!option) return;
          selected.color = option.dataset.color;
          colorPicker.querySelectorAll('.category-color-option')
            .forEach((btn) => btn.classList.toggle('category-color-option--active', btn === option));
          bodyEl.querySelector('#category-color-custom').value = selected.color;
          updatePreview();
        });

        bodyEl.querySelector('#category-color-custom').addEventListener('input', (e) => {
          selected.color = e.target.value;
          colorPicker.querySelectorAll('.category-color-option')
            .forEach((btn) => btn.classList.remove('category-color-option--active'));
          updatePreview();
        });

        nameEl.addEventListener('input', updatePreview);
        setTimeout(() => nameEl.focus(), 60);
      },
      onSubmit: (bodyEl) => {
        const name = bodyEl.querySelector('#category-name').value.trim();
        if (!name) {
          alert('نام دسته‌بندی را وارد کنید');
          return false;
        }
        try {
          onSubmit({
            name,
            type,
            icon: selected.icon,
            color: selected.color,
          });
          return true;
        } catch (error) {
          alert(error.message);
          return false;
        }
      },
    });
  }
}