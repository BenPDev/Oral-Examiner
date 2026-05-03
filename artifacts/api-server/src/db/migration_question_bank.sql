-- ═══════════════════════════════════════════════════════════════════════════
-- TRIBUNA VIRTUAL — QUESTION BANK MIGRATION
-- Banco de questões curadas + sistema de repetição espaçada (Leitner)
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. BANCO DE QUESTÕES CURADAS ────────────────────────────────────────────
-- Cada questão pertence a uma matéria e a um tópico dentro dela.
-- A resposta de referência (reference_answer) é o gabarito comentado
-- que a IA usará como âncora para avaliar a resposta oral do aluno.

CREATE TABLE IF NOT EXISTS question_bank (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Classificação
  discipline       TEXT         NOT NULL,   -- matéria (ex: 'Direito Penal')
  topic            TEXT         NOT NULL,   -- tópico (ex: 'Princípio da Insignificância')

  -- Conteúdo
  question_text    TEXT         NOT NULL,
  reference_answer TEXT         NOT NULL,   -- gabarito comentado; âncora para IA
  keywords         TEXT[]       DEFAULT '{}', -- conceitos-chave que devem aparecer na resposta

  -- Origem / rastreabilidade
  source           TEXT,                    -- ex: 'CESPE 2023 - PC-AL'
  source_banca     TEXT,                    -- ex: 'CESPE', 'VUNESP', 'FCC', 'FUNDEP'
  source_year      SMALLINT,

  -- Controle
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

COMMENT ON TABLE question_bank IS 'Banco de questões curadas para simulação de prova oral de Delegado de Polícia';
COMMENT ON COLUMN question_bank.discipline     IS 'Matéria jurídica conforme grade dos concursos de Delegado';
COMMENT ON COLUMN question_bank.reference_answer IS 'Gabarito comentado; fornecido à IA como âncora de avaliação';
COMMENT ON COLUMN question_bank.keywords       IS 'Conceitos obrigatórios que o candidato deve mencionar';
COMMENT ON COLUMN question_bank.source_banca   IS 'Banca examinadora de origem (CESPE, VUNESP, FCC, FUNDEP, Própria)';


-- ── 2. PROGRESSO DO ALUNO POR QUESTÃO (Leitner 3 baldes) ───────────────────
-- Um registro por (user_id, question_id).
-- Criado na primeira tentativa; atualizado a cada revisão.
--
-- Regras de progressão dos baldes:
--   Errou (score < 5)        → bucket 1  next_review: +1 dia
--   Pode melhorar (5–7.4)    → bucket 2  next_review: +3 dias
--   Acertou (≥ 7.5)          → bucket 3  next_review: +7 dias

CREATE TABLE IF NOT EXISTS user_question_progress (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id          UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id      UUID         NOT NULL REFERENCES question_bank(id) ON DELETE CASCADE,

  -- Estado Leitner
  bucket           SMALLINT     NOT NULL DEFAULT 1 CHECK (bucket BETWEEN 1 AND 3),
  status           TEXT         NOT NULL DEFAULT 'wrong'
                                CHECK (status IN ('wrong', 'improving', 'correct')),

  -- Métricas
  last_score       DECIMAL(4,2) CHECK (last_score BETWEEN 0 AND 10),
  attempts         INTEGER      NOT NULL DEFAULT 0,

  -- Agendamento
  next_review_at   TIMESTAMPTZ,              -- NULL = nunca tentada ainda
  last_reviewed_at TIMESTAMPTZ,

  created_at       TIMESTAMPTZ  DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  DEFAULT NOW(),

  UNIQUE (user_id, question_id)
);

COMMENT ON TABLE user_question_progress IS 'Progresso do candidato em cada questão do banco curado (Leitner)';
COMMENT ON COLUMN user_question_progress.bucket IS '1=errou, 2=pode melhorar, 3=acertou';
COMMENT ON COLUMN user_question_progress.next_review_at IS 'Quando a questão deve aparecer novamente; NULL = nunca tentada';


-- ── 3. COLUNA discipline NA TABELA sessions ──────────────────────────────────
-- Permite analytics de performance por matéria no dashboard.
-- Retroalimenta sessões existentes onde subject já é uma matéria válida.

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS discipline TEXT;

UPDATE sessions
  SET discipline = subject
  WHERE discipline IS NULL
    AND subject IN (
      'Direito Penal',
      'Direito Processual Penal',
      'Direito Constitucional',
      'Direito Administrativo',
      'Direito Civil',
      'Direitos Humanos',
      'Medicina Legal',
      'Criminologia',
      'Legislação Penal Especial'
    );


-- ── 4. ÍNDICES ──────────────────────────────────────────────────────────────

-- question_bank
CREATE INDEX IF NOT EXISTS idx_qbank_discipline
  ON question_bank (discipline);

CREATE INDEX IF NOT EXISTS idx_qbank_active_discipline
  ON question_bank (discipline, active)
  WHERE active = TRUE;

CREATE INDEX IF NOT EXISTS idx_qbank_banca
  ON question_bank (source_banca);

-- user_question_progress
CREATE INDEX IF NOT EXISTS idx_uqp_user_id
  ON user_question_progress (user_id);

CREATE INDEX IF NOT EXISTS idx_uqp_next_review
  ON user_question_progress (user_id, next_review_at)
  WHERE next_review_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_uqp_status
  ON user_question_progress (user_id, status);

CREATE INDEX IF NOT EXISTS idx_uqp_question_discipline
  ON user_question_progress (user_id, question_id);

-- sessions analytics
CREATE INDEX IF NOT EXISTS idx_sessions_discipline
  ON sessions (user_id, discipline)
  WHERE discipline IS NOT NULL;


-- ── 5. VIEW: analytics de performance por matéria ───────────────────────────
-- Agrupa o progresso do aluno por matéria.
-- Consumida pelo dashboard via API (filtrada por user_id no servidor).

CREATE OR REPLACE VIEW discipline_stats AS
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
FROM user_question_progress uqp
JOIN question_bank qb ON qb.id = uqp.question_id
GROUP BY uqp.user_id, qb.discipline;

COMMENT ON VIEW discipline_stats IS 'Agregação de performance do candidato por matéria; filtrar por user_id na API';


-- ── 6. SEED: disciplinas disponíveis (referência) ───────────────────────────
-- Tabela auxiliar que lista as matérias com metadados para o frontend.

CREATE TABLE IF NOT EXISTS disciplines (
  slug         TEXT  PRIMARY KEY,  -- mesmo valor usado em question_bank.discipline
  label        TEXT  NOT NULL,     -- nome de exibição (pode ter sigla/abreviação)
  description  TEXT,
  icon         TEXT,               -- emoji ou código de ícone para o frontend
  sort_order   SMALLINT DEFAULT 0
);

INSERT INTO disciplines (slug, label, description, icon, sort_order) VALUES
  ('Direito Penal',             'Direito Penal',             'Crimes, penas, causas excludentes, tipicidade, STF/STJ', '⚖️', 1),
  ('Direito Processual Penal',  'Direito Processual Penal',  'Inquérito, prisões, provas, recursos, acordo de não persecução', '🔍', 2),
  ('Direito Constitucional',    'Direito Constitucional',    'Direitos fundamentais, controle de constitucionalidade, STF', '📜', 3),
  ('Direito Administrativo',    'Direito Administrativo',    'Atos administrativos, improbidade, responsabilidade civil do Estado', '🏛️', 4),
  ('Direito Civil',             'Direito Civil',             'Pessoa, família, contratos, responsabilidade civil', '⚡', 5),
  ('Direitos Humanos',          'Direitos Humanos',          'Tratados internacionais, Corte IDH, controle de convencionalidade', '🌐', 6),
  ('Medicina Legal',            'Medicina Legal',            'Tanatologia, lesionologia, sexologia forense, exames periciais', '🔬', 7),
  ('Criminologia',              'Criminologia',              'Teorias criminológicas, vitimologia, política criminal', '🧠', 8),
  ('Legislação Penal Especial', 'Legislação Penal Especial', 'Lei de Drogas, ECA, Maria da Penha, Estatuto do Desarmamento', '📋', 9)
ON CONFLICT (slug) DO NOTHING;
