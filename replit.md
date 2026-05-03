# Tribuna Virtual — Simulador de Prova Oral

## Overview

Simulador de prova oral para concurso de Delegado de Polícia, com IA (Gemini), TTS (ElevenLabs), STT (Groq Whisper) e autenticação via Supabase.

## Architecture

- **Frontend**: React 19 + Vite + TypeScript (artifacts/tribuna-virtual)
- **Backend**: Express 5 API server (artifacts/api-server)
- **Auth & DB**: Supabase (PostgreSQL + Auth + Storage)
- **AI Generation**: @ai-sdk/google (Gemini 2.0 Flash)
- **STT**: Groq Whisper (groq-sdk)
- **TTS**: ElevenLabs REST API (fetch direct, no SDK)

## Design System: "Cinematic Bureaucracy"

Dark mode + sobriedade de tribunal + modernidade de alta performance.

| Token | Valor |
|-------|-------|
| Background | #0A0C0E |
| Primary Red | #E63946 |
| Success | #2D9B5A |
| Warning | #F4A261 |
| Diff Green | #10B981 |
| Diff Red | #EF4444 |

Fonts: Syne (titles), Outfit (body), JetBrains Mono (code/data)

## User Journey (4 Phases)

1. **Login** (`/login`) — Supabase auth, dark minimal UI
2. **Config** (`/session/new`) — Subject cards, difficulty, question count → calls POST /api/session-start
3. **Session** (`/session/:id`) — LENDO → GRAVANDO → ENVIANDO state machine
4. **Report** (`/session/:id/report`) — Analytical loading → visual-diff report

## API Routes (Express)

### Sessão (fluxo original IA)
- `POST /api/session-start` — Generates questions via Gemini
- `POST /api/tts` — ElevenLabs text-to-speech streaming
- `POST /api/process-turn` — Uploads audio, transcribes via Groq Whisper, saves turn
- `POST /api/evaluate` — Evaluates all turns against ideal answers via Gemini, generates report
- `GET /api/sessions` — Lists user's session history
- `GET /api/sessions/:id/evaluation` — Fetches stored evaluation report

### Banco Curado + Leitner (feature nova)
- `GET /api/disciplines` — 9 matérias com ícone, descrição e contagem de questões (sem auth)
- `GET /api/question-bank` — Lista questões com filtros (discipline, topic, source_banca, active, limit, offset)
- `POST /api/question-bank` — Adiciona questão ao banco curado
- `PUT /api/question-bank/:id` — Atualiza questão existente
- `DELETE /api/question-bank/:id` — Soft-delete (active=false)
- `GET /api/question-bank/next?discipline=X&count=N` — Seleção Leitner: unseen → balde1 → balde2 → balde3 → older
- `GET /api/question-bank/progress` — Analytics por matéria do usuário (dashboard)
- `POST /api/question-bank/:id/progress` — Registra score → calcula bucket + next_review_at

## Supabase Schema

### Tabelas originais
`sessions`, `questions`, `turns`, `evaluations`

### Tabelas do banco curado (migration_question_bank.sql)
- `question_bank` — questões curadas com reference_answer, keywords, source_banca, source_year
- `user_question_progress` — progresso Leitner por aluno (bucket 1/2/3, next_review_at)
- `disciplines` — 9 matérias com slug, label, icon, sort_order (pré-populada)

### Coluna adicionada
- `sessions.discipline` — matéria da sessão (retrocompatível com subject)

## Leitner Rules
- Score < 5 → bucket 1 (wrong) → revisão em +1 dia
- 5 ≤ score < 7.5 → bucket 2 (improving) → revisão em +3 dias
- Score ≥ 7.5 → bucket 3 (correct) → revisão em +7 dias

## Frontend Hooks (React Query)
- `useDisciplines()` — lista matérias (pública, sem auth)
- `useQuestionBankList(params)` — lista questões com filtros
- `useNextQuestions(discipline, count)` — próximas N questões via Leitner
- `useDisciplineProgress()` — analytics por matéria do usuário
- `useRecordProgress()` — mutation: registra score após resposta
- `useCreateQuestion()` — mutation: adiciona questão ao banco
- `useUpdateQuestion()` — mutation: atualiza questão
- `useDeactivateQuestion()` — mutation: soft-delete

## Critical Anti-Bug Rules (from guide)

- Content-Type NEVER set manually on FormData requests
- crypto.randomUUID() for all DB inserts (never AI-generated IDs)
- ideal_answer NEVER returned to frontend
- submitTurnRef.current used in MediaRecorder.onstop (stale closure fix)
- Microphone released after each recording (getTracks().forEach(t => t.stop()))
- Timer resets when advancing to next question

## Supabase Setup Required

Run the SQL from the SIMULATOR_REBUILD_GUIDE.md Section 3 in your Supabase project before using the app. Tables: users, sessions, questions, turns, evaluations. Storage bucket: simulations.

## Key Commands

- `pnpm --filter @workspace/api-server run dev` — API server
- `pnpm --filter @workspace/tribuna-virtual run dev` — Frontend
