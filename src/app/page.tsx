"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { toast } from "sonner";

type Message = {
  role: "user" | "bot";
  content: string;
  sources?: string[];
  time?: string;
};

type UploadedFile = {
  name: string;
  status: "uploading" | "done" | "error";
  chunks?: number;
};

function generateSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatContent(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code style="background:rgba(0,212,255,0.1);color:#00d4ff;padding:2px 7px;border-radius:3px;font-family:monospace;font-size:0.85em;border:1px solid rgba(0,212,255,0.2)">$1</code>')
    .replace(/\n/g, "<br/>");
}

const CYAN = "#00d4ff";
const LIME = "#aaff00";
const BG = "#06080f";
const PANEL = "#0a0d16";
const BORDER = "rgba(0,212,255,0.18)";
const BORDER_BRIGHT = "rgba(0,212,255,0.5)";

export default function Home() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", content: "SYSTEM ONLINE — Upload your intelligence files from the left panel. I will analyze and respond to any queries.", time: getTime() },
  ]);
  const [query, setQuery] = useState("");
  const [chatting, setChatting] = useState(false);
  const [tick, setTick] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasDocuments = uploadedFiles.some((f) => f.status === "done");

  useEffect(() => { setSessionId(generateSessionId()); }, []);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, chatting]);
  useEffect(() => {
    if (!chatting) return;
    const id = setInterval(() => setTick(t => !t), 500);
    return () => clearInterval(id);
  }, [chatting]);

  const handleFilesSelected = useCallback(async (files: FileList) => {
    if (!sessionId) return;
    const ACCEPTED = ["application/pdf", "text/plain", "text/csv"];
    const pdfs = Array.from(files).filter((f) => ACCEPTED.includes(f.type));
    if (pdfs.length === 0) { toast.error("Only PDF, TXT, and CSV files are supported."); return; }
    for (const file of pdfs) {
      setUploadedFiles((prev) => [...prev, { name: file.name, status: "uploading" }]);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("sessionId", sessionId);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setUploadedFiles((prev) =>
          prev.map((f) => f.name === file.name && f.status === "uploading" ? { ...f, status: "done", chunks: data.chunksCount } : f)
        );
        toast.success(`"${file.name}" indexed!`);
      } catch (err: any) {
        setUploadedFiles((prev) =>
          prev.map((f) => f.name === file.name && f.status === "uploading" ? { ...f, status: "error" } : f)
        );
        toast.error(`Failed: ${err.message}`);
      }
    }
  }, [sessionId]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) handleFilesSelected(e.dataTransfer.files);
  }, [handleFilesSelected]);

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || chatting || !sessionId) return;
    const userMsg = query.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMsg, time: getTime() }]);
    setQuery("");
    setChatting(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMsg, sessionId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setMessages((prev) => [...prev, { role: "bot", content: data.answer, sources: data.sources ?? [], time: getTime() }]);
    } catch (err: any) {
      toast.error(err.message);
      setMessages((prev) => [...prev, { role: "bot", content: "TRANSMISSION FAILED — Please retry.", time: getTime() }]);
    } finally {
      setChatting(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  return (
    <div style={{ height: "100vh", display: "flex", background: BG, color: "#c9d4e8", fontFamily: "'Inter', sans-serif", overflow: "hidden", position: "relative" }}>

      {/* Scanline overlay */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,212,255,0.012) 2px, rgba(0,212,255,0.012) 4px)", pointerEvents: "none", zIndex: 10 }} />

      {/* Sidebar */}
      <div style={{ width: "270px", flexShrink: 0, background: PANEL, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: `linear-gradient(90deg, transparent, ${CYAN}, transparent)` }} />

        {/* Logo */}
        <div style={{ padding: "18px 18px 14px", borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "34px", height: "34px", clipPath: "polygon(10% 0%, 90% 0%, 100% 10%, 100% 90%, 90% 100%, 10% 100%, 0% 90%, 0% 10%)", background: `linear-gradient(135deg, ${CYAN}33, ${CYAN}11)`, border: `1px solid ${CYAN}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px" }}>📡</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "14px", color: CYAN, letterSpacing: "2px", textShadow: `0 0 12px ${CYAN}88` }}>NOTEBOOKLM</div>
              <div style={{ fontSize: "10px", color: "#334155", letterSpacing: "1px", textTransform: "uppercase" }}>RAG Intelligence</div>
            </div>
          </div>
        </div>

        {/* Upload Zone */}
        <div style={{ padding: "14px" }}>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            style={{ border: `1.5px dashed ${BORDER_BRIGHT}`, borderRadius: "4px", padding: "18px 12px", textAlign: "center", cursor: "pointer", background: `linear-gradient(135deg, rgba(0,212,255,0.03), transparent)`, position: "relative", overflow: "hidden", transition: "all 0.2s" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = `rgba(0,212,255,0.07)`; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 16px ${CYAN}22`; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = `linear-gradient(135deg, rgba(0,212,255,0.03), transparent)`; (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: CYAN, letterSpacing: "2px", marginBottom: "4px" }}>[ + LOAD FILE ]</div>
            <div style={{ fontSize: "10px", color: "#334155", letterSpacing: "1px" }}>PDF · TXT · CSV</div>
          </div>
          <input ref={fileInputRef} type="file" style={{ display: "none" }} accept="application/pdf,text/plain,text/csv" multiple onChange={(e) => e.target.files && handleFilesSelected(e.target.files)} />
        </div>

        {/* Section Label */}
        <div style={{ padding: "0 18px 8px", display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ width: "12px", height: "1px", background: CYAN }} />
          <span style={{ fontSize: "10px", fontWeight: 700, color: "#334155", letterSpacing: "2px", textTransform: "uppercase" }}>Sources · {uploadedFiles.filter(f => f.status === "done").length}</span>
        </div>

        {/* File List */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 12px 16px" }}>
          {uploadedFiles.length === 0 ? (
            <div style={{ padding: "24px 12px", textAlign: "center", fontSize: "11px", color: "#1e293b", letterSpacing: "1px" }}>NO FILES LOADED</div>
          ) : (
            uploadedFiles.map((f) => (
              <div key={f.name} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 10px", borderRadius: "3px", marginBottom: "4px", background: "rgba(255,255,255,0.02)", border: `1px solid ${BORDER}`, position: "relative", overflow: "hidden" }}>
                {f.status === "done" && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "2px", background: LIME, boxShadow: `0 0 6px ${LIME}` }} />}
                {f.status === "uploading" && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "2px", background: CYAN, boxShadow: `0 0 6px ${CYAN}` }} />}
                {f.status === "error" && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "2px", background: "#ff4444" }} />}
                <div style={{ flex: 1, minWidth: 0, paddingLeft: "4px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 500, color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name.replace(".pdf", "")}</div>
                  <div style={{ fontSize: "10px", color: f.status === "done" ? LIME : f.status === "error" ? "#ff4444" : CYAN, marginTop: "1px", letterSpacing: "0.5px" }}>
                    {f.status === "uploading" ? "INDEXING..." : f.status === "done" ? `${f.chunks} CHUNKS` : "FAILED"}
                  </div>
                </div>
                <button onClick={() => setUploadedFiles(p => p.filter(x => x.name !== f.name))} style={{ background: "none", border: "none", color: "#1e293b", cursor: "pointer", fontSize: "16px", lineHeight: 1, padding: "2px" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = "#ff4444")}
                  onMouseLeave={(e) => (e.currentTarget.style.color = "#1e293b")}
                >×</button>
              </div>
            ))
          )}
        </div>

        {sessionId && (
          <div style={{ padding: "8px 18px", borderTop: `1px solid ${BORDER}` }}>
            <div style={{ fontSize: "9px", color: "#1e293b", fontFamily: "monospace", letterSpacing: "1px" }}>SID · {sessionId.slice(-8)}</div>
          </div>
        )}
      </div>

      {/* Main Chat */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: `linear-gradient(90deg, transparent, ${CYAN}, ${LIME}, ${CYAN}, transparent)`, zIndex: 1 }} />

        {/* Header */}
        <div style={{ padding: "13px 28px", borderBottom: `1px solid ${BORDER}`, background: `${PANEL}cc`, backdropFilter: "blur(16px)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: hasDocuments ? LIME : "#1e293b", boxShadow: hasDocuments ? `0 0 10px ${LIME}, 0 0 20px ${LIME}88` : "none" }} />
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0", letterSpacing: "1px" }}>CHAT TERMINAL</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <span style={{ fontSize: "10px", color: "#1e293b", fontFamily: "monospace", letterSpacing: "1px" }}>
              {hasDocuments ? `${uploadedFiles.filter(f => f.status === "done").length} FILE(S) ACTIVE` : "STANDBY"}
            </span>
            <div style={{ padding: "3px 10px", border: `1px solid ${hasDocuments ? LIME : "#1e293b"}`, color: hasDocuments ? LIME : "#1e293b", fontSize: "9px", fontWeight: 700, letterSpacing: "2px", textShadow: hasDocuments ? `0 0 8px ${LIME}` : "none" }}>
              {hasDocuments ? "ONLINE" : "OFFLINE"}
            </div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ display: "flex", gap: "12px", alignItems: "flex-start", flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
              <div style={{ width: "34px", height: "34px", clipPath: "polygon(10% 0%, 90% 0%, 100% 10%, 100% 90%, 90% 100%, 10% 100%, 0% 90%, 0% 10%)", background: msg.role === "user" ? `rgba(170,255,0,0.15)` : `rgba(0,212,255,0.15)`, border: `1px solid ${msg.role === "user" ? LIME : CYAN}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px", flexShrink: 0, boxShadow: `0 0 12px ${msg.role === "user" ? LIME : CYAN}44` }}>
                {msg.role === "user" ? "👤" : "🤖"}
              </div>
              <div style={{ maxWidth: "70%", display: "flex", flexDirection: "column", gap: "5px", alignItems: msg.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: msg.role === "user" ? LIME : CYAN, letterSpacing: "1.5px", textShadow: `0 0 8px ${msg.role === "user" ? LIME : CYAN}88` }}>
                    {msg.role === "user" ? "YOU" : "AI"}
                  </span>
                  <span suppressHydrationWarning style={{ fontSize: "10px", color: "#1e293b", fontFamily: "monospace" }}>{msg.time}</span>
                </div>
                <div style={{ position: "relative", padding: "12px 16px", background: msg.role === "user" ? `rgba(170,255,0,0.05)` : `rgba(0,212,255,0.04)`, border: `1px solid ${msg.role === "user" ? "rgba(170,255,0,0.2)" : BORDER}`, borderRadius: "2px", fontSize: "14px", lineHeight: "1.7", color: "#c9d4e8" }}>
                  <div style={{ position: "absolute", top: -1, left: -1, width: "8px", height: "8px", borderTop: `2px solid ${msg.role === "user" ? LIME : CYAN}`, borderLeft: `2px solid ${msg.role === "user" ? LIME : CYAN}` }} />
                  <div style={{ position: "absolute", bottom: -1, right: -1, width: "8px", height: "8px", borderBottom: `2px solid ${msg.role === "user" ? LIME : CYAN}`, borderRight: `2px solid ${msg.role === "user" ? LIME : CYAN}` }} />
                  <div dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }} />
                </div>
                {msg.sources && msg.sources.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                    {msg.sources.map((src) => (
                      <div key={src} style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "3px 9px", border: `1px solid rgba(0,212,255,0.25)`, background: "rgba(0,212,255,0.06)", fontSize: "10px", color: CYAN, letterSpacing: "0.5px", fontFamily: "monospace" }}>
                        ◈ {src}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {chatting && (
            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <div style={{ width: "34px", height: "34px", clipPath: "polygon(10% 0%, 90% 0%, 100% 10%, 100% 90%, 90% 100%, 10% 100%, 0% 90%, 0% 10%)", background: `rgba(0,212,255,0.15)`, border: `1px solid ${CYAN}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px", flexShrink: 0 }}>🤖</div>
              <div style={{ padding: "12px 16px", background: "rgba(0,212,255,0.04)", border: `1px solid ${BORDER}`, borderRadius: "2px", display: "flex", alignItems: "center", gap: "8px", position: "relative" }}>
                <div style={{ position: "absolute", top: -1, left: -1, width: "8px", height: "8px", borderTop: `2px solid ${CYAN}`, borderLeft: `2px solid ${CYAN}` }} />
                <span style={{ fontFamily: "monospace", fontSize: "13px", color: CYAN }}>PROCESSING</span>
                <span style={{ fontFamily: "monospace", fontSize: "16px", color: CYAN, opacity: tick ? 1 : 0, transition: "opacity 0.1s" }}>▌</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div style={{ padding: "14px 28px 18px", borderTop: `1px solid ${BORDER}`, background: `${PANEL}cc`, backdropFilter: "blur(16px)", flexShrink: 0 }}>
          {!hasDocuments && (
            <div style={{ textAlign: "center", marginBottom: "10px", fontSize: "11px", color: "#1e293b", letterSpacing: "1.5px" }}>
              ← LOAD A SOURCE FILE TO ACTIVATE CHAT →
            </div>
          )}
          <form onSubmit={handleChat} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <div style={{ flex: 1, position: "relative" }}>
              <div style={{ position: "absolute", top: -1, left: -1, width: "8px", height: "8px", borderTop: `2px solid ${CYAN}`, borderLeft: `2px solid ${CYAN}`, zIndex: 1 }} />
              <div style={{ position: "absolute", bottom: -1, right: -1, width: "8px", height: "8px", borderBottom: `2px solid ${CYAN}`, borderRight: `2px solid ${CYAN}`, zIndex: 1 }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={chatting}
                placeholder={hasDocuments ? "> ENTER QUERY..." : "> LOAD SOURCE TO BEGIN..."}
                style={{ width: "100%", boxSizing: "border-box", background: "rgba(0,212,255,0.04)", border: `1px solid ${BORDER}`, borderRadius: "2px", padding: "12px 16px", fontSize: "13px", color: "#c9d4e8", outline: "none", fontFamily: "'Inter', monospace", letterSpacing: "0.3px", transition: "border-color 0.2s, box-shadow 0.2s" }}
                onFocus={(e) => { e.currentTarget.style.borderColor = CYAN; e.currentTarget.style.boxShadow = `0 0 16px ${CYAN}22`; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = BORDER; e.currentTarget.style.boxShadow = "none"; }}
              />
            </div>
            <button
              type="submit"
              disabled={chatting || !query.trim()}
              style={{ height: "46px", padding: "0 22px", background: chatting || !query.trim() ? "transparent" : `linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,212,255,0.05))`, border: `1px solid ${chatting || !query.trim() ? BORDER : CYAN}`, color: chatting || !query.trim() ? "#1e293b" : CYAN, cursor: chatting || !query.trim() ? "default" : "pointer", fontSize: "11px", fontWeight: 700, letterSpacing: "2px", fontFamily: "inherit", transition: "all 0.2s", textShadow: chatting || !query.trim() ? "none" : `0 0 8px ${CYAN}`, boxShadow: chatting || !query.trim() ? "none" : `0 0 16px ${CYAN}22`, borderRadius: "2px" }}
            >
              SEND
            </button>
          </form>
        </div>
      </div>

      <style>{`
        ::placeholder { color: #1e293b !important; letter-spacing: 0.5px; }
      `}</style>
    </div>
  );
}
