export default defineBackground({
  type: 'module',
  main() {
    // Initialize context menu
    chrome.runtime.onInstalled.addListener(() => {
      chrome.contextMenus.create({
        id: 'save-prompt',
        title: 'Save as prompt',
        contexts: ['selection'],
      });
    });

    // Handle context menu clicks
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (info.menuItemId === 'save-prompt' && info.selectionText) {
        // Send message to content script to open prompt creation modal
        if (tab?.id) {
          chrome.tabs.sendMessage(tab.id, {
            type: 'CREATE_PROMPT_FROM_SELECTION',
            data: { text: info.selectionText }
          });
        }
      }
    });

    // Handle messages from content scripts
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'OPEN_POPUP') {
        // Open the popup programmatically if needed
        chrome.action.openPopup();
      }
    });
  },
});