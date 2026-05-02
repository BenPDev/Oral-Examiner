# Tribuna Virtual — Product Requirements Document

---

**Version:** 1.0  
**Last updated:** 2026-05-02  
**Status:** In Review  
**Owner:** Fundador / Product Lead  

---

### Changelog

| Version | Data | Autor | Resumo |
|---------|------|-------|--------|
| 1.0 | 2026-05-02 | Product Lead | Documento inicial — arquitetura completa, design system, roadmap |

---

## DACI Matrix

| Papel | Responsabilidade |
|---|---|
| **Driver** | Fundador / Product Lead — dono do documento, conduz decisões |
| **Approver** | Fundador — único autoridade de aprovação final |
| **Contributors** | Engenharia (backend, frontend), Designer |
| **Informed** | Usuários beta, investidores |

---

## 1. Press Release (Working Backwards)

**Tribuna Virtual anuncia o primeiro simulador de prova oral por IA para candidatos a Delegado de Polícia no Brasil, transformando semanas de preparação solitária em sessões de treino imersivas e avaliadas por inteligência artificial.**

*São Paulo, 2 de maio de 2026* — Tribuna Virtual lança hoje a plataforma de simulação de prova oral mais avançada para concursos de Delegado de Polícia, entregando experiências de treino que imitam com fidelidade as bancas examinadoras reais. O candidato ouve a questão narrada por voz sintética, grava sua resposta em áudio, e recebe em segundos um relatório jurídico completo gerado por IA — com nota, pontos fortes, fraquezas e as teses que ele esqueceu de citar.

**O problema:** A prova oral representa entre 20% e 40% da nota final nos principais concursos de Delegado (PCSP, PCMG, PCGO), mas candidatos aprovados nas fases escritas raramente treinam de forma estruturada para ela. Simulados presenciais custam R$300–800 por sessão com professores particulares, são logisticamente difíceis de agendar, e não oferecem feedback padronizado e comparável entre sessões. A maioria dos candidatos chega à prova oral completamente despreparada para o formato.

**A solução:** Tribuna Virtual entrega sessões ilimitadas de simulação oral disponíveis 24 horas por dia, com questões geradas por IA calibradas para o nível de dificuldade escolhido (Padrão, Difícil, Banca Real), narração por voz do "Desembargador", transcrição automática de respostas por voz via Whisper, e avaliação jurídica detalhada usando Gemini 2.5. Em 2 minutos o candidato está simulando; em menos de 2 minutos após concluir, tem um laudo completo.

**Quote do candidato:** *"Finalmente consigo treinar a prova oral como treino os escritos — quantas vezes quiser, com feedback real, sem depender de agenda de professor."*

**Como começar:** Acesse tribunavirtual.app, crie uma conta gratuita e inicie sua primeira sessão em menos de 3 minutos.

---

## 2. Problema

### 2.1 Contexto de Mercado

Existem aproximadamente **80.000 candidatos ativos** em concursos de Delegado de Polícia no Brasil (estimativa baseada nos inscritos nos últimos 3 editais de PCSP + PCMG + PCRJ). A taxa de aprovação na fase oral é inferior a 60% dos classificados nas fases anteriores — um gargalo significativo que, por sua natureza, não é endereçado por nenhuma plataforma de estudos existente.

### 2.2 Alternativas Atuais e Suas Fraquezas

| Alternativa | Como candidatos resolvem hoje | Fraqueza que exploramos |
|---|---|---|
| Professor particular de oral | Sessão presencial, R$300–800, 1x/semana | Caro, inflexível de agendar, sem padronização |
| Grupo de estudos entre colegas | WhatsApp, sem estrutura | Sem gabarito, sem avaliação, depende da disponibilidade |
| YouTube / cursinhos (aulas gravadas) | Assiste passivamente | Zero prática ativa, sem feedback individualizado |
| Edital + legislação pura | Leitura fria | Sem simulação do formato oral real |
| Nenhum preparo específico | Confia no conhecimento técnico acumulado | Alta taxa de reprovação por falta de fluência verbal |

