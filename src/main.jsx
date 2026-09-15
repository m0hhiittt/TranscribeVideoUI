import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion } from "framer-motion";
import { AudioLines, LogIn, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { auth, media, readSession, saveSession } from "./api";
import { modes } from "./data/modes";
import { AppSidebar } from "./components/AppSidebar";
import { AuthModal } from "./components/AuthModal";
import { HistoryPanel } from "./components/HistoryPanel";
import { Workspace } from "./components/Workspace";
import "./styles.css";

const HISTORY_KEY = "verba_history";
const THEME_KEY = "verba_theme";
const initialByMode = (value) => Object.fromEntries(modes.map(({ id }) => [id, value]));

function App() {
  const activeJobsRef = useRef(new Map());
  const [session, setSession] = useState(readSession());
  const [active, setActive] = useState("workspace");
  const [mode, setMode] = useState(modes[0]);
  const [files, setFiles] = useState(() => initialByMode(null));
  const [results, setResults] = useState(() => initialByMode(null));
  const [jobStates, setJobStates] = useState(() => initialByMode("idle"));
  const [authOpen, setAuthOpen] = useState(false);
  const [authAfterUpload, setAuthAfterUpload] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState(null);
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "dark");
  const file = files[mode.id];
  const result = results[mode.id];
  const jobState = jobStates[mode.id];

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem(THEME_KEY, theme); }, [theme]);
  useEffect(() => { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20))); }, [history]);
  useEffect(() => {
    const onExpired = () => { setSession(null); setAuthOpen(true); setNotice({ type: "info", text: "Your session expired. Sign in again to continue." }); };
    window.addEventListener("verba:session-expired", onExpired);
    return () => window.removeEventListener("verba:session-expired", onExpired);
  }, []);
  useEffect(() => () => activeJobsRef.current.forEach(({ controller }) => controller.abort()), []);

  const updateModeValue = (setter, modeId, value) => setter((items) => ({ ...items, [modeId]: typeof value === "function" ? value(items[modeId]) : value }));
  const setFile = (value) => updateModeValue(setFiles, mode.id, value);

  function resetWorkspace(modeId = mode.id) {
    activeJobsRef.current.get(modeId)?.controller.abort();
    activeJobsRef.current.delete(modeId);
    updateModeValue(setFiles, modeId, null);
    updateModeValue(setResults, modeId, null);
    updateModeValue(setJobStates, modeId, "idle");
    setNotice(null);
  }

  async function startJob(sessionOverride = session) {
    const selectedMode = mode.id;
    const selectedFile = files[selectedMode];
    if (!selectedFile) return setNotice({ type: "error", text: "Choose a file first." });
    if (!sessionOverride) { setAuthAfterUpload(true); setAuthOpen(true); return; }

    activeJobsRef.current.get(selectedMode)?.controller.abort();
    const controller = new AbortController();
    const job = { id: crypto.randomUUID(), controller };
    activeJobsRef.current.set(selectedMode, job);
    setNotice(null);
    updateModeValue(setJobStates, selectedMode, "processing");
    updateModeValue(setResults, selectedMode, null);

    try {
      const output = selectedMode === "video-transcript"
        ? await media.uploadVideo(selectedFile, "en", controller.signal)
        : selectedMode === "video-audio"
          ? await media.extractAudio(selectedFile, controller.signal)
          : await media.transcribeAudio(selectedFile, "en", controller.signal);
      if (activeJobsRef.current.get(selectedMode)?.id !== job.id || controller.signal.aborted) return;
      updateModeValue(setResults, selectedMode, output);
      updateModeValue(setJobStates, selectedMode, "complete");
      const transcript = output?.transcript?.transcriptText || output?.transcriptText || "";
      setHistory((items) => [{ id: crypto.randomUUID(), name: selectedFile.name, mode: selectedMode, status: "Completed", createdAt: new Date().toISOString(), transcript }, ...items]);
    } catch (error) {
      if (error.name === "AbortError" || controller.signal.aborted || activeJobsRef.current.get(selectedMode)?.id !== job.id) return;
      updateModeValue(setJobStates, selectedMode, "error");
      setNotice({ type: "error", text: error.message || "Something went wrong." });
    } finally {
      if (activeJobsRef.current.get(selectedMode)?.id === job.id) activeJobsRef.current.delete(selectedMode);
    }
  }

  function onAuthSuccess(data) {
    const next = { userId: data?.userId, fullName: data?.fullName, email: data?.email, token: data?.token, expiresAt: data?.expiresAt, refreshToken: data?.refreshToken };
    saveSession(next); setSession(next); setAuthOpen(false);
    setNotice({ type: "success", text: `Welcome${data?.fullName ? `, ${data.fullName.split(" ")[0]}` : " back"}.` });
    if (authAfterUpload) { setAuthAfterUpload(false); setTimeout(() => startJob(next), 50); }
  }

  async function logout() {
    try { if (session?.refreshToken) await auth.revoke(session.refreshToken); } catch { /* Local logout still succeeds. */ }
    saveSession(null); setSession(null);
  }

  function selectHistory(item) {
    const itemMode = modes.find((itemMode) => itemMode.id === item.mode) || modes[0];
    setMode(itemMode);
    updateModeValue(setResults, itemMode.id, item.transcript ? { transcriptText: item.transcript } : null);
    updateModeValue(setJobStates, itemMode.id, item.transcript ? "complete" : "idle");
    setActive("workspace");
    setNotice({ type: "info", text: item.transcript ? "Saved transcript restored." : "Audio downloads are not stored in browser history." });
  }

  return <div className="app-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="topbar">
      <button className="mobile-menu" onClick={() => setMobileNav((value) => !value)} aria-label="Menu"><Menu size={20} /></button>
      <div className="brand"><div className="brand-mark"><AudioLines size={19} /></div><span>verba<span className="brand-dot">.</span></span></div>
      <div className="top-actions"><button className="theme-button" onClick={() => setTheme((value) => value === "dark" ? "light" : "dark")} aria-label="Change theme">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>{session ? <button className="user-pill" onClick={logout}><span className="avatar">{(session.fullName || session.email || "U")[0].toUpperCase()}</span><span>{session.fullName || session.email}</span><LogOut size={15} /></button> : <button className="login-button" onClick={() => { setAuthAfterUpload(false); setAuthOpen(true); }}><LogIn size={16} /> Sign in</button>}</div>
    </header>
    <AppSidebar active={active} setActive={setActive} mobileNav={mobileNav} closeMobile={() => setMobileNav(false)} />
    <main className="main-content"><AnimatePresence mode="wait">
      {active === "workspace" ? <Workspace key="workspace" mode={mode} setMode={setMode} file={file} setFile={setFile} result={result} jobState={jobState} notice={notice} session={session} onStart={startJob} onRemoveFile={() => resetWorkspace(mode.id)} /> : <HistoryPanel key="history" history={history} onSelect={selectHistory} onClear={() => setHistory([])} />}
    </AnimatePresence></main>
    <AnimatePresence>{notice && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className={`toast ${notice.type}`}><span>{notice.text}</span><button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={14} /></button></motion.div>}</AnimatePresence>
    <AnimatePresence>{authOpen && <AuthModal onClose={() => setAuthOpen(false)} onSuccess={onAuthSuccess} />}</AnimatePresence>
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
