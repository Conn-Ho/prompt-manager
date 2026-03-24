import { Storage, Prompt, PromptCategory, Settings } from '../types/index.js';

const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  shortcutKey: '/p',
  showInContextMenu: true,
};

const DEFAULT_STORAGE: Storage = {
  prompts: [],
  categories: [],
  settings: DEFAULT_SETTINGS,
};

export class StorageManager {
  static async get<T extends keyof Storage>(key: T): Promise<Storage[T]> {
    const result = await chrome.storage.sync.get(key);
    return result[key] ?? DEFAULT_STORAGE[key];
  }

  static async set<T extends keyof Storage>(key: T, value: Storage[T]): Promise<void> {
    await chrome.storage.sync.set({ [key]: value });
  }

  static async getPrompts(): Promise<Prompt[]> {
    return this.get('prompts');
  }

  static async savePrompt(prompt: Prompt): Promise<void> {
    const prompts = await this.getPrompts();
    const existingIndex = prompts.findIndex(p => p.id === prompt.id);
    
    if (existingIndex >= 0) {
      prompts[existingIndex] = { ...prompt, updatedAt: new Date() };
    } else {
      prompts.push({ ...prompt, createdAt: new Date(), updatedAt: new Date() });
    }
    
    await this.set('prompts', prompts);
  }

  static async deletePrompt(id: string): Promise<void> {
    const prompts = await this.getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    await this.set('prompts', filtered);
  }

  static async getCategories(): Promise<PromptCategory[]> {
    return this.get('categories');
  }

  static async saveCategory(category: PromptCategory): Promise<void> {
    const categories = await this.getCategories();
    const existingIndex = categories.findIndex(c => c.id === category.id);
    
    if (existingIndex >= 0) {
      categories[existingIndex] = category;
    } else {
      categories.push(category);
    }
    
    await this.set('categories', categories);
  }

  static async getSettings(): Promise<Settings> {
    return this.get('settings');
  }

  static async updateSettings(settings: Partial<Settings>): Promise<void> {
    const current = await this.getSettings();
    await this.set('settings', { ...current, ...settings });
  }
}