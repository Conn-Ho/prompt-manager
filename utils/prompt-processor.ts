import { Prompt } from '../types/index.js';

export class PromptProcessor {
  static extractVariables(content: string): string[] {
    const matches = content.match(/\{\{([^}]+)\}\}/g);
    if (!matches) return [];
    
    return [...new Set(matches.map(match => match.slice(2, -2).trim()))];
  }

  static processPrompt(prompt: Prompt, variables: Record<string, string> = {}): string {
    let processed = prompt.content;
    
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
      processed = processed.replace(regex, value);
    }
    
    return processed;
  }

  static searchPrompts(prompts: Prompt[], query: string): Prompt[] {
    if (!query.trim()) return prompts;
    
    const searchTerms = query.toLowerCase().split(' ');
    
    return prompts.filter(prompt => {
      const searchContent = [
        prompt.title,
        prompt.content,
        prompt.category || '',
        ...(prompt.tags || [])
      ].join(' ').toLowerCase();
      
      return searchTerms.every(term => searchContent.includes(term));
    });
  }

  static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}