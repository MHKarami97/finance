import { TopBar } from '../components/TopBar.js';
import { ShamsiDatePicker } from '../components/ShamsiDatePicker.js';
import { DebtModal } from '../components/DebtModal.js';
import { CategoryManager } from '../components/CategoryManager.js';
import { CategoryFormModal } from '../components/CategoryFormModal.js';
import { AmountFormat } from '../utils/AmountFormat.js';
import { HtmlSanitizer } from '../utils/HtmlSanitizer.js';

/**
 * Page: AddTransactionPage
 * Form to record a new income or expense transaction, including category
 * selection, wallet selection, amount, note, and a Jalali date picker.
 * Categories can be added, edited and deleted right from this screen (both
 * through the "مدیریت" modal and the "+ دسته جدید" tile).
 */
export class AddTransactionPage {
  constructor({ transactionService, categoryService, walletRepo, router }) {
    this.transactionService = transactionService;
    this.categoryService = categoryService;
    this.walletRepo = walletRepo;
    this.router = router;
    this.type = 'expense';
    this.selectedDateISO = new Date().toISOString();
  }

  render() {
    const page = document.createElement('div');
    page.className = 'page';
    page.appendChild(TopBar.render('افزودن تراکنش'));

    const content = document.createElement('div');
    content.className = 'page__content';
    content.innerHTML = `
      <div class="type-toggle">
        <button type="button" class="type-toggle__btn type-toggle__btn--active" data-type="expense">هزینه</button>
        <button type="button" class="type-toggle__btn" data-type="income">درآمد</button>
      </div>
      <form id="txn-form" class="form">
        <label class="form__label">مقدار (تومان)</label>
        <input type="text" inputmode="numeric" autocomplete="off" required class="input input--amount" id="amount-input" placeholder="۰" />

        <div class="form__label-row">
          <label class="form__label">دسته‌بندی</label>
          <button type="button" class="link form__label-action" id="manage-categories">
            <i class="fa-solid fa-pen-to-square"></i> مدیریت دسته‌ها
          </button>
        </div>
        <div class="category-grid" id="category-grid"></div>

        <label class="form__label">کیف پول</label>
        <select class="input" id="wallet-select"></select>

        <label class="form__label">تاریخ</label>
        <div id="date-picker-slot"></div>

        <label class="form__label">توضیحات (اختیاری)</label>
        <textarea class="input" id="note-input" rows="2" placeholder="مثلاً خرید هفتگی..."></textarea>

        <button type="submit" class="btn btn--primary btn--full">ثبت تراکنش</button>
      </form>
    `;
    page.appendChild(content);

    const amountInput = content.querySelector('#amount-input');
    AmountFormat.bindGroupedInput(amountInput);

    let selectedCategoryId = null;

    const renderCategories = () => {
      const grid = content.querySelector('#category-grid');
      const cats = this.categoryService.list(this.type);
      grid.innerHTML = '';

      if (cats.length === 0) {
        grid.innerHTML = '<p class="empty-state">دسته‌بندی‌ای برای این نوع وجود ندارد. یکی بسازید.</p>';
        selectedCategoryId = null;
      } else if (!cats.some((cat) => cat.id === selectedCategoryId)) {
        selectedCategoryId = cats[0].id;
      }

      cats.forEach((cat) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `category-pill${cat.id === selectedCategoryId ? ' category-pill--active' : ''}`;
        el.style.setProperty('--cat-color', cat.color);
        el.innerHTML = `<i class="fa-solid fa-${HtmlSanitizer.escape(cat.icon || 'tag')}"></i><span>${HtmlSanitizer.escape(cat.name)}</span>`;
        el.addEventListener('click', () => {
          grid.querySelectorAll('.category-pill').forEach((p) => p.classList.remove('category-pill--active'));
          el.classList.add('category-pill--active');
          selectedCategoryId = cat.id;
        });
        grid.appendChild(el);
      });

      const addTile = document.createElement('button');
      addTile.type = 'button';
      addTile.className = 'category-pill category-pill--add';
      addTile.innerHTML = '<i class="fa-solid fa-plus"></i><span>دسته جدید</span>';
      addTile.addEventListener('click', () => {
        CategoryFormModal.open({
          type: this.type,
          onSubmit: (dto) => {
            const created = this.categoryService.create(dto);
            selectedCategoryId = created.id;
            renderCategories();
          },
        });
      });
      grid.appendChild(addTile);
    };

    const walletSelect = content.querySelector('#wallet-select');
    this.walletRepo.getAll().forEach((w) => {
      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = w.name;
      walletSelect.appendChild(opt);
    });

    const datePickerSlot = content.querySelector('#date-picker-slot');
    const picker = new ShamsiDatePicker((iso) => { this.selectedDateISO = iso; }, this.selectedDateISO);
    datePickerSlot.appendChild(picker.element);

    content.querySelectorAll('.type-toggle__btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        content.querySelectorAll('.type-toggle__btn').forEach((b) => b.classList.remove('type-toggle__btn--active'));
        btn.classList.add('type-toggle__btn--active');
        this.type = btn.dataset.type;
        selectedCategoryId = null;
        renderCategories();
      });
    });

    content.querySelector('#manage-categories').addEventListener('click', () => {
      const typeLabel = this.type === 'income' ? 'درآمد' : 'هزینه';
      DebtModal.open({
        title: `مدیریت دسته‌بندی‌های ${typeLabel}`,
        bodyHtml: '<div id="category-manager-body"></div>',
        showFooter: false,
        onMount: (bodyEl) => {
          const manager = new CategoryManager({
            container: bodyEl.querySelector('#category-manager-body'),
            categoryService: this.categoryService,
            type: this.type,
            onChange: () => renderCategories(),
          });
          manager.render();
        },
      });
    });

    content.querySelector('#txn-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = AmountFormat.parseDigits(amountInput.value);
      if (!amount || amount <= 0) {
        alert('مقدار وارد شده صحیح نیست');
        return;
      }
      if (!selectedCategoryId) {
        alert('لطفاً یک دسته‌بندی انتخاب کنید');
        return;
      }
      this.transactionService.createTransaction({
        type: this.type,
        amount,
        categoryId: selectedCategoryId,
        walletId: walletSelect.value,
        note: content.querySelector('#note-input').value,
        date: this.selectedDateISO,
      });
      this.router.navigate('/dashboard');
    });

    renderCategories();
    return page;
  }
}