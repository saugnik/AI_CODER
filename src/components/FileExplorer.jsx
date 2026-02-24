import { useState, useEffect } from 'react';
import { FiFolderPlus, FiFolder, FiFile, FiChevronRight, FiChevronDown, FiX } from 'react-icons/fi';

// Detect if running inside Electron
const isElectron = typeof window !== 'undefined' && !!window.electronAPI;

// Map file extensions to Monaco language IDs
const EXT_TO_LANG = {
    js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    py: 'python', cpp: 'cpp', c: 'c', java: 'java', go: 'go', rs: 'rust',
    php: 'php', rb: 'ruby', swift: 'swift', kt: 'kotlin',
    html: 'html', css: 'css', scss: 'css', json: 'json', sql: 'sql',
    sh: 'shell', bash: 'shell', md: 'markdown', yml: 'yaml', yaml: 'yaml',
    txt: 'plaintext', xml: 'xml',
};

function getLanguageFromFilename(name) {
    const ext = name.split('.').pop()?.toLowerCase();
    return EXT_TO_LANG[ext] || 'plaintext';
}

// ── File Node (works for both Electron and browser trees) ──────────────
function FileNode({ node, depth = 0, onFileClick }) {
    const [expanded, setExpanded] = useState(depth < 2);
    const isDir = node.kind === 'directory';

    return (
        <div>
            <div
                className={`file-tree-item ${isDir ? 'dir' : 'file'}`}
                style={{ paddingLeft: `${10 + depth * 14}px` }}
                onClick={() => isDir ? setExpanded(e => !e) : onFileClick(node)}
                title={node.name}
            >
                {isDir ? (
                    <>
                        <span className="tree-arrow">{expanded ? <FiChevronDown size={11} /> : <FiChevronRight size={11} />}</span>
                        <FiFolder size={13} className="tree-icon dir-icon" />
                    </>
                ) : (
                    <>
                        <span className="tree-arrow" />
                        <FiFile size={13} className="tree-icon file-icon" />
                    </>
                )}
                <span className="tree-name">{node.name}</span>
            </div>
            {isDir && expanded && node.children?.map((child, i) => (
                <FileNode key={i} node={child} depth={depth + 1} onFileClick={onFileClick} />
            ))}
        </div>
    );
}

// ── Browser: read directory using File System Access API ───────────────
async function readBrowserDirectoryTree(dirHandle, depth = 0) {
    if (depth > 5) return [];
    const children = [];
    for await (const [name, handle] of dirHandle.entries()) {
        if (name.startsWith('.')) continue;
        if (handle.kind === 'directory') {
            const subChildren = await readBrowserDirectoryTree(handle, depth + 1);
            children.push({ name, kind: 'directory', handle, children: subChildren });
        } else {
            children.push({ name, kind: 'file', handle });
        }
    }
    children.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
        return a.name.localeCompare(b.name);
    });
    return children;
}

// ── Electron: read directory via IPC ──────────────────────────────────
async function readElectronDirectoryTree(dirPath, depth = 0) {
    if (depth > 5) return [];
    const entries = await window.electronAPI.readDir(dirPath);
    if (entries?.error) return [];
    const children = [];
    for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        if (entry.isDirectory) {
            const subChildren = await readElectronDirectoryTree(entry.path, depth + 1);
            children.push({ name: entry.name, kind: 'directory', path: entry.path, children: subChildren });
        } else {
            children.push({ name: entry.name, kind: 'file', path: entry.path });
        }
    }
    children.sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
        return a.name.localeCompare(b.name);
    });
    return children;
}

// ── Main Component ─────────────────────────────────────────────────────
export default function FileExplorer({ onFileOpen }) {
    const [tree, setTree] = useState(null);
    const [rootName, setRootName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Listen for "Open Folder" triggered from Electron menu
    useEffect(() => {
        if (isElectron) {
            window.electronAPI.onMenuOpenFolder((folderPath) => {
                openElectronFolder(folderPath);
            });
        }
    }, []);

    const openElectronFolder = async (folderPath) => {
        setLoading(true);
        setError('');
        try {
            const name = folderPath.split(/[\\/]/).pop();
            setRootName(name);
            const children = await readElectronDirectoryTree(folderPath);
            setTree({ name, kind: 'directory', path: folderPath, children });
        } catch (e) {
            setError('Could not read folder: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    const openFolder = async () => {
        if (isElectron) {
            // Use native OS dialog
            const folderPath = await window.electronAPI.openFolder();
            if (!folderPath) return;
            await openElectronFolder(folderPath);
        } else {
            // Browser fallback: File System Access API
            if (!window.showDirectoryPicker) {
                setError('Your browser does not support folder picker. Please use Chrome or Edge.');
                return;
            }
            try {
                setLoading(true);
                setError('');
                const dirHandle = await window.showDirectoryPicker();
                setRootName(dirHandle.name);
                const children = await readBrowserDirectoryTree(dirHandle);
                setTree({ name: dirHandle.name, kind: 'directory', handle: dirHandle, children });
            } catch (e) {
                if (e.name !== 'AbortError') setError('Could not open folder.');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleFileClick = async (node) => {
        try {
            if (isElectron) {
                // Electron: read via IPC
                const result = await window.electronAPI.readFile(node.path);
                if (result.error) { setError(`Cannot read file: ${node.name}`); return; }
                onFileOpen({ name: node.name, content: result.content, language: getLanguageFromFilename(node.name) });
            } else {
                // Browser: read via File System Access API
                const file = await node.handle.getFile();
                const content = await file.text();
                onFileOpen({ name: node.name, content, language: getLanguageFromFilename(node.name) });
            }
        } catch {
            setError(`Cannot read file: ${node.name}`);
        }
    };

    return (
        <div className="file-explorer">
            <div className="explorer-header">
                <span className="explorer-title">EXPLORER</span>
                <button className="icon-btn explorer-open-btn" onClick={openFolder} title="Open Folder">
                    <FiFolderPlus size={14} />
                </button>
            </div>

            {error && (
                <div className="explorer-error">
                    <span>{error}</span>
                    <FiX size={12} onClick={() => setError('')} style={{ cursor: 'pointer' }} />
                </div>
            )}

            {loading && <div className="explorer-loading">Reading folder...</div>}

            {!tree && !loading && (
                <div className="explorer-empty" onClick={openFolder}>
                    <FiFolderPlus size={28} opacity={0.3} />
                    <p>Open a Folder</p>
                    <span>{isElectron ? 'Click to use native file dialog' : 'Click to browse your files'}</span>
                </div>
            )}

            {tree && (
                <div className="file-tree">
                    <div className="tree-root">
                        <FiFolder size={13} className="tree-icon dir-icon" />
                        <span className="tree-root-name">{rootName.toUpperCase()}</span>
                    </div>
                    {tree.children?.map((node, i) => (
                        <FileNode key={i} node={node} depth={0} onFileClick={handleFileClick} />
                    ))}
                </div>
            )}
        </div>
    );
}
