import axios from 'axios';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// ── Check if local backend is reachable ────────────────────────────────
let backendAvailable = null; // null = not checked yet
async function checkBackend() {
  if (backendAvailable !== null) return backendAvailable;
  try {
    await axios.get(`${BACKEND_URL}/health`, { timeout: 2000 });
    backendAvailable = true;
  } catch {
    backendAvailable = false;
  }
  return backendAvailable;
}
// Re-check every 30 seconds in case backend starts/stops
setInterval(() => { backendAvailable = null; }, 30000);

// ── In-browser JavaScript execution ───────────────────────────────────
function runJavaScriptInBrowser(code) {
  const logs = [];
  const orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  ['log', 'error', 'warn', 'info'].forEach(m => {
    console[m] = (...args) => logs.push(
      args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ')
    );
  });
  let errorOutput = '';
  try {
    // eslint-disable-next-line no-eval
    const result = eval(code);
    if (result !== undefined && !logs.length) logs.push(String(result));
  } catch (e) {
    errorOutput = `${e.name}: ${e.message}`;
  } finally {
    Object.assign(console, orig);
  }
  return { output: logs.join('\n'), error: errorOutput };
}

// ── Skulpt: Python-in-browser fallback ────────────────────────────────
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function runPythonInBrowser(code) {
  if (!window.Sk) {
    await loadScript('https://skulpt.org/js/skulpt.min.js');
    await loadScript('https://skulpt.org/js/skulpt-stdlib.js');
  }
  return new Promise((resolve) => {
    const output = [];
    window.Sk.configure({ output: t => output.push(t), __future__: window.Sk.python3 });
    window.Sk.misceval.asyncToPromise(
      () => window.Sk.importMainWithBody('<stdin>', false, code, true)
    )
      .then(() => resolve({ output: output.join(''), error: '' }))
      .catch(e => resolve({ output: output.join(''), error: String(e) }));
  });
}

// ── Piston API fallback (for non-Python/JS) ───────────────────────────
const PISTON_LANG = {
  typescript: { language: 'typescript', version: '5.0.3' },
  cpp: { language: 'c++', version: '10.2.0' },
  c: { language: 'c', version: '10.2.0' },
  java: { language: 'java', version: '15.0.2' },
  go: { language: 'go', version: '1.16.2' },
  rust: { language: 'rust', version: '1.50.0' },
  ruby: { language: 'ruby', version: '3.0.1' },
  php: { language: 'php', version: '8.2.3' },
  kotlin: { language: 'kotlin', version: '1.8.20' },
  bash: { language: 'bash', version: '5.2.0' },
  shell: { language: 'bash', version: '5.2.0' },
};

const PISTON_URL = import.meta.env.DEV
  ? '/piston-api/execute'
  : 'https://emkc.org/api/v2/piston/execute';

async function runViaPiston(code, language) {
  const lang = PISTON_LANG[language];
  if (!lang) return { output: '', error: `Language "${language}" needs the local backend to run.\n\nStart it with: cd backend && uvicorn main:app --reload` };
  try {
    const res = await axios.post(PISTON_URL, {
      language: lang.language,
      version: lang.version,
      files: [{ name: 'main', content: code }],
    }, { timeout: 30000 });
    const run = res.data?.run || {};
    return {
      output: run.stdout || '',
      error: run.stderr || (run.code !== 0 ? `Process exited with code ${run.code}` : ''),
    };
  } catch {
    return { output: '', error: `Could not run via cloud API. Start the local backend:\n\ncd backend\npip install -r requirements.txt\nuvicorn main:app --reload` };
  }
}

/**
 * Execute code:
 * 1. Try local backend (localhost:8000) if available
 * 2. JavaScript → browser eval
 * 3. Python → Skulpt (in-browser)
 * 4. Others → Piston API
 */
export const executeCode = async (code, language) => {
  // Try local backend first (most powerful — supports all languages)
  const hasBackend = await checkBackend();
  if (hasBackend) {
    try {
      const res = await axios.post(`${BACKEND_URL}/api/execute`, { code, language }, { timeout: 35000 });
      return { output: res.data.output || '', error: res.data.error || '' };
    } catch (err) {
      // Backend failed mid-request, fall through to browser fallbacks
      console.warn('Backend request failed, using fallback:', err.message);
    }
  }

  // Browser fallbacks
  if (language === 'javascript') return runJavaScriptInBrowser(code);
  if (language === 'python') return runPythonInBrowser(code);
  return runViaPiston(code, language);
};

export default axios.create({
  baseURL: BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});
