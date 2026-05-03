import React, { useState } from "react";
import {
  Bot, LibraryBig, Scale, Search, FileText, Zap, Landmark, Brain,
  CheckCircle2, AlertTriangle, ChevronRight, Play
} from "lucide-react";

const css = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&family=Syne:wght@500;600;700&display=swap');
.cmd-bg { background-color: #0A0C0E; font-family: 'Outfit', sans-serif; color: #F0F0F0; }
.cmd-surface-1 { background-color: #111316; }
.cmd-surface-2 { background-color: #1A1C1E; }
.cmd-border { border-color: rgba(240,240,240,0.08); }
.cmd-text-muted { color: #8A8F98; }
.cmd-text-dim { color: #5B6068; }
.cmd-syne { font-family: 'Syne', sans-serif; }
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #0A0C0E; }
::-webkit-scrollbar-thumb { background: rgba(240,240,240,0.1); border-radius: 4px; }
`;

const SUBJECTS = [
  { id: "Direito Penal",          icon: <Scale size={15} />,    label: "Direito Penal" },
  { id: "Processo Penal",         icon: <Search size={15} />,   label: "Processo Penal" },
  { id: "Direito Constitucional", icon: <FileText size={15} />, label: "Direito Constitucional" },
  { id: "Legislação Especial",    icon: <Zap size={15} />,      label: "Legislação Especial" },
  { id: "Direito Administrativo", icon: <Landmark size={15} />, label: "Direito Administrativo" },
  { id: "Criminologia",           icon: <Brain size={15} />,    label: "Criminologia" },
];

const DIFFICULTIES = [
  { id: "Padrão",     label: "Padrão",     desc: "Nível médio, conceitos fundamentais",    color: "#2D9B5A" },
  { id: "Difícil",    label: "Difícil",    desc: "Casos complexos, jurisprudência avançada", color: "#F4A261" },
  { id: "Banca Real", label: "Banca Real", desc: "Simulação fiel de bancas reais",         color: "#E63946" },
];

const BANCAS = ["CESPE", "FCC", "VUNESP", "FUNDEP", "Banca Própria"];
const COUNTS = [3, 4, 5, 6, 8, 10];

function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
      <span className="cmd-syne" style={{ color: "#5B6068", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.05em" }}>{num}</span>
      <div style={{ height: 1, flex: 1, background: "rgba(240,240,240,0.08)" }} />
      <span className="cmd-syne" style={{ color: "#8A8F98", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.12em" }}>{title}</span>
    </div>
  );
}

export function Command() {
  const [mode, setMode]               = useState<"ia" | "curado">("ia");
  const [subject, setSubject]         = useState("");
  const [difficulty, setDifficulty]   = useState("");
  const [banca, setBanca]             = useState("");
  const [count, setCount]             = useState(4);

  const canStart = mode === "curado" ? !!subject : (!!subject && !!difficulty && !!banca);

  return (
    <>
      <style>{css}</style>
      <div className="cmd-bg" style={{ minHeight: "100vh", display: "flex" }}>

        {/* ── Left: Config ─────────────────────────── */}
        <div style={{ flex: "0 0 60%", borderRight: "1px solid rgba(240,240,240,0.08)", overflowY: "auto", height: "100vh" }}>
          <div style={{ maxWidth: 580, margin: "0 auto", padding: "56px 40px" }}>

            {/* Breadcrumb */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 32 }}>
              <span className="cmd-syne" style={{ color: "#5B6068", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em" }}>Tribuna Virtual</span>
              <ChevronRight size={12} color="#5B6068" />
              <span className="cmd-syne" style={{ color: "#8A8F98", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em" }}>Nova Simulação</span>
            </div>

            <h1 className="cmd-syne" style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 8, color: "#F0F0F0" }}>
              Configure seu exame
            </h1>
            <p style={{ color: "#8A8F98", fontSize: "0.95rem", marginBottom: 48, lineHeight: 1.6 }}>
              Defina os parâmetros da sua sessão de arguição oral.
            </p>

            {/* Mode Selector */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 48 }}>
              {(["ia", "curado"] as const).map(m => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    style={{
                      textAlign: "left", padding: "20px 20px", border: "1px solid",
                      borderColor: active ? "rgba(230,57,70,0.4)" : "rgba(240,240,240,0.08)",
                      borderLeft: active ? "3px solid #E63946" : "1px solid rgba(240,240,240,0.08)",
                      background: active ? "rgba(230,57,70,0.04)" : "#111316",
                      cursor: "pointer", transition: "all 0.18s",
                    }}
                  >
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%", marginBottom: 12,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: active ? "rgba(230,57,70,0.12)" : "rgba(240,240,240,0.06)",
                      color: active ? "#E63946" : "#8A8F98",
                    }}>
                      {m === "ia" ? <Bot size={16} /> : <LibraryBig size={16} />}
                    </div>
                    <div className="cmd-syne" style={{ fontWeight: 600, fontSize: "0.9rem", color: active ? "#F0F0F0" : "#8A8F98", marginBottom: 4 }}>
                      {m === "ia" ? "Gerada por IA" : "Banco Curado"}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#5B6068", lineHeight: 1.4 }}>
                      {m === "ia" ? "Questões únicas via Gemini" : "Questões reais + Leitner"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 01 — Área do Direito */}
            <div style={{ marginBottom: 40 }}>
              <SectionHeader num="01" title="Área do Direito" />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {SUBJECTS.map(s => {
                  const active = subject === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSubject(s.id)}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
                        border: "1px solid", borderColor: active ? "rgba(230,57,70,0.25)" : "rgba(240,240,240,0.07)",
                        borderLeft: active ? "3px solid #E63946" : "1px solid rgba(240,240,240,0.07)",
                        background: active ? "rgba(230,57,70,0.05)" : "transparent",
                        cursor: "pointer", transition: "all 0.15s", textAlign: "left",
                        color: active ? "#F0F0F0" : "#8A8F98",
                      }}
                    >
                      <span style={{ color: active ? "#E63946" : "#5B6068", flexShrink: 0 }}>{s.icon}</span>
                      <span style={{ fontSize: "0.82rem", fontWeight: 500, color: active ? "#F0F0F0" : "#8A8F98" }}>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 02 — Dificuldade (AI only) */}
            {mode === "ia" && (
              <div style={{ marginBottom: 40 }}>
                <SectionHeader num="02" title="Nível de Dificuldade" />
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {DIFFICULTIES.map(d => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        onClick={() => setDifficulty(d.id)}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "space-between",
                          padding: "14px 16px", border: "1px solid",
                          borderColor: active ? "rgba(240,240,240,0.1)" : "rgba(240,240,240,0.06)",
                          borderLeft: active ? ("3px solid " + d.color) : "1px solid rgba(240,240,240,0.06)",
                          background: active ? "#111316" : "transparent",
                          cursor: "pointer", transition: "all 0.15s", textAlign: "left",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#F0F0F0", marginBottom: 2 }}>{d.label}</div>
                          <div style={{ fontSize: "0.75rem", color: "#5B6068" }}>{d.desc}</div>
                        </div>
                        {active && <CheckCircle2 size={15} color={d.color} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 03 — Banca (AI only) */}
            {mode === "ia" && (
              <div style={{ marginBottom: 40 }}>
                <SectionHeader num="03" title="Banca Examinadora" />
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {BANCAS.map(b => {
                    const active = banca === b;
                    return (
                      <button
                        key={b}
                        onClick={() => setBanca(b)}
                        className="cmd-syne"
                        style={{
                          padding: "8px 18px", fontSize: "0.78rem", fontWeight: 600,
                          letterSpacing: "0.06em", textTransform: "uppercase",
                          border: "1px solid", cursor: "pointer", transition: "all 0.15s",
                          borderColor: active ? "#E63946" : "rgba(240,240,240,0.1)",
                          background: active ? "rgba(230,57,70,0.08)" : "transparent",
                          color: active ? "#E63946" : "#8A8F98",
                        }}
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 04/02 — Questões */}
            <div style={{ marginBottom: 40 }}>
              <SectionHeader num={mode === "ia" ? "04" : "02"} title="Volume da Sessão" />
              <div style={{ display: "flex", gap: 8 }}>
                {COUNTS.map(n => {
                  const active = count === n;
                  return (
                    <button
                      key={n}
                      onClick={() => setCount(n)}
                      className="cmd-syne"
                      style={{
                        flex: 1, padding: "14px 0", textAlign: "center",
                        fontSize: "1rem", fontWeight: 700,
                        border: "1px solid", cursor: "pointer", transition: "all 0.15s",
                        borderColor: active ? "#E63946" : "rgba(240,240,240,0.08)",
                        background: active ? "#1A1C1E" : "transparent",
                        color: active ? "#F0F0F0" : "#5B6068",
                      }}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ height: 80 }} />
          </div>
        </div>

        {/* ── Right: Summary Panel ──────────────────── */}
        <div className="cmd-surface-1" style={{ flex: "0 0 40%", height: "100vh", position: "sticky", top: 0, display: "flex", flexDirection: "column", borderLeft: "1px solid rgba(240,240,240,0.08)" }}>
          <div style={{ padding: "56px 36px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>

            <div>
              <h2 className="cmd-syne" style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 32, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 3, height: 20, background: "#E63946", borderRadius: 2 }} />
                Resumo da Simulação
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {[
                  { label: "Modo",        value: mode === "ia" ? "Gerada por IA" : "Banco Curado", sub: mode === "ia" ? "Síntese dinâmica" : "Algoritmo Leitner" },
                  { label: "Disciplina",  value: subject || "—", sub: null },
                  ...(mode === "ia" ? [
                    { label: "Dificuldade", value: difficulty || "—", sub: null },
                    { label: "Banca",       value: banca || "—",     sub: null },
                  ] : []),
                ].map((row, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "16px 0", borderBottom: "1px solid rgba(240,240,240,0.06)" }}>
                    <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "#5B6068", fontWeight: 500 }}>{row.label}</span>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "0.88rem", fontWeight: 600, color: row.value === "—" ? "#5B6068" : "#F0F0F0" }}>{row.value}</div>
                      {row.sub && <div style={{ fontSize: "0.72rem", color: "#5B6068", marginTop: 2 }}>{row.sub}</div>}
                    </div>
                  </div>
                ))}

                {/* Question count big display */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 0" }}>
                  <span style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "#5B6068", fontWeight: 500 }}>Extensão</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <span className="cmd-syne" style={{ fontSize: "2.5rem", fontWeight: 800, color: "#F0F0F0", lineHeight: 1 }}>{count}</span>
                    <span style={{ fontSize: "0.8rem", color: "#8A8F98" }}>questões</span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div style={{
                background: "#1A1C1E", border: "1px solid rgba(240,240,240,0.07)",
                padding: "14px 16px", marginBottom: 20,
                display: "flex", gap: 10, alignItems: "flex-start",
              }}>
                <AlertTriangle size={14} color="#F4A261" style={{ marginTop: 2, flexShrink: 0 }} />
                <p style={{ fontSize: "0.75rem", color: "#5B6068", lineHeight: 1.6, margin: 0 }}>
                  O ambiente será bloqueado após o início. Prepare seu microfone para a captura.
                </p>
              </div>

              <button
                disabled={!canStart}
                style={{
                  width: "100%", background: canStart ? "#E63946" : "#1A1C1E",
                  color: canStart ? "#fff" : "#5B6068",
                  border: canStart ? "none" : "1px solid rgba(240,240,240,0.08)",
                  padding: "18px 24px", cursor: canStart ? "pointer" : "not-allowed",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  transition: "all 0.2s",
                  boxShadow: canStart ? "0 0 24px rgba(230,57,70,0.2)" : "none",
                }}
                className="cmd-syne"
              >
                <span style={{ fontSize: "0.9rem", fontWeight: 700, letterSpacing: "0.04em" }}>
                  {canStart ? "Iniciar Simulação" : "Complete as seleções"}
                </span>
                <Play size={18} style={{ fill: canStart ? "#fff" : "#5B6068" }} />
              </button>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
