import { Category } from '../domain/entities/Category.js';

/**
 * Application Service: CategoryService
 * Use cases for managing income/expense categories. Enforces the rules that
 * keep the rest of the app consistent:
 *  - names are required and unique within a type,
 *  - the last remaining category of a type can never be deleted (the add-
 *    transaction form always needs at least one option),
 *  - deleting a category that is still referenced by transactions or budgets
 *    moves those records to a remaining category of the same type instead of
 *    leaving orphan rows behind.
 */
export class CategoryService {
  #categoryRepo;
  #transactionRepo;
  #budgetRepo;

  constructor(categoryRepo, transactionRepo = null, budgetRepo = null) {
    this.#categoryRepo = categoryRepo;
    this.#transactionRepo = transactionRepo;
    this.#budgetRepo = budgetRepo;
  }

  list(type = null) {
    return type ? this.#categoryRepo.getByType(type) : this.#categoryRepo.getAll();
  }

  getById(id) {
    return this.#categoryRepo.getById(id);
  }

  create({ name, type, icon, color }) {
    const cleanName = this.#validateName(name);
    if (!['income', 'expense'].includes(type)) {
      throw new Error('نوع دسته‌بندی نامعتبر است');
    }
    this.#assertUniqueName(cleanName, type);

    const category = new Category({
      id: crypto.randomUUID(),
      name: cleanName,
      type,
      icon: icon || 'tag',
      color: color || '#10b981',
    });
    return this.#categoryRepo.add(category);
  }

  update(id, { name, icon, color }) {
    const current = this.#categoryRepo.getById(id);
    if (!current) throw new Error('دسته‌بندی پیدا نشد');

    const cleanName = this.#validateName(name);
    this.#assertUniqueName(cleanName, current.type, id);

    const updated = new Category({
      id: current.id,
      name: cleanName,
      type: current.type,
      icon: icon || current.icon,
      color: color || current.color,
      isDefault: current.isDefault,
    });
    return this.#categoryRepo.update(updated);
  }

  /**
   * Deletes a category. When it is referenced by transactions/budgets they are
   * reassigned to a sibling category of the same type. Returns a summary so the
   * UI can tell the user what happened.
   */
  remove(id) {
    const target = this.#categoryRepo.getById(id);
    if (!target) return { removed: false, movedTransactions: 0, movedBudgets: 0, fallback: null };

    const siblings = this.#categoryRepo.getByType(target.type).filter((c) => c.id !== id);
    if (siblings.length === 0) {
      throw new Error('حداقل باید یک دسته‌بندی از این نوع باقی بماند');
    }

    const fallback = siblings.find((c) => c.name.trim() === 'سایر') || siblings[0];
    let movedTransactions = 0;
    let movedBudgets = 0;

    if (this.#transactionRepo) {
      this.#transactionRepo.getAll()
        .filter((t) => t.categoryId === id)
        .forEach((t) => {
          t.categoryId = fallback.id;
          this.#transactionRepo.update(t);
          movedTransactions += 1;
        });
    }

    if (this.#budgetRepo) {
      this.#budgetRepo.getAll()
        .filter((b) => b.categoryId === id)
        .forEach((b) => {
          b.categoryId = fallback.id;
          this.#budgetRepo.update(b);
          movedBudgets += 1;
        });
    }

    this.#categoryRepo.remove(id);
    return { removed: true, movedTransactions, movedBudgets, fallback };
  }

  /** How many transactions/budgets reference this category (for delete warnings). */
  usage(id) {
    const transactions = this.#transactionRepo
      ? this.#transactionRepo.getAll().filter((t) => t.categoryId === id).length
      : 0;
    const budgets = this.#budgetRepo
      ? this.#budgetRepo.getAll().filter((b) => b.categoryId === id).length
      : 0;
    return { transactions, budgets };
  }

  #validateName(name) {
    const clean = String(name ?? '').trim();
    if (!clean) throw new Error('نام دسته‌بندی را وارد کنید');
    return clean;
  }

  #assertUniqueName(name, type, excludeId = null) {
    const duplicate = this.#categoryRepo
      .getByType(type)
      .some((c) => c.id !== excludeId && c.name.trim().toLowerCase() === name.toLowerCase());
    if (duplicate) throw new Error('دسته‌بندی دیگری با همین نام در این بخش وجود دارد');
  }
}
