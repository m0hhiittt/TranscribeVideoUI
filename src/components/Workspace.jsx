import React, { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Clipboard, Download, LoaderCircle, Mic2, Play, Zap } from "lucide-react";
import { modes } from "../data/modes";
import { Dropzone } from "./Dropzone";
import { ProcessingState } from "./ProcessingState";
import { ResultPanel } from "./ResultPanel";

export function Workspace({ mode, setMode, file, setFile, result, jobState, notice, session, onStart, onRemoveFile }) {
  const subtitle = useMemo(() => mode.id === "video-transcript"
    ? "Drop a video. We’ll turn speech into a readable transcript."
    : mode.id === "video-audio"
      ? "Extract a clean WAV track from your video in one step."
      : "Upload audio and get searchable text with timing metadata.", [mode]);

  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <section className="hero-copy"><div className="hero-kicker"><Zap size={14} /> media intelligence studio</div><h1>Turn moments into<br /><em>meaning.</em></h1><p>{subtitle}</p></section>
    <section className="mode-grid">{modes.map((item) => {
      const Icon = item.icon;
      return <button key={item.id} className={`mode-card ${mode.id === item.id ? "selected" : ""}`} onClick={() => setMode(item)}>
        <span className="mode-icon"><Icon size={20} /></span><span className="mode-text"><strong>{item.label}</strong><small>{item.helper}</small></span><ChevronDown size={16} className="mode-arrow" />
      </button>;
    })}</section>
    <section className="workspace-card">
      <div className="workspace-head"><div><span className="section-label">INPUT</span><h2>{mode.label}</h2></div></div>
      <Dropzone file={file} setFile={setFile} mode={mode} onRemove={onRemoveFile} />
      <AnimatePresence mode="wait">
        {jobState === "processing" && <ProcessingState key="processing" mode={mode} />}
        {jobState === "complete" && <ResultPanel key="complete" mode={mode} result={result} />}
        {jobState === "error" && <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-error"><div><strong>Processing failed</strong><span>{notice?.text || "The API could not complete this file."}</span></div></motion.div>}
      </AnimatePresence>
      <div className="workspace-foot"><div className="privacy-note"><Check size={15} /><span>Files are sent directly to <strong>your configured API</strong>.</span></div><button className="primary-cta" disabled={!file || jobState === "processing"} onClick={onStart}>{jobState === "processing" ? <><LoaderCircle className="spin" size={17} /> Processing</> : <><Play size={17} fill="currentColor" /> {session ? "Run transformation" : "Continue with sign in"}</>}</button></div>
    </section>
    <section className="capability-row"><div><Mic2 size={18} /><span><strong>Confidence</strong><small>Returned with transcripts.</small></span></div><div><Download size={18} /><span><strong>Export-ready</strong><small>Download extracted audio.</small></span></div><div><Clipboard size={18} /><span><strong>Copy text</strong><small>Move transcripts into your workflow.</small></span></div></section>
  </motion.div>;
}
