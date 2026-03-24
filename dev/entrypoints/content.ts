import { StorageManager } from '../../utils/storage.js';
import { PromptProcessor } from '../../utils/prompt-processor.js';

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    let isPromptSelectorOpen = false;
    let currentInputElement: HTMLElement | null = null;

    // Listen for keyboard shortcuts
    document.addEventListener('keydown', async (e) => {
      if (e.key === '/' && (e.target as HTMLElement)?.tagName === 'INPUT' || 
          (e.target as HTMLElement)?.tagName === 'TEXTAREA' ||
          (e.target as HTMLElement)?.contentEditable === 'true') {
        
        const input = e.target as HTMLInputElement | HTMLTextAreaElement;
        const value = input.value || (input as any).textContent || '';
        
        // Check if user typed the shortcut key (default: /p)
        const settings = await StorageManager.getSettings();
        if (value.endsWith(settings.shortcutKey)) {
          e.preventDefault();
          currentInputElement = input;
          openPromptSelector(input);
        }
      }
    });

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'CREATE_PROMPT_FROM_SELECTION') {
        createPromptFromSelection(message.data.text);
      }
    });

    function openPromptSelector(inputElement: HTMLElement) {
      if (isPromptSelectorOpen) return;
      
      isPromptSelectorOpen = true;
      
      // Remove shortcut key from input
      if (inputElement instanceof HTMLInputElement || inputElement instanceof HTMLTextAreaElement) {
        const settings = StorageManager.getSettings();
        settings.then(s => {
          const value = inputElement.value;
          const newValue = value.slice(0, -s.shortcutKey.length);
          inputElement.value = newValue;
        });
      }

      createPromptSelectorModal(inputElement);
    }

    async function createPromptSelectorModal(inputElement: HTMLElement) {
      // Create modal overlay
      const overlay = document.createElement('div');
      overlay.id = 'prompt-selector-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.5);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
      `;

      // Create modal
      const modal = document.createElement('div');
      modal.style.cssText = `
        background: white;
        border-radius: 8px;
        padding: 20px;
        max-width: 600px;
        width: 90vw;
        max-height: 400px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      `;

      // Create search input
      const searchInput = document.createElement('input');
      searchInput.placeholder = 'Search prompts...';
      searchInput.style.cssText = `
        width: 100%;
        padding: 10px;
        margin-bottom: 15px;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-size: 14px;
      `;

      // Create prompts list
      const promptsList = document.createElement('div');
      promptsList.style.cssText = `
        max-height: 300px;
        overflow-y: auto;
      `;

      modal.appendChild(searchInput);
      modal.appendChild(promptsList);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      // Load and display prompts
      const prompts = await StorageManager.getPrompts();
      
      function renderPrompts(filteredPrompts = prompts) {
        promptsList.innerHTML = '';
        
        filteredPrompts.forEach(prompt => {
          const promptItem = document.createElement('div');
          promptItem.style.cssText = `
            padding: 10px;
            border: 1px solid #eee;
            margin-bottom: 5px;
            border-radius: 4px;
            cursor: pointer;
            transition: background-color 0.2s;
          `;
          
          promptItem.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 5px;">${prompt.title}</div>
            <div style="font-size: 12px; color: #666;">${prompt.content.substring(0, 100)}${prompt.content.length > 100 ? '...' : ''}</div>
          `;

          promptItem.addEventListener('mouseenter', () => {
            promptItem.style.backgroundColor = '#f5f5f5';
          });

          promptItem.addEventListener('mouseleave', () => {
            promptItem.style.backgroundColor = '';
          });

          promptItem.addEventListener('click', () => {
            selectPrompt(prompt, inputElement);
            closeModal();
          });

          promptsList.appendChild(promptItem);
        });
      }

      // Search functionality
      searchInput.addEventListener('input', (e) => {
        const query = (e.target as HTMLInputElement).value;
        const filtered = PromptProcessor.searchPrompts(prompts, query);
        renderPrompts(filtered);
      });

      renderPrompts();

      // Close modal handlers
      function closeModal() {
        document.body.removeChild(overlay);
        isPromptSelectorOpen = false;
      }

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
      });

      // Focus search input
      searchInput.focus();
    }

    function selectPrompt(prompt: any, inputElement: HTMLElement) {
      const variables = PromptProcessor.extractVariables(prompt.content);
      
      if (variables.length > 0) {
        // Show variable input modal
        showVariableInputModal(prompt, variables, inputElement);
      } else {
        // Insert prompt directly
        insertTextIntoElement(inputElement, prompt.content);
      }
    }

    function showVariableInputModal(prompt: any, variables: string[], inputElement: HTMLElement) {
      // Create variable input modal
      const overlay = document.createElement('div');
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(0, 0, 0, 0.5);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
      `;

      const modal = document.createElement('div');
      modal.style.cssText = `
        background: white;
        border-radius: 8px;
        padding: 20px;
        max-width: 500px;
        width: 90vw;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      `;

      const title = document.createElement('h3');
      title.textContent = 'Fill in variables';
      title.style.marginTop = '0';

      const form = document.createElement('div');
      const variableInputs: Record<string, HTMLInputElement> = {};

      variables.forEach(variable => {
        const label = document.createElement('label');
        label.textContent = variable;
        label.style.cssText = 'display: block; margin-bottom: 5px; font-weight: bold;';

        const input = document.createElement('input');
        input.style.cssText = `
          width: 100%;
          padding: 8px;
          margin-bottom: 15px;
          border: 1px solid #ddd;
          border-radius: 4px;
        `;

        variableInputs[variable] = input;
        form.appendChild(label);
        form.appendChild(input);
      });

      const buttonContainer = document.createElement('div');
      buttonContainer.style.cssText = 'display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;';

      const cancelBtn = document.createElement('button');
      cancelBtn.textContent = 'Cancel';
      cancelBtn.style.cssText = `
        padding: 8px 16px;
        border: 1px solid #ddd;
        background: white;
        border-radius: 4px;
        cursor: pointer;
      `;

      const insertBtn = document.createElement('button');
      insertBtn.textContent = 'Insert';
      insertBtn.style.cssText = `
        padding: 8px 16px;
        border: none;
        background: #007cff;
        color: white;
        border-radius: 4px;
        cursor: pointer;
      `;

      buttonContainer.appendChild(cancelBtn);
      buttonContainer.appendChild(insertBtn);

      modal.appendChild(title);
      modal.appendChild(form);
      modal.appendChild(buttonContainer);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      // Event handlers
      cancelBtn.addEventListener('click', () => {
        document.body.removeChild(overlay);
      });

      insertBtn.addEventListener('click', () => {
        const variableValues: Record<string, string> = {};
        for (const [key, input] of Object.entries(variableInputs)) {
          variableValues[key] = input.value;
        }

        const processedContent = PromptProcessor.processPrompt(prompt, variableValues);
        insertTextIntoElement(inputElement, processedContent);
        document.body.removeChild(overlay);
      });

      // Focus first input
      const firstInput = Object.values(variableInputs)[0];
      if (firstInput) firstInput.focus();
    }

    function insertTextIntoElement(element: HTMLElement, text: string) {
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
        const start = element.selectionStart || 0;
        const end = element.selectionEnd || 0;
        const value = element.value;
        
        element.value = value.substring(0, start) + text + value.substring(end);
        element.selectionStart = element.selectionEnd = start + text.length;
      } else if (element.contentEditable === 'true') {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          range.insertNode(document.createTextNode(text));
          range.collapse(false);
        }
      }
      
      element.focus();
    }

    function createPromptFromSelection(text: string) {
      // This would typically open a modal to create a new prompt
      // For now, we'll just show an alert
      alert(`Creating prompt from selection: "${text.substring(0, 50)}..."`);
    }
  },
});