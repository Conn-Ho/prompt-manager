# Prompt Manager

A browser extension for managing and quickly inserting prompts across web pages.

## Features

- 🚀 **Quick Access**: Use `/p` shortcut to open prompt selector in any input field
- 📝 **Rich Prompts**: Support for variables using `{{variable}}` syntax
- 🏷️ **Organization**: Categorize and tag your prompts
- 🔍 **Smart Search**: Find prompts by title, content, category, or tags
- 📱 **Context Menu**: Right-click to save selected text as prompt
- 🌙 **Theme Support**: Automatic dark/light theme adaptation
- 💾 **Sync Storage**: Prompts sync across devices via browser storage

## Installation

### Development

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load the extension in your browser:
   - **Chrome**: Go to `chrome://extensions/`, enable Developer mode, click "Load unpacked" and select the `.output/chrome-mv3` folder
   - **Firefox**: Go to `about:debugging`, click "This Firefox", click "Load Temporary Add-on" and select the manifest file in `.output/firefox-mv2`

### Development Mode

To run in development mode with hot reloading:

```bash
npm run dev
```

## Usage

### Quick Prompt Insertion

1. Click on any text input field on a webpage
2. Type `/p` to trigger the prompt selector
3. Search and select your desired prompt
4. If the prompt contains variables (like `{{name}}`), you'll be asked to fill them in
5. The processed prompt will be inserted into the input field

### Managing Prompts

1. Click the extension icon in your browser toolbar
2. Use the popup interface to:
   - Add new prompts
   - Edit existing prompts
   - Search through your prompt library
   - Organize with categories and tags

### Context Menu

- Select any text on a webpage
- Right-click and choose "Save as prompt"
- A dialog will open to save the selected text as a new prompt

## Prompt Variables

You can make your prompts dynamic by using variables:

```
Hello {{name}}, I hope you're having a great {{time_of_day}}!
```

When inserting this prompt, you'll be prompted to fill in values for `name` and `time_of_day`.

## Building for Production

### Chrome
```bash
npm run build
npm run zip
```

### Firefox
```bash
npm run build:firefox
npm run zip
```

## Project Structure

```
prompt-manager/
├── entrypoints/          # Extension entry points
│   ├── background.ts     # Background script
│   ├── content.ts        # Content script
│   └── popup/           # Popup interface
├── utils/               # Utility functions
│   ├── storage.ts       # Storage management
│   └── prompt-processor.ts # Prompt processing logic
├── types/               # TypeScript type definitions
└── wxt.config.ts        # WXT configuration
```

## Technologies

- **WXT Framework**: Modern web extension development
- **TypeScript**: Type-safe JavaScript
- **Browser Storage API**: Cross-device synchronization
- **Vanilla JS/CSS**: Lightweight UI without frameworks

## License

MIT