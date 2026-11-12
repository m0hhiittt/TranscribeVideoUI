const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://localhost:7041/api").replace(/\/$/, "");

function readSession() {
  try {
    return JSON.parse(localStorage.getItem("verba_session") || "null");
  } catch {
    return null;
  }
}

function saveSession(session) {
  if (session) localStorage.setItem("verba_session", JSON.stringify(session));
  else localStorage.removeItem("verba_session");
}

async function request(path, options = {}) {
  const session = readSession();
  const headers = new Headers(options.headers || {});
  if (session?.token) headers.set("Authorization", `Bearer ${session.token}`);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  // A failed sign-in is not an expired session. Only clear an existing session.
  if (response.status === 401 && session?.token) {
    saveSession(null);
    window.dispatchEvent(new Event("verba:session-expired"));
  }

  if (!response.ok) {
    const message = typeof data === "string" ? data : data?.message || data?.detail || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const auth = {
  login: (payload) => request("/Auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) => request("/Auth/register", { method: "POST", body: JSON.stringify(payload) }),
  googleLogin: (payload) => request("/Auth/google-login", { method: "POST", body: JSON.stringify(payload) }),
  refresh: (refreshToken) => request(`/Auth/refresh-token?refreshToken=${encodeURIComponent(refreshToken)}`, { method: "POST" }),
  revoke: (refreshToken) => request(`/Auth/revoke-token?refreshToken=${encodeURIComponent(refreshToken)}`, { method: "POST" })
};

export const media = {
  uploadVideo: (file, language, signal) => {
    const body = new FormData();
    body.append("VideoFile", file);
    if (language) body.append("Language", language);
    return request("/Video/upload", { method: "POST", body, signal });
  },
  extractAudio: async (file, signal) => {
    const body = new FormData();
    body.append("videoFile", file);
    const response = await fetch(`${API_BASE}/Audio/extract`, {
      method: "POST",
      headers: (() => {
        const h = new Headers();
        const session = readSession();
        if (session?.token) h.set("Authorization", `Bearer ${session.token}`);
        return h;
      })(),
      body,
      signal
    });
    if (!response.ok) throw new Error((await response.text()) || `Audio extraction failed (${response.status})`);
    return response.blob();
  },
  transcribeAudio: (file, language, signal) => {
    const body = new FormData();
    body.append("audioFile", file);
    if (language) body.append("language", language);
    return request("/Transcript/transcribe", { method: "POST", body, signal });
  },
  getTranscript: (videoId) => request(`/Transcript/${videoId}`)
};

export const users = {
  me: (userId) => request(`/User/${userId}`),
  update: (userId, payload) => request(`/User/${userId}`, { method: "PUT", body: JSON.stringify(payload) })
};

export { readSession, saveSession, API_BASE };
