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

async function callGeminiAPI(apiKey, code, message, language) {
    const prompt = code?.trim()
        ? `You are an expert coding assistant. The user is working in ${language}.\n\nHere is their code:\n\`\`\`${language}\n${code}\n\`\`\`\n\nUser question: ${message}`
        : `You are an expert coding assistant. ${message}`;

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
            }),
        }
    );
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `API error ${res.status}`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from AI.';
}

export default function ChatPanel({ code, language, apiKey }) {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: '👋 Hi! I\'m your AI coding assistant powered by Gemini.\n\nEnter your Gemini API key in the sidebar, then ask me anything about your code!\n\nTry the quick prompts below or type your own question.',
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

        if (!apiKey) {
            setMessages(prev => [...prev,
            { role: 'user', text: userText, ts: Date.now() },
            { role: 'assistant', text: '⚠️ Please enter your Gemini API key in the sidebar first.\n\nGet a free key at: https://aistudio.google.com/app/apikey', ts: Date.now(), isError: true }
            ]);
            return;
        }

        const userMsg = { role: 'user', text: userText, ts: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        setLoading(true);

        try {
            const reply = await callGeminiAPI(apiKey, code, userText, language);
            setMessages(prev => [...prev, { role: 'assistant', text: reply, ts: Date.now() }]);
        } catch (err) {
            setMessages(prev => [...prev, {
                role: 'assistant',
                text: `⚠️ ${err.message}`,
                ts: Date.now(),
                isError: true,
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    return (
        <div className="chat-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <FiMessageSquare size={15} />
                    <span className="header-label">AI Assistant</span>
                    <span className={`status-dot ${apiKey ? '' : 'offline'}`} title={apiKey ? 'API key set' : 'No API key'} />
                </div>
                <button className="icon-btn" onClick={() => setMessages(messages.slice(0, 1))} title="Clear chat">
                    <FiTrash2 size={14} />
                </button>
            </div>

            {!apiKey && (
                <div className="api-notice">
                    <FiKey size={13} />
                    <span>Enter your Gemini API key in the sidebar</span>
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
                            <div className="typing-indicator">
                                <span /><span /><span />
                            </div>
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
                <button
                    className="send-btn"
                    onClick={() => sendMessage()}
                    disabled={loading || !input.trim()}
                >
                    {loading ? <FiLoader size={18} className="spin" /> : <FiSend size={18} />}
                </button>
            </div>
        </div>
    );
}
