import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
    FiCode, FiChevronDown, FiCpu, FiFolder, FiEdit, FiSettings
} from 'react-icons/fi';

const LANGUAGES = [
    { label: 'Python', value: 'python' },
    { label: 'JavaScript', value: 'javascript' },
    { label: 'TypeScript', value: 'typescript' },
    { label: 'C++', value: 'cpp' },
    { label: 'C', value: 'c' },
    { label: 'Java', value: 'java' },
    { label: 'Go', value: 'go' },
    { label: 'Rust', value: 'rust' },
    { label: 'PHP', value: 'php' },
    { label: 'Ruby', value: 'ruby' },
    { label: 'Swift', value: 'swift' },
    { label: 'Kotlin', value: 'kotlin' },
    { label: 'HTML', value: 'html' },
    { label: 'CSS', value: 'css' },
    { label: 'SQL', value: 'sql' },
    { label: 'Shell', value: 'shell' },
];

export default function Sidebar({
    language, onLanguageChange,
    fontSize,
    activePanel, onPanelChange,
    apiKey,
    onOpenProfile, onOpenSettings,
}) {
    const { theme } = useTheme();
    const { user } = useAuth();
    const [langOpen, setLangOpen] = useState(false);

    const selected = LANGUAGES.find(l => l.value === language);

    return (
        <aside className="sidebar">
            {/* Logo + User Avatar */}
            <div className="sidebar-top">
                <div className="sidebar-logo">
                    <div className="logo-icon"><FiCpu size={22} /></div>
                    <span className="logo-text">AI <span className="logo-accent">Coder</span></span>
                </div>
                {user && (
                    <button className="user-avatar-btn" onClick={onOpenProfile} title={user.name}>
                        <span className="user-avatar-emoji">{user.avatar}</span>
                    </button>
                )}
            </div>

            {/* Panel Toggle */}
            <div className="panel-toggle">
                <button
                    className={`toggle-btn ${activePanel === 'explorer' ? 'active' : ''}`}
                    onClick={() => onPanelChange('explorer')}
                    title="File Explorer"
                >
                    <FiFolder size={16} />
                    <span>Explorer</span>
                </button>
                <button
                    className={`toggle-btn ${activePanel === 'editor' ? 'active' : ''}`}
                    onClick={() => onPanelChange('editor')}
                    title="Editor Settings"
                >
                    <FiEdit size={16} />
                    <span>Editor</span>
                </button>
            </div>

            <div className="sidebar-divider" />

            {activePanel === 'editor' && (
                <>
                    {/* Language Selector */}
                    <div className="sidebar-section">
                        <label className="sidebar-label"><FiCode size={13} /> Language</label>
                        <div className="lang-dropdown" onClick={() => setLangOpen(o => !o)}>
                            <span>{selected?.label}</span>
                            <FiChevronDown className={`chevron ${langOpen ? 'open' : ''}`} />
                            {langOpen && (
                                <ul className="lang-list">
                                    {LANGUAGES.map(l => (
                                        <li
                                            key={l.value}
                                            className={`lang-item ${l.value === language ? 'active' : ''}`}
                                            onClick={() => { onLanguageChange(l.value); setLangOpen(false); }}
                                        >
                                            {l.label}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>

                    <div className="sidebar-divider" />

                    {/* Font Size (read-only indicator, full control in settings) */}
                    <div className="sidebar-section">
                        <label className="sidebar-label">Font Size: {fontSize}px</label>
                        <p className="sidebar-hint">Full editor config in <button className="inline-link" onClick={onOpenSettings}>⚙️ Settings</button></p>
                    </div>
                </>
            )}

            {activePanel === 'explorer' && (
                <div className="sidebar-section">
                    <label className="sidebar-label">
                        <FiFolder size={13} /> Open a folder to browse files
                    </label>
                    <p className="sidebar-hint">
                        Click the <strong>📂</strong> button in the file explorer to open a folder from your computer.
                    </p>
                </div>
            )}

            {/* API Key Status Indicator */}
            <div className="sidebar-divider" />
            <div className="sidebar-section">
                <div className="api-status-row">
                    <span className={`api-status-dot ${apiKey ? 'on' : 'off'}`} />
                    <span className="api-status-label">
                        {apiKey ? 'Gemini API Key Set' : 'No API Key'}
                    </span>
                    <button className="inline-link" onClick={onOpenSettings}>Edit</button>
                </div>
            </div>

            {/* Footer: Settings */}
            <div className="sidebar-footer">
                <p>AI Coding App v1.0.0</p>
                <button className="settings-icon-btn" onClick={onOpenSettings} title="Settings">
                    <FiSettings size={15} />
                </button>
            </div>
        </aside>
    );
}
