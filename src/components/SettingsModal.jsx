import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
    FiX, FiMonitor, FiCode, FiKey, FiUser, FiInfo,
    FiSun, FiMoon, FiEye, FiEyeOff, FiSave, FiLogOut
} from 'react-icons/fi';
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, getAppSettings } from '../utils/settings';

export { getAppSettings, DEFAULT_SETTINGS };


const FONT_FAMILIES = ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Courier New', 'monospace'];
const ACCENT_COLORS = [
    { label: 'Violet', value: '#6c63ff' },
    { label: 'Blue', value: '#3b82f6' },
    { label: 'Cyan', value: '#06b6d4' },
    { label: 'Emerald', value: '#10b981' },
    { label: 'Rose', value: '#f43f5e' },
    { label: 'Amber', value: '#f59e0b' },
    { label: 'Pink', value: '#ec4899' },
];

const NAV = [
    { id: 'appearance', label: 'Appearance', icon: <FiMonitor size={14} /> },
    { id: 'editor', label: 'Editor', icon: <FiCode size={14} /> },
    { id: 'ai', label: 'AI Settings', icon: <FiKey size={14} /> },
    { id: 'account', label: 'Account', icon: <FiUser size={14} /> },
    { id: 'about', label: 'About', icon: <FiInfo size={14} /> },
];