### 2.3 Job Stories (Intercom Format)

**Quando** estou a 3 semanas da prova oral e não tenho dinheiro para contratar professor toda semana, **quero** simular questões no nível exato da banca que vou enfrentar, **para** chegar no dia com fluência verbal e não apenas conhecimento técnico.

**Quando** termino uma sessão de treino, **quero** saber exatamente quais teses jurídicas eu omiti em cada resposta, **para** conseguir corrigir especificamente esses pontos no próximo treino.

**Quando** estou nervoso antes da prova oral, **quero** ter feito dezenas de simulações no formato real (ouvir, pensar, falar), **para** que o formato em si não me desestabilize no dia.

---

## 3. Solução — Arquitetura Técnica Completa

### 3.1 Stack Tecnológico

| Camada | Tecnologia | Justificativa |
|---|---|---|
| **Frontend** | React 18 + Vite + TypeScript | SPA com UX reativa e tipagem segura |
| **Roteamento** | Wouter v3 | Alternativa leve ao React Router, sem dependências pesadas |
| **Animações** | Framer Motion | Transições cinematográficas do design "Cinematic Bureaucracy" |
| **Backend** | Node.js + Express + TypeScript | API REST com logging estruturado via Pino |
| **Banco de dados** | Supabase (PostgreSQL) | Auth, Storage e DB gerenciados, Row Level Security nativa |
| **Geração de questões** | Google Gemini 2.5 Flash Lite | TTFT ~0.29s, 393 tokens/s — 2× mais rápido que Flash para structured output |
| **Avaliação jurídica** | Google Gemini 2.5 Flash | Reasoning profundo para laudo jurídico detalhado |
| **Transcrição** | Groq Whisper large-v3-turbo | STT ultrarrápido (<3s para respostas de até 3min) |
| **TTS** | ElevenLabs API + fallback SpeechSynthesis | Narração da questão pelo "Desembargador"; fallback gracioso no browser |
| **Autenticação** | Supabase Auth (JWT) | Sessões persistentes, renovação automática de token |
| **File Storage** | Supabase Storage (bucket `simulations`) | Arquivos WebM das respostas gravadas |

### 3.2 Esquema de Banco de Dados

```sql
-- Sessões de simulação
sessions (
  id          UUID PRIMARY KEY,
  user_id     UUID REFERENCES auth.users,
  subject     TEXT,                          -- "Direito Penal", "Processo Penal", etc.
  difficulty  TEXT CHECK (difficulty IN ('Padrão', 'Difícil', 'Banca Real')),
  questions_count INT,
  status      TEXT DEFAULT 'in_progress',    -- 'in_progress' | 'completed'
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
)

-- Questões geradas por IA para cada sessão
questions (
  id           UUID PRIMARY KEY,
  session_id   UUID REFERENCES sessions,
  user_id      UUID REFERENCES auth.users,
  question_text TEXT,
  ideal_answer  TEXT,                        -- gabarito gerado pela IA (não exposto ao front)
  topic        TEXT,
  difficulty   TEXT,
  order_index  INT
)

-- Respostas gravadas do candidato (turns)
turns (
  id           UUID PRIMARY KEY,
  session_id   UUID REFERENCES sessions,
  question_id  UUID REFERENCES questions,
  user_id      UUID REFERENCES auth.users,
  turn_number  INT,
  audio_url    TEXT,                         -- URL pública no Supabase Storage
  transcription TEXT                         -- texto gerado pelo Whisper
)

-- Relatórios de avaliação
evaluations (
  id              UUID PRIMARY KEY,
  session_id      UUID UNIQUE REFERENCES sessions,
  user_id         UUID REFERENCES auth.users,
  final_score     NUMERIC(4,1),             -- 0.0 a 10.0
  overall_feedback TEXT,
  insights        JSONB,                    -- [{type, text}]
  turns_analysis  JSONB,                    -- análise por questão
  raw_response    JSONB
)
```

### 3.3 Rotas da API

