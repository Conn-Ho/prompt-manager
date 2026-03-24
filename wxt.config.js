import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'Prompt Manager',
    version: '1.0.0',
    description: 'A browser extension for managing and quickly inserting prompts',
    permissions: ['storage', 'activeTab', 'contextMenus'],
  },
});