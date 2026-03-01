import { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import FileExplorer from './components/FileExplorer';
import EditorPanel from './components/EditorPanel';
import ChatPanel from './components/ChatPanel';
import OutputPanel from './components/OutputPanel';
import LoginModal from './components/LoginModal';
import ProfileModal from './components/ProfileModal';
import SettingsModal from './components/SettingsModal';
import { getAppSettings } from './utils/settings';

import { executeCode } from './api/client';
import './App.css';

const DEFAULT_CODE = {
  python: `# Welcome to AI Coder! 🚀\ndef greet(name):\n    return f"Hello, {name}! Let's build something amazing."\n\nresult = greet("World")\nprint(result)\n`,
  javascript: `// Welcome to AI Coder! 🚀\nfunction greet(name) {\n  return \`Hello, \${name}! Let's build something amazing.\`;\n}\n\nconst result = greet("World");\nconsole.log(result);\n`,
  typescript: `// Welcome to AI Coder! 🚀\nfunction greet(name: string): string {\n  return \`Hello, \${name}! Let's build something amazing.\`;\n}\n\nconst result = greet("World");\nconsole.log(result);\n`,
  cpp: `// Welcome to AI Coder! 🚀\n#include <iostream>\n#include <string>\n\nstd::string greet(const std::string& name) {\n    return "Hello, " + name + "! Let's build something amazing.";\n}\n\nint main() {\n    std::cout << greet("World") << std::endl;\n    return 0;\n}\n`,
  java: `// Welcome to AI Coder! 🚀\npublic class Main {\n    public static String greet(String name) {\n        return "Hello, " + name + "! Let's build something amazing.";\n    }\n    public static void main(String[] args) {\n        System.out.println(greet("World"));\n    }\n}\n`,
};

function AppInner() {
  const { user, loading } = useAuth();

  const [appSettings, setAppSettings] = useState(() => getAppSettings());
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(DEFAULT_CODE['python']);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [activeFileName, setActiveFileName] = useState(null);
  const [activePanel, setActivePanel] = useState('explorer');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || appSettings.apiKey || '');
  const [groqApiKey, setGroqApiKey] = useState(() =>
    localStorage.getItem('groq_api_key') || import.meta.env.VITE_GROQ_API_KEY || appSettings.groqApiKey || ''
  );

  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const handleApiKeyChange = (key) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
  };

  const handleGroqKeyChange = (key) => {
    setGroqApiKey(key);
    localStorage.setItem('groq_api_key', key);
  };

  const handleSettingsChange = (newSettings) => {
    setAppSettings(prev => ({ ...prev, ...newSettings }));
    if (newSettings.apiKey !== undefined) handleApiKeyChange(newSettings.apiKey);
    if (newSettings.groqApiKey !== undefined) handleGroqKeyChange(newSettings.groqApiKey);
  };

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    if (!activeFileName) {
      setCode(DEFAULT_CODE[lang] || `// Start coding in ${lang}...\n`);
    }
    setOutput('');
    setError('');
  };

  const handleFileOpen = ({ name, content, language: lang }) => {
    setCode(content);
    setLanguage(lang);
    setActiveFileName(name);
    setOutput('');
    setError('');
    setActivePanel('editor');
  };

  const handleRun = async () => {
    if (!code.trim()) return;
    setIsRunning(true);
    setOutput('');
    setError('');
    try {
      const res = await executeCode(code, language);
      setOutput(res.output || '');
      setError(res.error || '');
    } catch (err) {
      setError(`⚠️ Could not run code: ${err.message || 'Network error. Please check your connection.'}`);
    } finally {
      setIsRunning(false);
    }
  };


  // Show splash while Firebase restores session
  if (loading) {
    return (
      <div className="firebase-loading">
        <div className="firebase-loading-icon">🤖</div>
        <div className="firebase-loading-text">AI Coder</div>
        <div className="firebase-loading-dots"><span /><span /><span /></div>
      </div>
    );
  }

  // Show login if not authenticated
  if (!user) return <LoginModal />;


  return (
    <div className="app-layout">
      <Sidebar
        language={language}
        onLanguageChange={handleLanguageChange}
        fontSize={appSettings.fontSize}
        apiKey={apiKey}
        activePanel={activePanel}
        onPanelChange={setActivePanel}
        onOpenProfile={() => setShowProfile(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <FileExplorer onFileOpen={handleFileOpen} />

      <main className="main-area">
        <div className="editor-chat-row">
          <EditorPanel
            code={code}
            onChange={setCode}
            language={language}
            fontSize={appSettings.fontSize}
            onRun={handleRun}
            isRunning={isRunning}
            fileName={activeFileName}
          />
          <ChatPanel
            code={code}
            language={language}
            apiKey={apiKey}
            groqApiKey={groqApiKey}
            aiModel={appSettings.aiModel}
            aiTemp={appSettings.aiTemp}
            aiProvider={appSettings.aiProvider || 'gemini'}
            ollamaModel={appSettings.ollamaModel || 'llama3.2'}
          />
        </div>

        <OutputPanel
          output={output}
          error={error}
          onClear={() => { setOutput(''); setError(''); }}
        />
      </main>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onSettingsChange={handleSettingsChange}
          onOpenProfile={() => { setShowSettings(false); setShowProfile(true); }}
          apiKey={apiKey}
          onApiKeyChange={handleApiKeyChange}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
