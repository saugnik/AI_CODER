import axios from 'axios';

// Change this to your backend URL when ready
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

/**
 * Send code + message to AI backend
 * POST /api/chat
 * Body: { code, message, language }
 * Response: { reply: string }
 */
export const sendChatMessage = async (code, message, language) => {
  const res = await apiClient.post('/api/chat', { code, message, language });
  return res.data;
};

/**
 * Execute code via backend
 * POST /api/execute
 * Body: { code, language }
 * Response: { output: string, error: string }
 */
export const executeCode = async (code, language) => {
  const res = await apiClient.post('/api/execute', { code, language });
  return res.data;
};

export default apiClient;
