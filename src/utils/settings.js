// ── App Settings ────────────────────────────────────────────────────────
// Centralized settings defaults and helpers

export const SETTINGS_KEY = 'ai_coder_settings';

export const DEFAULT_SETTINGS = {
    fontSize: 14,
    tabSize: 4,
    wordWrap: true,
    minimap: false,
    fontFamily: 'JetBrains Mono',
    accentColor: '#6c63ff',
    apiKey: '',                   // Gemini API key
    groqApiKey: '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',  // Groq API key
    ollamaModel: 'llama3.2',
    aiProvider: 'groq',           // Default provider
    aiModel: 'llama-3.1-8b-instant',
    aiTemp: 0.7,
};

export function loadSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; }
}

export function getAppSettings() {
    return { ...DEFAULT_SETTINGS, ...loadSettings() };
}
