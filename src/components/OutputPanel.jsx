import { FiTerminal, FiAlertCircle, FiCheckCircle, FiX } from 'react-icons/fi';

export default function OutputPanel({ output, error, onClear }) {
    const hasContent = output || error;

    return (
        <div className="output-panel">
            <div className="panel-header">
                <div className="panel-title">
                    <FiTerminal size={14} />
                    <span className="header-label">Output</span>
                    {output && <span className="status-badge success"><FiCheckCircle size={11} /> Success</span>}
                    {error && <span className="status-badge error"><FiAlertCircle size={11} /> Error</span>}
                </div>
                {hasContent && (
                    <button className="icon-btn" onClick={onClear} title="Clear output">
                        <FiX size={14} />
                    </button>
                )}
            </div>

            <div className="output-content">
                {!hasContent && (
                    <div className="output-empty">
                        <FiTerminal size={28} opacity={0.3} />
                        <p>Click <strong>Run</strong> to execute your code</p>
                    </div>
                )}
                {output && (
                    <pre className="output-text success">{output}</pre>
                )}
                {error && (
                    <pre className="output-text error">{error}</pre>
                )}
            </div>
        </div>
    );
}