| Método | Rota | Autenticação | Descrição |
|---|---|---|---|
| `POST` | `/api/session-start` | Bearer JWT | Gera questões via Gemini, cria sessão no DB |
| `POST` | `/api/tts` | Bearer JWT | Converte texto em áudio via ElevenLabs |
| `POST` | `/api/process-turn` | Bearer JWT | Recebe áudio WebM, transcreve via Groq, salva turno |
| `POST` | `/api/evaluate` | Bearer JWT | Avalia sessão completa via Gemini, salva relatório |
| `GET` | `/api/sessions` | Bearer JWT | Lista sessões do usuário (últimas 20) |
| `GET` | `/api/sessions/:id/questions` | Bearer JWT | Busca questões de uma sessão (fallback do frontend) |
| `GET` | `/api/healthz` | Pública | Health check do servidor |

### 3.4 Fluxo Completo da Simulação

```
┌─────────────────────────────────────────────────────────────────────┐
│                     FASE 1 — CONFIGURAÇÃO                           │
│                                                                     │
│  SessionNew.tsx                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Usuário seleciona:                                         │   │
│  │  • Matéria (Direito Penal, Processo Penal, etc.)           │   │
│  │  • Dificuldade (Padrão / Difícil / Banca Real)            │   │
│  │  • Nº de questões (3 a 10)                                 │   │
│  └────────────────────────┬────────────────────────────────────┘   │
│                           │ POST /api/session-start                │
│                           ▼                                        │
│  Gemini 2.5 Flash Lite gera questões + gabaritos (~10-15s)        │
│  DB: INSERT sessions + questions                                   │
│  Frontend: salva em sessionStorage, navega para /session/:id       │
└─────────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  FASE 2 — LOOP DE SIMULAÇÃO                         │
│                                                                     │
│  Para cada questão (ordem_index 1..N):                             │
│                                                                     │
│  [LENDO]                                                           │
│  Session.tsx lê questão do sessionStorage                          │
│  → POST /api/tts → ElevenLabs → áudio WebM                        │
│  → Fallback: window.speechSynthesis (pt-BR)                       │
│  → WaveformVisualizer animado enquanto áudio toca                  │
│  → TextReveal effect (caractere por caractere)                     │
│                                                                     │
│  [GRAVANDO]                                                        │
│  navigator.mediaDevices.getUserMedia({ audio: true })              │
│  → MediaRecorder (audio/webm;codecs=opus)                          │
│  → Timer regressivo 3:00                                           │
│  → Candidato clica "Concluir Resposta" ou timer expira            │
│                                                                     │
│  [ENVIANDO]                                                        │
│  FormData { file: Blob, session_id, question_id, turn_number }    │
│  → POST /api/process-turn                                          │
│  → Groq Whisper large-v3-turbo → transcription                    │
│  → DB: INSERT turns                                                │
│  → next_action: 'next_question' → loop | 'end' → avaliação       │
└─────────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   FASE 3 — AVALIAÇÃO                                │
│                                                                     │
│  Report.tsx → POST /api/evaluate                                   │
│                                                                     │
│  Gemini 2.5 Flash recebe:                                         │
│  • Todas as questões + gabaritos ideais                            │
│  • Todas as transcrições do candidato                              │
│                                                                     │
│  Retorna (estrutura JSON com Zod schema):                          │
│  • final_score (0–10)                                              │
│  • overall_feedback (feedback geral profissional)                  │
│  • insights[] → strength | weakness | critical_omission           │
│  • turns_analysis[] → por questão: score, feedback,               │
│    key_points_hit, key_points_missed                               │
│                                                                     │
│  DB: UPSERT evaluations, UPDATE sessions.status = 'completed'     │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.5 Design System — Cinematic Bureaucracy

**Princípio:** A prova oral de Delegado é um rito de passagem formal, tenso e cinematográfico. A interface deve evocar isso — não um app de estudos gamificado, mas uma sala de audiência digital.

#### Paleta de Cores

| Token | Hex | Uso |
|---|---|---|
| `--bg` | `#0A0C0E` | Background global |
| `--surface-low` | `#111316` | Cards primários, login container |
| `--surface-mid` | `#1A1C1E` | Hover states, inputs |
| `--surface-high` | `#1E2022` | Bordas iluminadas, separadores |
| `--primary-red` | `#E63946` | CTAs principais, indicadores críticos |
| `--success` | `#2D9B5A` | Dificuldade Padrão, pontos fortes |
| `--warning` | `#F4A261` | Dificuldade Difícil, alertas |
| `--diff-green` | `#10B981` | Pontos acertados no relatório |
| `--diff-red` | `#EF4444` | Pontos omitidos no relatório |
| `--text-high` | `#F0F0F0` | Texto primário |
| `--text-muted` | `#8A8F98` | Labels, metadados |
| `--text-dim` | `#5B6068` | Placeholders, texto desativado |

