import { useState, useRef, useEffect } from 'react';
import { FiSend, FiZap, FiTrash2, FiLoader, FiMessageSquare, FiKey } from 'react-icons/fi';

const QUICK_PROMPTS = [
    { label: '⚡ Explain', text: 'Explain what this code does in simple terms.' },
    { label: '🐛 Fix Bugs', text: 'Find and fix any bugs in this code.' },
    { label: '✨ Optimize', text: 'Optimize this code for better performance.' },
    { label: '💬 Comment', text: 'Add clear and helpful comments to this code.' },
    { label: '🧪 Write Tests', text: 'Write unit tests for this code.' },
    { label: '📖 Document', text: 'Write documentation for this code.' },
];

// ── Build system prompt ────────────────────────────────────────────────
function buildPrompt(code, message, language) {
    return code?.trim()
        ? `You are an expert coding assistant. The user is working in ${language}.\n\nHere is their code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nUser question: ${message}`
        : `You are an expert coding assistant. ${message}`;
}

// ── Gemini API ─────────────────────────────────────────────────────────
async function callGemini(apiKey, model, temp, prompt) {
    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: temp, maxOutputTokens: 2048 },
            }),
        }
    );
    if (!res.ok) { const e = await res.json(); throw new Error(e?.error?.message || `Gemini error ${res.status}`); }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response.';
}

// ── Groq API (OpenAI-compatible, free tier) ────────────────────────────
async function callGroq(apiKey, model, temp, prompt) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: model || 'llama-3.1-8b-instant',
            messages: [
                { role: 'system', content: 'You are an expert coding assistant. Be concise and helpful.' },
                { role: 'user', content: prompt },
            ],
            max_tokens: 2048,
            temperature: temp,
        }),
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e?.error?.message || `Groq error ${res.status}`); }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || 'No response.';
}

// ── Ollama (local, 100% free) ──────────────────────────────────────────
async function callOllama(model, temp, prompt) {
    const res = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: model || 'llama3.2',
            prompt,
            stream: false,
            options: { temperature: temp },
        }),
    });
    if (!res.ok) throw new Error(`Ollama error ${res.status}. Is Ollama running? Run: ollama serve`);
    const data = await res.json();
    return data?.response || 'No response.';
}

// ── Provider info helper ───────────────────────────────────────────────
function getProviderInfo(provider) {
    if (provider === 'groq') return { name: '⚡ Groq', color: '#10b981' };
    if (provider === 'ollama') return { name: '🏠 Ollama', color: '#f59e0b' };
    return { name: '🌟 Gemini', color: '#6c63ff' };
}

export default function ChatPanel({ code, language, apiKey, groqApiKey, aiModel, aiTemp, aiProvider, ollamaModel }) {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: '👋 Hi! I\'m your AI coding assistant.\n\nSelect your AI provider in Settings and paste your API key to get started.\n\n💡 Tip: Groq is FREE with no credit card required!\n\nTry the quick prompts below or type your own question.',
            ts: Date.now(),
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = async (text) => {
        const userText = text || input.trim();
        if (!userText) return;
        setInput('');

        const provider = aiProvider || 'gemini';
        const temp = aiTemp ?? 0.7;

        // Check if a key/model is configured
        if (provider === 'gemini' && !apiKey) {
            setMessages(prev => [...prev,
            { role: 'user', text: userText, ts: Date.now() },
            { role: 'assistant', isError: true, ts: Date.now(), text: '⚠️ No Gemini API key set.\n\nGo to Settings → AI Settings → pick Gemini and paste your key.\n\nGet a free key: https://aistudio.google.com/app/apikey' }
            ]);
            return;
        }
        if (provider === 'groq' && !groqApiKey) {
            setMessages(prev => [...prev,
            { role: 'user', text: userText, ts: Date.now() },
            { role: 'assistant', isError: true, ts: Date.now(), text: '⚠️ No Groq API key set.\n\nGo to Settings → AI Settings → pick Groq and paste your key.\n\nGet a FREE key (no card): https://console.groq.com' }
            ]);
            return;
        }

        const userMsg = { role: 'user', text: userText, ts: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        setLoading(true);

        try {
            const prompt = buildPrompt(code, userText, language);
            let reply;
            if (provider === 'groq') {
                reply = await callGroq(groqApiKey, aiModel, temp, prompt);
            } else if (provider === 'ollama') {
                reply = await callOllama(ollamaModel || 'llama3.2', temp, prompt);
            } else {
                reply = await callGemini(apiKey, aiModel || 'gemini-1.5-flash', temp, prompt);
            }
            setMessages(prev => [...prev, { role: 'assistant', text: reply, ts: Date.now() }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', text: `⚠️ ${err.message}`, ts: Date.now(), isError: true }]);
        } finally {
            setLoading(false);
        }
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    };

    const provider = aiProvider || 'gemini';
    const providerInfo = getProviderInfo(provider);
    const hasKey = provider === 'gemini' ? !!apiKey : provider === 'groq' ? !!groqApiKey : true;

    return (
        <div className="chat-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <FiMessageSquare size={15} />
                    <span className="header-label">AI Assistant</span>
                    <span className="ai-provider-badge" style={{ color: providerInfo.color }}>{providerInfo.name}</span>
                    <span className={`status-dot ${hasKey ? '' : 'offline'}`} />
                </div>
                <button className="icon-btn" onClick={() => setMessages(messages.slice(0, 1))} title="Clear chat">
                    <FiTrash2 size={14} />
                </button>
            </div>

            {!hasKey && (
                <div className="api-notice">
                    <FiKey size={13} />
                    <span>
                        {provider === 'groq'
                            ? 'Add your free Groq key in Settings → AI Settings'
                            : provider === 'ollama'
                                ? 'Make sure Ollama is running (ollama serve)'
                                : 'Enter your Gemini API key in Settings → AI Settings'}
                    </span>
                </div>
            )}

            {/* Messages */}
            <div className="chat-messages">
                {messages.map((msg, i) => (
                    <div key={i} className={`chat-bubble ${msg.role} ${msg.isError ? 'error' : ''}`}>
                        <div className="bubble-avatar">{msg.role === 'user' ? '👤' : '🤖'}</div>
                        <div className="bubble-content">
                            <pre className="bubble-text">{msg.text}</pre>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="chat-bubble assistant">
                        <div className="bubble-avatar">🤖</div>
                        <div className="bubble-content">
                            <div className="typing-indicator"><span /><span /><span /></div>
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Quick Prompts */}
            <div className="quick-prompts">
                <div className="quick-label"><FiZap size={12} /> Quick Prompts</div>
                <div className="quick-grid">
                    {QUICK_PROMPTS.map(p => (
                        <button key={p.label} className="quick-btn" onClick={() => sendMessage(p.text)}>
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Input */}
            <div className="chat-input-area">
                <textarea
                    className="chat-input"
                    placeholder="Ask about your code... (Enter to send)"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    rows={2}
                />
                <button className="send-btn" onClick={() => sendMessage()} disabled={loading || !input.trim()}>
                    {loading ? <FiLoader size={18} className="spin" /> : <FiSend size={18} />}
                </button>
            </div>
        </div>
    );
}
