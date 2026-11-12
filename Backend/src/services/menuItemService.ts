import { MenuItemRepository, type CreateMenuItemInput } from '../repositories/menuItemRepository.ts';

export class MenuItemService {
  private repo = new MenuItemRepository();

  getAll() {
    return this.repo.findAll();
  }

  async getById(id: number) {
    const row = await this.repo.findById(id);
    if (!row) throw new Error('MENU_NOT_FOUND');
    return row;
  }

  create(input: CreateMenuItemInput) {
    return this.repo.create(input);
  }

  async update(id: number, input: Partial<CreateMenuItemInput>) {
    const row = await this.repo.update(id, input);
    if (!row) throw new Error('MENU_NOT_FOUND');
    return row;
  }

  async remove(id: number) {
    const row = await this.repo.remove(id);
    if (!row) throw new Error('MENU_NOT_FOUND');
    return row;
  }
}