#### Tipografia

| Fonte | Peso | Uso |
|---|---|---|
| **Syne** | 700–800 | Títulos, logo TRIBUNA VIRTUAL |
| **Outfit** | 300–600 | Corpo de texto, UI geral |
| **JetBrains Mono** | 400–500 | Dados técnicos, timer, scores |

#### Componentes de Identidade

- **Grain Overlay** — ruído fractal SVG fixo (opacity 0.4) sobre toda a UI, evoca textura de película
- **TextReveal** — questões aparecem caractere por caractere (18ms/char), cria tensão dramática
- **WaveformVisualizer** — 7 barras animadas com delay escalonado durante narração TTS
- **Pulse Ring** — animação `scale(1→1.4→1) opacity(1→0.3→1)` durante gravação
- **Progress Bar** — indicador de avanço entre questões com transição Framer Motion 0.5s

---

## 4. Rotas de Usuário (User Journey Map)

```
[AWARENESS]
Candidato descobre via Google ("simulado oral delegado IA"),
comunidades no Discord/Telegram, ou indicação de colega

         │
         ▼
[ATIVAÇÃO — Login / Cadastro]
/login → Entrar ou Criar Conta (email + senha, Supabase Auth)
Tempo médio: < 2 min
Barrier: Requer e-mail válido

         │
         ▼
[CONFIGURAÇÃO — Dashboard]
/dashboard → Lista de sessões anteriores + botão "Nova Simulação"
→ KPIs: sessões realizadas, média de notas
Tempo médio: < 1 min

         │
         ▼
[SETUP DA SESSÃO]
/session/new → Selecionar matéria + dificuldade + nº questões
→ Clicar "Começar Simulação" → aguardar geração de questões (10-15s)
Ponto de abandono crítico: espera percebida como longa

         │
         ▼
[SIMULAÇÃO — Loop Principal]
/session/:id → Loop por cada questão:
  1. Ouvir narração (TTS ou browser speech)
  2. Ler texto da questão (TextReveal)
  3. Clicar "Iniciar Resposta" → gravar
  4. Clicar "Concluir Resposta"
  5. Aguardar processamento (<5s por turno)
Tempo total: ~5-20 min dependendo do nº questões

         │
         ▼
[AVALIAÇÃO — Relatório]
/session/:id/report → Aguardar análise IA (~10-15s)
→ Ver nota final, feedback geral, análise por questão
→ Botão "Nova Sessão" ou "Voltar ao Dashboard"
Momento de maior valor percebido pelo usuário

         │
         ▼
[RETENÇÃO]
Dashboard mostra histórico → usuário compara evolução
→ Loop de retorno: treinamento diário antes da prova
```

---

## 5. Critérios de Aceitação (Gherkin)

