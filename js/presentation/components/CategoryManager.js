import { CategoryFormModal } from './CategoryFormModal.js';
import { HtmlSanitizer } from '../utils/HtmlSanitizer.js';

/**
 * Component: CategoryManager
 * Renders an inline, fully interactive category list with add / edit / delete
 * actions. Used inside the Settings page section and inside the "manage
 * categories" modal opened from the add-transaction screen.
 */
export class CategoryManager {
  #container;
  #categoryService;
  #type;
  #onChange;

  constructor({ container, categoryService, type = 'expense', onChange = null }) {
    this.#container = container;
    this.#categoryService = categoryService;
    this.#type = type;
    this.#onChange = onChange;
  }

  setType(type) {
    if (type === this.#type) return;
    this.#type = type;
    this.render();
  }

  render() {
    const categories = this.#categoryService.list(this.#type);
    this.#container.innerHTML = '';

    const list = document.createElement('div');
    list.className = 'category-manage-list';

    if (categories.length === 0) {
      list.innerHTML = '<p class="empty-state">هیچ دسته‌بندی‌ای در این بخش نیست.</p>';
    } else {
      categories.forEach((category) => list.appendChild(this.#renderRow(category)));
    }
    this.#container.appendChild(list);

    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.className = 'btn btn--outline btn--full category-manage-add';
    addButton.innerHTML = '<i class="fa-solid fa-plus"></i> افزودن دسته‌بندی جدید';
    addButton.addEventListener('click', () => this.#openForm(null));
    this.#container.appendChild(addButton);
  }

  #renderRow(category) {
    const row = document.createElement('div');
    row.className = 'category-manage-row';
    const color = category.color || '#64748b';
    row.innerHTML = `
      <span class="category-manage-row__icon" style="background:${color}20;color:${color}">
        <i class="fa-solid fa-${HtmlSanitizer.escape(category.icon || 'tag')}"></i>
      </span>
      <span class="category-manage-row__name">${HtmlSanitizer.escape(category.name)}</span>
      <div class="category-manage-row__actions">
        <button type="button" class="icon-btn" data-action="edit" title="ویرایش" aria-label="ویرایش"><i class="fa-solid fa-pen"></i></button>
        <button type="button" class="icon-btn icon-btn--danger" data-action="delete" title="حذف" aria-label="حذف"><i class="fa-solid fa-trash"></i></button>
      </div>
    `;
    row.querySelector('[data-action="edit"]').addEventListener('click', () => this.#openForm(category));
    row.querySelector('[data-action="delete"]').addEventListener('click', () => this.#delete(category));
    return row;
  }

  #openForm(category) {
    CategoryFormModal.open({
      initial: category,
      type: this.#type,
      onSubmit: (dto) => {
        if (category) this.#categoryService.update(category.id, dto);
        else this.#categoryService.create(dto);
        this.render();
        this.#onChange?.();
      },
    });
  }

  #delete(category) {
    const usage = this.#categoryService.usage(category.id);
    let warning = `دسته‌بندی «${category.name}» حذف شود؟`;

    if (usage.transactions > 0 || usage.budgets > 0) {
      const parts = [];
      if (usage.transactions > 0) parts.push(`${usage.transactions} تراکنش`);
      if (usage.budgets > 0) parts.push(`${usage.budgets} بودجه`);
      warning += `\n\nاین دسته در ${parts.join(' و ')} استفاده شده است؛ پس از حذف، آن‌ها به دسته «سایر» (یا اولین دستهٔ موجود همین بخش) منتقل می‌شوند.`;
    }

    if (!confirm(warning)) return;

    try {
      const result = this.#categoryService.remove(category.id);
      if (result.movedTransactions > 0) {
        alert(`${result.movedTransactions} تراکنش به دسته «${result.fallback.name}» منتقل شد.`);
      }
      this.render();
      this.#onChange?.();
    } catch (error) {
      alert(error.message);
    }
  }
}
