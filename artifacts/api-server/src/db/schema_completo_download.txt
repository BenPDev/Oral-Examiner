-- =============================================================================
-- TRIBUNA VIRTUAL — SCHEMA COMPLETO
-- Execute este arquivo inteiro no Supabase SQL Editor para criar o banco do zero.
-- Inclui: schema original + banco de questões curadas + sistema Leitner.
-- =============================================================================


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 1 — SCHEMA ORIGINAL
-- ═════════════════════════════════════════════════════════════════════════════

-- ── Perfil do usuário ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT        NOT NULL,
  full_name   TEXT,
  plan_tier   TEXT        NOT NULL DEFAULT 'free'
                          CHECK (plan_tier IN ('free', 'base', 'core', 'premium')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Sessões de simulação ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sessions (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject         TEXT        NOT NULL,
  difficulty      TEXT        NOT NULL CHECK (difficulty IN ('Padrao', 'Dificil', 'Banca Real')),
  questions_count INTEGER     NOT NULL DEFAULT 4 CHECK (questions_count BETWEEN 1 AND 15),
  status          TEXT        NOT NULL DEFAULT 'in_progress'
                              CHECK (status IN ('in_progress', 'completed', 'cancelled')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at    TIMESTAMPTZ,
  -- Adicionado pela migration do banco curado (pode ser NULL para sessões antigas)
  discipline      TEXT
);

-- ── Questões geradas por sessão ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.questions (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID        NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id         UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_text   TEXT        NOT NULL,
  ideal_answer    TEXT        NOT NULL,
  topic           TEXT        NOT NULL,
  difficulty      TEXT        NOT NULL,
  order_index     INTEGER     NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- FK para questão curada de origem (NULL = gerada pela IA)
  bank_question_id UUID       REFERENCES question_bank(id) ON DELETE SET NULL,
  UNIQUE(session_id, order_index)
);

-- ── Turnos de resposta oral ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.turns (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID        NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  question_id UUID        NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  user_id     UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  turn_number INTEGER     NOT NULL,
  audio_url   TEXT,
  transcription TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, turn_number)
);

-- ── Avaliações geradas pela IA ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.evaluations (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id       UUID        NOT NULL UNIQUE REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id          UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  final_score      NUMERIC(5,2) NOT NULL,
  overall_feedback TEXT        NOT NULL,
  insights         JSONB       NOT NULL DEFAULT '[]',
  turns_analysis   JSONB       NOT NULL DEFAULT '[]',
  raw_response     JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 2 — BANCO DE QUESTÕES CURADAS + SISTEMA LEITNER
-- ═════════════════════════════════════════════════════════════════════════════

-- ── Questões curadas ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.question_bank (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

  discipline       TEXT         NOT NULL,
  topic            TEXT         NOT NULL,

  question_text    TEXT         NOT NULL,
  reference_answer TEXT         NOT NULL,
  keywords         TEXT[]       DEFAULT '{}',

  source           TEXT,
  source_banca     TEXT,
  source_year      SMALLINT,

  active           BOOLEAN      DEFAULT TRUE,
  created_at       TIMESTAMPTZ  DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  DEFAULT NOW(),

  CONSTRAINT discipline_check CHECK (discipline IN (
    'Direito Penal',
    'Direito Processual Penal',
    'Direito Constitucional',
    'Direito Administrativo',
    'Direito Civil',
    'Direitos Humanos',
    'Medicina Legal',
    'Criminologia',
    'Legislação Penal Especial'
  ))
);

-- ── Progresso Leitner por candidato ──────────────────────────────────────────
-- Regras: score < 5 → bucket 1 (+1 dia) | 5–7.4 → bucket 2 (+3 dias) | ≥7.5 → bucket 3 (+7 dias)
CREATE TABLE IF NOT EXISTS public.user_question_progress (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id          UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id      UUID         NOT NULL REFERENCES public.question_bank(id) ON DELETE CASCADE,

  bucket           SMALLINT     NOT NULL DEFAULT 1 CHECK (bucket BETWEEN 1 AND 3),
  status           TEXT         NOT NULL DEFAULT 'wrong'
                                CHECK (status IN ('wrong', 'improving', 'correct')),

  last_score       DECIMAL(4,2) CHECK (last_score BETWEEN 0 AND 10),
  attempts         INTEGER      NOT NULL DEFAULT 0,

  next_review_at   TIMESTAMPTZ,
  last_reviewed_at TIMESTAMPTZ,

  created_at       TIMESTAMPTZ  DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  DEFAULT NOW(),

  UNIQUE (user_id, question_id)
);

-- ── Matérias (referência / dropdown) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.disciplines (
  slug        TEXT  PRIMARY KEY,
  label       TEXT  NOT NULL,
  description TEXT,
  icon        TEXT,
  sort_order  SMALLINT DEFAULT 0
);

-- ── View: performance agregada por matéria ────────────────────────────────────
CREATE OR REPLACE VIEW public.discipline_stats AS
SELECT
  uqp.user_id,
  qb.discipline,
  COUNT(*)                                             AS total_seen,
  COUNT(*) FILTER (WHERE uqp.status = 'correct')      AS total_correct,
  COUNT(*) FILTER (WHERE uqp.status = 'improving')    AS total_improving,
  COUNT(*) FILTER (WHERE uqp.status = 'wrong')        AS total_wrong,
  ROUND(AVG(uqp.last_score)::NUMERIC, 2)              AS avg_score,
  SUM(uqp.attempts)                                   AS total_attempts,
  MAX(uqp.last_reviewed_at)                           AS last_activity_at
FROM public.user_question_progress uqp
JOIN public.question_bank qb ON qb.id = uqp.question_id
GROUP BY uqp.user_id, qb.discipline;


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 3 — ROW LEVEL SECURITY
-- ═════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.users                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.turns                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_bank          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_question_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplines            ENABLE ROW LEVEL SECURITY;

-- Tabelas do usuário: acesso apenas ao próprio dono
CREATE POLICY "users_all_own"       ON public.users                  FOR ALL USING (auth.uid() = id)         WITH CHECK (auth.uid() = id);
CREATE POLICY "sessions_all_own"    ON public.sessions               FOR ALL USING (auth.uid() = user_id)    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "questions_all_own"   ON public.questions              FOR ALL USING (auth.uid() = user_id)    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "turns_all_own"       ON public.turns                  FOR ALL USING (auth.uid() = user_id)    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "evaluations_all_own" ON public.evaluations            FOR ALL USING (auth.uid() = user_id)    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "uqp_all_own"         ON public.user_question_progress FOR ALL USING (auth.uid() = user_id)    WITH CHECK (auth.uid() = user_id);

-- Banco de questões: leitura pública (anon), escrita via service role
CREATE POLICY "qbank_read_public"   ON public.question_bank FOR SELECT USING (active = TRUE);
CREATE POLICY "qbank_service_write" ON public.question_bank FOR ALL   USING (auth.role() = 'service_role');

-- Matérias: leitura pública
CREATE POLICY "disciplines_read"    ON public.disciplines   FOR SELECT USING (TRUE);


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 4 — TRIGGER: auto-criar perfil ao cadastrar usuário
-- ═════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 5 — STORAGE BUCKET (áudios das sessões)
-- ═════════════════════════════════════════════════════════════════════════════

INSERT INTO storage.buckets (id, name, public)
VALUES ('simulations', 'simulations', false)
ON CONFLICT (id) DO NOTHING;

-- Remove políticas antigas antes de recriar (idempotente)
DROP POLICY IF EXISTS "simulations_upload" ON storage.objects;
DROP POLICY IF EXISTS "simulations_read"   ON storage.objects;

CREATE POLICY "simulations_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'simulations'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "simulations_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'simulations'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 6 — ÍNDICES
-- ═════════════════════════════════════════════════════════════════════════════

-- Tabelas originais
CREATE INDEX IF NOT EXISTS idx_sessions_user_id      ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_session_id  ON public.questions(session_id);
CREATE INDEX IF NOT EXISTS idx_turns_session_id      ON public.turns(session_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_session_id ON public.evaluations(session_id);

-- sessions.discipline (analytics)
CREATE INDEX IF NOT EXISTS idx_sessions_discipline
  ON public.sessions(user_id, discipline)
  WHERE discipline IS NOT NULL;

-- question_bank
CREATE INDEX IF NOT EXISTS idx_qbank_discipline
  ON public.question_bank(discipline);

CREATE INDEX IF NOT EXISTS idx_qbank_active_discipline
  ON public.question_bank(discipline, active)
  WHERE active = TRUE;

CREATE INDEX IF NOT EXISTS idx_qbank_banca
  ON public.question_bank(source_banca);

-- user_question_progress
CREATE INDEX IF NOT EXISTS idx_uqp_user_id
  ON public.user_question_progress(user_id);

CREATE INDEX IF NOT EXISTS idx_uqp_next_review
  ON public.user_question_progress(user_id, next_review_at)
  WHERE next_review_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_uqp_status
  ON public.user_question_progress(user_id, status);

-- questions.bank_question_id
CREATE INDEX IF NOT EXISTS questions_bank_question_id_idx
  ON public.questions(bank_question_id)
  WHERE bank_question_id IS NOT NULL;


-- ═════════════════════════════════════════════════════════════════════════════
-- PARTE 7 — SEED: matérias disponíveis
-- ═════════════════════════════════════════════════════════════════════════════

INSERT INTO public.disciplines (slug, label, description, icon, sort_order) VALUES
  ('Direito Penal',             'Direito Penal',             'Crimes, penas, causas excludentes, tipicidade, STF/STJ',                    '⚖️', 1),
  ('Direito Processual Penal',  'Direito Processual Penal',  'Inquérito, prisões, provas, recursos, acordo de não persecução',             '🔍', 2),
  ('Direito Constitucional',    'Direito Constitucional',    'Direitos fundamentais, controle de constitucionalidade, STF',               '📜', 3),
  ('Direito Administrativo',    'Direito Administrativo',    'Atos administrativos, improbidade, responsabilidade civil do Estado',       '🏛️', 4),
  ('Direito Civil',             'Direito Civil',             'Pessoa, família, contratos, responsabilidade civil',                        '⚡', 5),
  ('Direitos Humanos',          'Direitos Humanos',          'Tratados internacionais, Corte IDH, controle de convencionalidade',         '🌐', 6),
  ('Medicina Legal',            'Medicina Legal',            'Tanatologia, lesionologia, sexologia forense, exames periciais',            '🔬', 7),
  ('Criminologia',              'Criminologia',              'Teorias criminológicas, vitimologia, política criminal',                    '🧠', 8),
  ('Legislação Penal Especial', 'Legislação Penal Especial', 'Lei de Drogas, ECA, Maria da Penha, Estatuto do Desarmamento',             '📋', 9)
ON CONFLICT (slug) DO NOTHING;


-- ═════════════════════════════════════════════════════════════════════════════
-- FIM DO SCHEMA
-- Versão: 2.0 — inclui banco curado + Leitner
-- ═════════════════════════════════════════════════════════════════════════════
