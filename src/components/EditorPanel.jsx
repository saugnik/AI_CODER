import Editor from '@monaco-editor/react';
import { useTheme } from '../context/ThemeContext';
import { FiCopy, FiCheck, FiPlay, FiLoader, FiFile } from 'react-icons/fi';
import { useState } from 'react';

export default function EditorPanel({ code, onChange, language, fontSize, onRun, isRunning, fileName }) {
    const { theme } = useTheme();
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="editor-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                    <span className="header-label">{fileName ? <><FiFile size={12} /> {fileName}</> : 'Editor'}</span>
                    <span className="lang-badge">{language}</span>
                </div>
                <div className="panel-actions">
                    <button className="icon-btn" onClick={handleCopy} title="Copy code">
                        {copied ? <FiCheck size={15} color="#4ade80" /> : <FiCopy size={15} />}
                        <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button
                        className={`run-btn ${isRunning ? 'running' : ''}`}
                        onClick={onRun}
                        disabled={isRunning}
                        title="Run code"
                    >
                        {isRunning
                            ? <><FiLoader size={15} className="spin" /> Running...</>
                            : <><FiPlay size={15} /> Run</>
                        }
                    </button>
                </div>
            </div>

            <div className="editor-wrapper">
                <Editor
                    height="100%"
                    language={language}
                    value={code}
                    onChange={val => onChange(val || '')}
                    theme={theme === 'dark' ? 'vs-dark' : 'light'}
                    options={{
                        fontSize,
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        minimap: { enabled: false },
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                        lineNumbers: 'on',
                        renderWhitespace: 'selection',
                        smoothScrolling: true,
                        cursorBlinking: 'smooth',
                        cursorSmoothCaretAnimation: 'on',
                        padding: { top: 16, bottom: 16 },
                        automaticLayout: true,
                    }}
                />
            </div>
        </div>
    );
}