export default function SettingsModal({ onClose, onSettingsChange, onOpenProfile, apiKey, onApiKeyChange }) {
    const { theme, toggleTheme } = useTheme();
    const { user, logout } = useAuth();
    const [section, setSection] = useState('ai'); // default to AI so user sees provider choice
    const [saved, setSaved] = useState(false);
    const [showKey, setShowKey] = useState(false);

    const [s, setS] = useState(() => ({ ...DEFAULT_SETTINGS, ...loadSettings(), apiKey: apiKey || '' }));

    const update = (key, val) => setS(prev => ({ ...prev, [key]: val }));

    const save = () => {
        const { apiKey: ak, groqApiKey: gk, ...rest } = s;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...rest, groqApiKey: gk }));
        onApiKeyChange(ak);
        onSettingsChange({ ...rest, apiKey: ak, groqApiKey: gk });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };


    // Live preview accent color
    useEffect(() => {
        document.documentElement.style.setProperty('--accent', s.accentColor);
        document.documentElement.style.setProperty('--accent-hover', s.accentColor + 'dd');
        document.documentElement.style.setProperty('--accent-glow', s.accentColor + '33');
    }, [s.accentColor]);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel settings-panel" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-title">⚙️ Settings</div>
                    <button className="modal-close" onClick={onClose}><FiX size={18} /></button>
                </div>

                <div className="settings-layout">
                    {/* Nav */}
                    <nav className="settings-nav">
                        {NAV.map(n => (
                            <button
                                key={n.id}
                                className={`settings-nav-item ${section === n.id ? 'active' : ''}`}
                                onClick={() => setSection(n.id)}
                            >
                                {n.icon} {n.label}
                            </button>
                        ))}
                    </nav>

                    {/* Content */}
                    <div className="settings-content">

                        {section === 'appearance' && (
                            <div className="settings-section">
                                <h3 className="settings-section-title">Appearance</h3>

                                <div className="settings-row">
                                    <label className="settings-label">Theme</label>
                                    <button className="theme-btn" onClick={toggleTheme}>
                                        {theme === 'dark' ? <><FiSun size={14} /> Light Mode</> : <><FiMoon size={14} /> Dark Mode</>}
                                    </button>
                                </div>

                                <div className="settings-row">
                                    <label className="settings-label">Accent Color</label>
                                    <div className="accent-color-grid">
                                        {ACCENT_COLORS.map(c => (
                                            <button
                                                key={c.value}
                                                className={`accent-swatch ${s.accentColor === c.value ? 'active' : ''}`}
                                                style={{ background: c.value }}
                                                title={c.label}
                                                onClick={() => update('accentColor', c.value)}
                                            />
                                        ))}
                                        <input
                                            type="color"
                                            className="accent-custom"
                                            value={s.accentColor}
                                            onChange={e => update('accentColor', e.target.value)}
                                            title="Custom color"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {section === 'editor' && (
                            <div className="settings-section">
                                <h3 className="settings-section-title">Editor</h3>

                                <div className="settings-row">
                                    <label className="settings-label">Font Size: {s.fontSize}px</label>
                                    <input type="range" min={10} max={24} value={s.fontSize}
                                        onChange={e => update('fontSize', Number(e.target.value))}
                                        className="font-slider" />
                                </div>

                                <div className="settings-row">
                                    <label className="settings-label">Tab Size</label>
                                    <div className="settings-radio-group">
                                        {[2, 4, 8].map(n => (
                                            <button key={n} className={`settings-radio ${s.tabSize === n ? 'active' : ''}`}
                                                onClick={() => update('tabSize', n)}>{n}</button>
                                        ))}
                                    </div>
                                </div>

                                <div className="settings-row">
                                    <label className="settings-label">Font Family</label>
                                    <select className="settings-select" value={s.fontFamily}
                                        onChange={e => update('fontFamily', e.target.value)}>
                                        {FONT_FAMILIES.map(f => <option key={f}>{f}</option>)}
                                    </select>
                                </div>

                                <div className="settings-row settings-toggle-row">
                                    <label className="settings-label">Word Wrap</label>
                                    <button className={`settings-toggle ${s.wordWrap ? 'on' : ''}`}
                                        onClick={() => update('wordWrap', !s.wordWrap)}>
                                        <span className="toggle-thumb" />
                                    </button>
                                </div>

                                <div className="settings-row settings-toggle-row">
                                    <label className="settings-label">Minimap</label>
                                    <button className={`settings-toggle ${s.minimap ? 'on' : ''}`}
                                        onClick={() => update('minimap', !s.minimap)}>
                                        <span className="toggle-thumb" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {section === 'ai' && (
                            <div className="settings-section">
                                <h3 className="settings-section-title">AI Settings</h3>

                                <div className="settings-row">
                                    <label className="settings-label">AI Provider</label>
                                    <div className="settings-radio-group">
                                        {['gemini', 'groq', 'ollama'].map(p => (
                                            <button key={p} className={`settings-radio ${s.aiProvider === p ? 'active' : ''}`}
                                                onClick={() => update('aiProvider', p)}>
                                                {p === 'gemini' ? '🌟 Gemini' : p === 'groq' ? '⚡ Groq' : '🏠 Ollama'}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {s.aiProvider === 'gemini' && (
                                    <div className="settings-row">
                                        <label className="settings-label"><FiKey size={12} /> Gemini API Key</label>
                                        <div className="api-key-input-wrap">
                                            <input
                                                type={showKey ? 'text' : 'password'}
                                                className="api-key-input"
                                                placeholder="AIza..."
                                                value={s.apiKey}
                                                onChange={e => update('apiKey', e.target.value)}
                                                spellCheck={false}
                                            />
                                            <button className="eye-btn" onClick={() => setShowKey(v => !v)}>
                                                {showKey ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                                            </button>
                                        </div>
                                        <p className="sidebar-hint">
                                            Free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">aistudio.google.com</a>
                                        </p>
                                        <div className="settings-row">
                                            <label className="settings-label">Model</label>
                                            <select className="settings-select" value={s.aiModel}
                                                onChange={e => update('aiModel', e.target.value)}>
                                                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast)</option>
                                                <option value="gemini-1.5-pro">Gemini 1.5 Pro (Powerful)</option>
                                                <option value="gemini-2.0-flash">Gemini 2.0 Flash (Latest)</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {s.aiProvider === 'groq' && (
                                    <div className="settings-row">
                                        <label className="settings-label"><FiKey size={12} /> Groq API Key <span style={{ color: '#10b981', fontSize: '11px' }}>FREE</span></label>
                                        <div className="api-key-input-wrap">
                                            <input
                                                type={showKey ? 'text' : 'password'}
                                                className="api-key-input"
                                                placeholder="gsk_..."
                                                value={s.groqApiKey}
                                                onChange={e => update('groqApiKey', e.target.value)}
                                                spellCheck={false}
                                            />
                                            <button className="eye-btn" onClick={() => setShowKey(v => !v)}>
                                                {showKey ? <FiEyeOff size={13} /> : <FiEye size={13} />}
                                            </button>
                                        </div>
                                        <p className="sidebar-hint">
                                            Free key (no card needed) at <a href="https://console.groq.com" target="_blank" rel="noreferrer">console.groq.com</a>
                                        </p>
                                        <div className="settings-row">
                                            <label className="settings-label">Model</label>
                                            <select className="settings-select" value={s.aiModel}
                                                onChange={e => update('aiModel', e.target.value)}>
                                                <option value="llama-3.1-8b-instant">Llama 3.1 8B (Fast)</option>
                                                <option value="llama-3.3-70b-versatile">Llama 3.3 70B (Powerful)</option>
                                                <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                                                <option value="gemma2-9b-it">Gemma 2 9B</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {s.aiProvider === 'ollama' && (
                                    <div className="settings-row">
                                        <label className="settings-label">🏠 Ollama (Local AI — 100% Free)</label>
                                        <input
                                            type="text"
                                            className="api-key-input"
                                            placeholder="llama3.2"
                                            value={s.ollamaModel}
                                            onChange={e => update('ollamaModel', e.target.value)}
                                        />
                                        <p className="sidebar-hint">
                                            Install <a href="https://ollama.com" target="_blank" rel="noreferrer">ollama.com</a>, then run: <code>ollama pull llama3.2</code>
                                        </p>
                                    </div>
                                )}

                                <div className="settings-row">
                                    <label className="settings-label">Temperature: {s.aiTemp}</label>
                                    <input type="range" min={0} max={1} step={0.1} value={s.aiTemp}
                                        onChange={e => update('aiTemp', Number(e.target.value))}
                                        className="font-slider" />
                                    <p className="sidebar-hint">Lower = more precise, Higher = more creative</p>
                                </div>
                            </div>
                        )}

                        {section === 'account' && (
                            <div className="settings-section">
                                <h3 className="settings-section-title">Account</h3>
                                {user ? (
                                    <>
                                        <div className="account-card">
                                            <div className="account-avatar">{user.avatar}</div>
                                            <div>
                                                <div className="account-name">{user.name}</div>
                                                <div className="account-email">{user.isGuest ? 'Guest Mode' : user.email}</div>
                                            </div>
                                        </div>
                                        <button className="settings-save-btn" onClick={() => { onClose(); onOpenProfile(); }}>
                                            <FiUser size={14} /> Edit Profile
                                        </button>
                                        <button className="settings-logout-btn" onClick={() => { logout(); onClose(); }}>
                                            <FiLogOut size={14} /> Sign Out
                                        </button>
                                    </>
                                ) : (
                                    <p className="sidebar-hint">Not signed in.</p>
                                )}
                            </div>
                        )}

                        {section === 'about' && (
                            <div className="settings-section">
                                <h3 className="settings-section-title">About</h3>
                                <div className="about-card">
                                    <div className="about-logo">🤖</div>
                                    <h2>AI Coder</h2>
                                    <p className="about-version">Version 1.0.0</p>
                                    <p className="about-desc">An AI-powered coding IDE built with React + Vite. Uses Google Gemini for intelligent code assistance.</p>
                                    <div className="about-links">
                                        <a href="https://aistudio.google.com" target="_blank" rel="noreferrer">Google AI Studio</a>
                                        <a href="https://ai.google.dev/gemini-api/docs" target="_blank" rel="noreferrer">Gemini API Docs</a>
                                    </div>
                                </div>
                            </div>
                        )}

                        {section !== 'account' && section !== 'about' && (
                            <div className="settings-footer-actions">
                                <button className="settings-save-btn" onClick={save}>
                                    <FiSave size={14} /> {saved ? '✓ Saved!' : 'Save Changes'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