```gherkin
Feature: Geração de Sessão

  Scenario: Candidato inicia simulação com sucesso
    Given o usuário está autenticado no dashboard
    When seleciona "Direito Penal", dificuldade "Difícil", 4 questões
    And clica em "Começar Simulação"
    Then vê loading "Gerando sua bancada..."
    And em menos de 20s é redirecionado para /session/:id
    And a primeira questão está visível com efeito TextReveal

  Scenario: Sessão não perde questões na navegação
    Given o usuário conclui a configuração da sessão
    When é navegado para /session/:id
    Then as questões estão disponíveis via sessionStorage
    Or se sessionStorage estiver vazio, busca via GET /api/sessions/:id/questions
    And a página nunca trava em "Carregando sessão..."

Feature: Gravação e Transcrição

  Scenario: Candidato grava resposta
    Given está na tela /session/:id no estado LENDO
    And o TTS terminou de narrar a questão
    When clica "Iniciar Resposta"
    Then o browser solicita permissão de microfone
    And ao conceder, o estado muda para GRAVANDO com timer 3:00
    And ao clicar "Concluir Resposta", o áudio é enviado para /api/process-turn

  Scenario: Timer expira automaticamente
    Given o usuário está gravando
    When o timer atinge 00:00
    Then a gravação para automaticamente
    And o turno é enviado sem ação do usuário

Feature: Relatório de Avaliação

  Scenario: Relatório gerado com sucesso
    Given o candidato concluiu todas as questões da sessão
    When é redirecionado para /session/:id/report
    Then vê loading enquanto POST /api/evaluate é processado
    And em menos de 30s vê: nota final, feedback geral, análise por questão
    And pontos fortes estão em verde, fraquezas em laranja, omissões críticas em vermelho
```

---

## 6. Competição e Posicionamento

| Competidor | Proposta | Fraqueza que exploramos |
|---|---|---|
| Gran Cursos / Estratégia Concursos | Videoaulas + simulados escritos | Zero prática oral, zero feedback verbal |
| Professores particulares de oral | Simulação presencial | R$300-800/sessão, agenda limitada, feedback subjetivo |
| Grupos de WhatsApp / Discord | Simulação entre pares | Sem gabarito oficial, sem avaliação padronizada |
| ChatGPT / Claude (uso informal) | Chat com IA | Sem gravação de voz real, sem avaliação estruturada, requer prompting manual |
| **Tribuna Virtual** | TTS + gravação + Whisper + avaliação Gemini | **Único produto end-to-end específico para prova oral de concurso jurídico no Brasil** |

---

## 7. Métricas de Sucesso

| Métrica | Baseline | Meta 90 dias |
|---|---|---|
| Sessões completadas / usuário / semana | – | ≥ 2 |
| Taxa de conclusão de sessão (chega ao relatório) | – | ≥ 65% |
| NPS | – | ≥ 50 |
| Tempo de geração de questões (p95) | ~22s | ≤ 12s (com Gemini 2.5 Flash Lite) |
| Tempo de transcrição por turno (p95) | – | ≤ 5s |
| Erro de carregamento de sessão | Frequente | 0% |

---

## 8. Roadmap — Now / Next / Later

**Tema deste trimestre:** Solidificar o loop core e converter primeiros usuários pagantes

**OKR:** Alcançar 100 usuários com ≥3 sessões completadas nos primeiros 60 dias

### Now (em andamento / comprometido)

| Iniciativa | OKR | Métrica de Sucesso | Status |
|---|---|---|---|
| Correção bug "Carregando sessão..." | Completar loop core | Taxa conclusão ≥ 65% | ✅ Feito |
| Upgrade modelo para Gemini 2.5 Flash Lite | Reduzir latência | p95 geração ≤ 12s | ✅ Feito |
| Estabilidade auth (Supabase lock fix) | Retenção | Taxa de sessão inválida = 0 | ✅ Feito |
| Fast Refresh / HMR limpo | DX | Zero reloads não-intencionais | ✅ Feito |

### Next (comprometido, não iniciado)

