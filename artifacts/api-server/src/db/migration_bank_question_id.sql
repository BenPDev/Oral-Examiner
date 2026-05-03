-- Migration: add bank_question_id to questions table
-- Run this in Supabase Dashboard → SQL Editor
-- 
-- Purpose: links each curated session question back to its origin in question_bank.
-- This allows evaluate.ts to fetch keywords for more precise Gemini evaluation.
-- NULL = AI-generated session. NOT NULL = curated/Leitner session.

ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS bank_question_id uuid REFERENCES question_bank(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS questions_bank_question_id_idx
  ON questions(bank_question_id)
  WHERE bank_question_id IS NOT NULL;

COMMENT ON COLUMN questions.bank_question_id IS
  'FK to question_bank for curated sessions. NULL for AI-generated sessions.';
