import { StorageManager } from './storage';

let isPromptSelectorOpen = false;

// Listen for keyboard shortcuts
document.addEventListener('keydown', async (e) => {
  const target = e.target as HTMLElement;
  
  if (e.key === '/' && (
    target.tagName === 'INPUT' || 
    target.tagName === 'TEXTAREA' ||
    target.contentEditable === 'true'
  )) {
    const input = target as HTMLInputElement | HTMLTextAreaElement;
    const value = input.value || (input as any).textContent || '';
    
    // Check if user typed the shortcut key (default: /p)
    const settings = await StorageManager.getSettings();
    if (value.endsWith(settings.shortcutKey)) {
      e.preventDefault();
      openPromptSelector(target);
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
    StorageManager.getSettings().then(settings => {
      const value = inputElement.value;
      const newValue = value.slice(0, -settings.shortcutKey.length);
      inputElement.value = newValue;
    });
  }

  createPromptSelectorModal(inputElement);
}

async function createPromptSelectorModal(inputElement: HTMLElement) {
  // Create modal overlay
  const overlay = document.createElement('div');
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
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
    box-sizing: border-box;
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
    
    if (filteredPrompts.length === 0) {
      const emptyMessage = document.createElement('div');
      emptyMessage.style.cssText = 'text-align: center; color: #666; padding: 20px;';
      emptyMessage.textContent = 'No prompts found. Click the extension icon to add some!';
      promptsList.appendChild(emptyMessage);
      return;
    }
    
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
        insertPrompt(prompt, inputElement);
        closeModal();
      });

      promptsList.appendChild(promptItem);
    });
  }

  // Search functionality
  searchInput.addEventListener('input', (e) => {
    const query = (e.target as HTMLInputElement).value.toLowerCase();
    const filtered = prompts.filter(prompt => 
      prompt.title.toLowerCase().includes(query) ||
      prompt.content.toLowerCase().includes(query) ||
      (prompt.tags && prompt.tags.some(tag => tag.toLowerCase().includes(query)))
    );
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
  }, { once: true });

  // Focus search input
  searchInput.focus();
}

function insertPrompt(prompt: any, inputElement: HTMLElement) {
  // Simple variable extraction
  const variables = prompt.content.match(/\{\{([^}]+)\}\}/g);
  
  if (variables && variables.length > 0) {
    showVariableInputModal(prompt, variables, inputElement);
  } else {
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
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
    const cleanVar = variable.replace(/[{}]/g, '').trim();
    
    const label = document.createElement('label');
    label.textContent = cleanVar;
    label.style.cssText = 'display: block; margin-bottom: 5px; font-weight: bold;';

    const input = document.createElement('input');
    input.style.cssText = `
      width: 100%;
      padding: 8px;
      margin-bottom: 15px;
      border: 1px solid #ddd;
      border-radius: 4px;
      box-sizing: border-box;
    `;

    variableInputs[cleanVar] = input;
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
    let processedContent = prompt.content;
    
    for (const [key, input] of Object.entries(variableInputs)) {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
      processedContent = processedContent.replace(regex, input.value);
    }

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
  alert(`Creating prompt from selection: "${text.substring(0, 50)}..."`);
}