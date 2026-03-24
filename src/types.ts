export interface Prompt {
  id: string;
  title: string;
  content: string;
  category?: string;
  tags?: string[];
  variables?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PromptCategory {
  id: string;
  name: string;
  color?: string;
}

export interface Storage {
  prompts: Prompt[];
  categories: PromptCategory[];
  settings: Settings;
}

export interface Settings {
  theme: 'light' | 'dark' | 'auto';
  shortcutKey: string;
  showInContextMenu: boolean;
}