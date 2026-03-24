import { StorageManager } from '../storage';
import { Prompt } from '../types';

class PopupManager {
  private prompts: Prompt[] = [];
  private currentEditingPrompt: Prompt | null = null;

  constructor() {
    this.init();
  }

  private async init() {
    await this.loadPrompts();
    this.setupEventListeners();
    this.renderPrompts();
  }

  private async loadPrompts() {
    this.prompts = await StorageManager.getPrompts();
  }

  private setupEventListeners() {
    const addPromptBtn = document.getElementById('addPromptBtn');
    const searchInput = document.getElementById('searchInput') as HTMLInputElement;
    const promptModal = document.getElementById('promptModal');
    const promptForm = document.getElementById('promptForm') as HTMLFormElement;
    const cancelBtn = document.getElementById('cancelBtn');

    addPromptBtn?.addEventListener('click', () => {
      this.openModal();
    });

    searchInput?.addEventListener('input', (e) => {
      const query = (e.target as HTMLInputElement).value;
      this.searchPrompts(query);
    });

    promptForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.savePrompt();
    });

    cancelBtn?.addEventListener('click', () => {
      this.closeModal();
    });

    promptModal?.addEventListener('click', (e) => {
      if (e.target === promptModal) {
        this.closeModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeModal();
      }
    });
  }

  private renderPrompts(filteredPrompts = this.prompts) {
    const promptsList = document.getElementById('promptsList');
    const emptyState = document.getElementById('emptyState');

    if (!promptsList) return;

    promptsList.innerHTML = '';

    if (filteredPrompts.length === 0) {
      if (emptyState) {
        promptsList.appendChild(emptyState);
      }
      return;
    }

    filteredPrompts.forEach(prompt => {
      const promptItem = document.createElement('div');
      promptItem.className = 'prompt-item';

      const variables = prompt.content.match(/\{\{([^}]+)\}\}/g) || [];
      const variablesDisplay = variables.length > 0 
        ? `<div class="prompt-meta">${variables.map(v => `<span class="tag">${v}</span>`).join('')}</div>`
        : '';

      promptItem.innerHTML = `
        <div class="prompt-title">${prompt.title}</div>
        <div class="prompt-content">${prompt.content.substring(0, 120)}${prompt.content.length > 120 ? '...' : ''}</div>
        ${variablesDisplay}
      `;

      promptItem.addEventListener('click', () => {
        this.editPrompt(prompt);
      });

      promptsList.appendChild(promptItem);
    });
  }

  private searchPrompts(query: string) {
    const filtered = this.prompts.filter(prompt => 
      prompt.title.toLowerCase().includes(query.toLowerCase()) ||
      prompt.content.toLowerCase().includes(query.toLowerCase()) ||
      (prompt.tags && prompt.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase())))
    );
    this.renderPrompts(filtered);
  }

  private openModal(prompt?: Prompt) {
    const modal = document.getElementById('promptModal');
    const modalTitle = document.getElementById('modalTitle');
    const promptTitle = document.getElementById('promptTitle') as HTMLInputElement;
    const promptContent = document.getElementById('promptContent') as HTMLTextAreaElement;
    const promptCategory = document.getElementById('promptCategory') as HTMLInputElement;
    const promptTags = document.getElementById('promptTags') as HTMLInputElement;

    if (!modal) return;

    this.currentEditingPrompt = prompt || null;

    if (modalTitle) {
      modalTitle.textContent = prompt ? 'Edit Prompt' : 'Add Prompt';
    }

    if (prompt) {
      promptTitle.value = prompt.title;
      promptContent.value = prompt.content;
      promptCategory.value = prompt.category || '';
      promptTags.value = prompt.tags?.join(', ') || '';
    } else {
      promptTitle.value = '';
      promptContent.value = '';
      promptCategory.value = '';
      promptTags.value = '';
    }

    modal.classList.remove('hidden');
    promptTitle.focus();
  }

  private closeModal() {
    const modal = document.getElementById('promptModal');
    if (modal) {
      modal.classList.add('hidden');
    }
    this.currentEditingPrompt = null;
  }

  private async savePrompt() {
    const promptTitle = document.getElementById('promptTitle') as HTMLInputElement;
    const promptContent = document.getElementById('promptContent') as HTMLTextAreaElement;
    const promptCategory = document.getElementById('promptCategory') as HTMLInputElement;
    const promptTags = document.getElementById('promptTags') as HTMLInputElement;

    if (!promptTitle.value.trim() || !promptContent.value.trim()) {
      alert('Title and content are required.');
      return;
    }

    const tags = promptTags.value
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const variables = promptContent.value.match(/\{\{([^}]+)\}\}/g) || [];

    const prompt: Prompt = {
      id: this.currentEditingPrompt?.id || Date.now().toString(36) + Math.random().toString(36).substr(2),
      title: promptTitle.value.trim(),
      content: promptContent.value.trim(),
      category: promptCategory.value.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
      variables: variables.map(v => v.replace(/[{}]/g, '').trim()),
      createdAt: this.currentEditingPrompt?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    try {
      await StorageManager.savePrompt(prompt);
      await this.loadPrompts();
      this.renderPrompts();
      this.closeModal();
    } catch (error) {
      console.error('Failed to save prompt:', error);
      alert('Failed to save prompt. Please try again.');
    }
  }

  private editPrompt(prompt: Prompt) {
    this.openModal(prompt);
  }
}

// Initialize the popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});