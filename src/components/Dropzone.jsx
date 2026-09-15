import React, { useRef } from "react";
import { FileAudio, FileVideo, Upload, X } from "lucide-react";
import { formatBytes } from "../utils/format";

export function Dropzone({ file, setFile, mode, onRemove }) {
  const ref = useRef(null);
  const audio = mode.id === "audio-transcript";
  const pick = (event) => {
    const next = event.target.files?.[0];
    if (next) setFile(next);
  };
  const drop = (event) => {
    event.preventDefault();
    const next = event.dataTransfer.files?.[0];
    if (next) setFile(next);
  };
  const remove = () => {
    ref.current.value = "";
    onRemove ? onRemove() : setFile(null);
  };

  return <div className={`dropzone ${file ? "has-file" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={drop}>
    <input ref={ref} type="file" hidden accept={mode.accepts.join(",")} onChange={pick} />
    {file ? <div className="file-summary">
      <div className="file-badge">{audio ? <FileAudio size={21} /> : <FileVideo size={21} />}</div>
      <div className="file-meta"><strong>{file.name}</strong><span>{formatBytes(file.size)} · ready to transform</span></div>
      <button className="ghost-icon" onClick={remove} aria-label="Remove file"><X size={16} /></button>
    </div> : <div className="drop-content">
      <div className="upload-orb"><Upload size={23} /></div>
      <strong>Drop {audio ? "an audio file" : "a video file"} here</strong>
      <span>or <button onClick={() => ref.current?.click()}>browse your computer</button></span>
      <small>Large files supported by your API · max 2 GB on video endpoints</small>
    </div>}
  </div>;
}
