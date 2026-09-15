import React from "react";
import { History, WandSparkles } from "lucide-react";
const items = [{ id: "workspace", label: "Workspace", icon: WandSparkles }, { id: "history", label: "History", icon: History }];
export function AppSidebar({ active, setActive, mobileNav, closeMobile }) { return <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}><div className="eyebrow">YOUR WORKSPACE</div><nav>{items.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${active === id ? "active" : ""}`} onClick={() => { setActive(id); closeMobile(); }}><Icon size={17} />{label}</button>)}</nav></aside>; }