| Iniciativa | Por quê agora | OKR | Dependência |
|---|---|---|---|
| **Loading state cinematográfico durante geração** | Ponto de abandono crítico nos 10-15s de espera | Completar loop | Nenhuma |
| **Histórico com curva de evolução** | Maior driver de retenção reportado em ed-techs | Retenção ≥ 2 sess/semana | Dados de avaliação salvos ✅ |
| **Seleção de banca examinadora** (CESPE, FCC, VUNESP) | Diferenciação por contexto real | NPS | Prompts específicos por banca |
| **Modo "Arguição Cruzada"** | Segundo turno: IA questiona inconsistências na resposta do candidato | Engajamento | evaluate.ts extended |
| **ElevenLabs plano pago / voz própria** | TTS premium vs browser speech | NPS | Upgrade de conta |

### Later (direcional, sem data)

- **App mobile** (React Native / Expo) — candidatos treinam no transporte público
- **Modo cooperativo** — dois candidatos se avaliam mutuamente mediados pela IA
- **Banco de questões reais** — curadoria de questões de provas orais anteriores (PCSP, PCMG, PCRJ)
- **Assinatura premium** (R$ 49-99/mês) — sessões ilimitadas, vozes premium, relatórios em PDF
- **Dashboard do candidato com IA coach** — agenda de estudo personalizada baseada nas omissões recorrentes
- **Integração com editais** — IA lê o edital e calibra as questões para os tópicos cobrados especificamente

---

## 9. Não-Objetivos (Non-Goals)

> Explícitos para prevenir scope creep:

- **Não é** uma plataforma de questões escritas (existem dezenas de concorrentes; não é nossa vantagem)
- **Não é** um LMS com videoaulas ou trilhas de conteúdo
- **Não substitui** o estudo da legislação — pressupõe que o candidato já tem o conhecimento técnico
- **Não cobre** outras fases do concurso (prova objetiva, discursiva, psicotécnica, física)
- **Não é** uma rede social ou fórum de discussão
- **Não atende** outros concursos jurídicos na v1 (OAB, MPF, Magistratura) — foco total em Delegado

---

## 10. Riscos e Questões em Aberto

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Latência da IA ainda percebida como alta mesmo com Flash Lite | Média | Alto | Loading state com dica educativa durante espera; streaming de questões |
| ElevenLabs free tier não funciona via API | Alta (já ocorre) | Médio | Browser SpeechSynthesis como fallback; upgrade de conta para resolver |
| Token Supabase expira em sessão longa | Média | Alto | autoRefreshToken habilitado; retry com novo token em caso de 401 |
| Navegadores sem suporte a `MediaRecorder` com opus | Baixa | Alto | Fallback para `audio/mp4` já implementado |
| Qualidade da transcrição Whisper em áudio com ruído | Média | Médio | Instrução na UI para usar headset ou ambiente silencioso |
| Custo Gemini escala com usuários | Baixa no MVP | Alto em escala | Flash Lite ($0.10/1M input) vs Flash ($0.30/1M) — ativo para questões |

### Questões em Aberto

1. Qual é o modelo de monetização — freemium (X sessões/mês gratuitas) ou trial de 7 dias?
2. A avaliação jurídica da IA é precisa o suficiente para concursos de banca CESPE? Precisamos de validação com professor especialista?
3. Devemos salvar o áudio permanentemente ou apenas a transcrição? (custo de storage vs privacidade)
4. Há risco jurídico em usar o termo "Delegado" ou "Banca Real" no produto sem licença?

---

## 11. Estimativas de Esforço (T-Shirt)

| Feature | Tamanho | Quem |
|---|---|---|
| Loading state cinematográfico (skeleton / progress) | S | Frontend |
| Histórico com curva de evolução (gráfico) | M | Frontend + DB query |
| Seleção de banca examinadora | S | Backend (prompt) + Frontend (UI) |
| Modo Arguição Cruzada | L | Backend (novo prompt + rota) + Frontend |
| App mobile (Expo) | XL | Cross-functional |
| Banco de questões reais curadas | XL | Content + Backend |
| Assinatura premium + Stripe | M | Backend + Frontend + Billing |

---

*Este documento é vivo. Revisitar após: (1) primeiros 50 usuários ativos, (2) revisão de design, (3) escoping de engenharia para Next items.*
