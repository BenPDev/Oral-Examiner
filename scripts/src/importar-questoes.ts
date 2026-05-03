#!/usr/bin/env tsx
/**
 * importar-questoes.ts
 * ─────────────────────────────────────────────────────────────
 * Importa questões do banco CSV → Supabase question_bank
 *
 * Uso:
 *   pnpm --filter @workspace/scripts run importar ./questoes_template.csv
 *   pnpm --filter @workspace/scripts run importar ./minhas_questoes.csv --dry-run
 *
 * Colunas do CSV (separadas por vírgula, primeira linha = header):
 *   disciplina, topico, questao, resposta_referencia,
 *   palavras_chave, banca, ano, fonte
 *
 * Disciplinas válidas:
 *   Direito Penal | Direito Processual Penal | Direito Constitucional
 *   Direito Administrativo | Direito Civil | Direitos Humanos
 *   Medicina Legal | Criminologia | Legislação Penal Especial
 * ─────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

// ── Config ────────────────────────────────────────────────────
const SUPABASE_URL         = process.env.VITE_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const DRY_RUN              = process.argv.includes('--dry-run');
const FILE_PATH            = process.argv.find(a => a.endsWith('.csv'));

const VALID_DISCIPLINES = new Set([
  'Direito Penal',
  'Direito Processual Penal',
  'Direito Constitucional',
  'Direito Administrativo',
  'Direito Civil',
  'Direitos Humanos',
  'Medicina Legal',
  'Criminologia',
  'Legislação Penal Especial',
]);

// ── Types ─────────────────────────────────────────────────────
interface QuestionRow {
  discipline:       string;
  topic:            string | null;
  question_text:    string;
  reference_answer: string;
  keywords:         string[];
  source_banca:     string | null;
  source_year:      number | null;
  source:           string | null;
  active:           boolean;
}

// ── CSV Parser (no external deps) ────────────────────────────
function parseCSV(content: string): Record<string, string>[] {
  const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().split('\n');
  if (lines.length < 2) throw new Error('CSV sem dados (mínimo: header + 1 linha)');

  // Handles quoted fields with commas inside
  function splitLine(line: string): string[] {
    const fields: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        fields.push(current.trim()); current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current.trim());
    return fields;
  }

  const headers = splitLine(lines[0]).map(h => h.toLowerCase().trim());
  return lines.slice(1).filter(l => l.trim()).map((line, idx) => {
    const values = splitLine(line);
    if (values.length !== headers.length) {
      console.warn(`⚠  Linha ${idx + 2}: ${values.length} colunas (esperado ${headers.length}) — ignorada`);
      return null;
    }
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? '']));
  }).filter(Boolean) as Record<string, string>[];
}

// ── Map CSV row → DB row ──────────────────────────────────────
function mapRow(row: Record<string, string>, lineNum: number): QuestionRow | null {
  const discipline = row['disciplina']?.trim();
  const question   = row['questao']?.trim();
  const answer     = row['resposta_referencia']?.trim();

  if (!discipline || !question || !answer) {
    console.warn(`⚠  Linha ${lineNum}: campos obrigatórios faltando (disciplina/questao/resposta_referencia) — ignorada`);
    return null;
  }
  if (!VALID_DISCIPLINES.has(discipline)) {
    console.warn(`⚠  Linha ${lineNum}: disciplina inválida "${discipline}" — ignorada`);
    console.warn(`   Válidas: ${[...VALID_DISCIPLINES].join(' | ')}`);
    return null;
  }

  const keywords = (row['palavras_chave'] ?? '')
    .split(';')
    .map(k => k.trim())
    .filter(Boolean);

  const year = parseInt(row['ano'] ?? '', 10);

  return {
    discipline,
    topic:            row['topico']?.trim()  || null,
    question_text:    question,
    reference_answer: answer,
    keywords,
    source_banca:     row['banca']?.trim()   || null,
    source_year:      isNaN(year) ? null : year,
    source:           row['fonte']?.trim()   || null,
    active:           true,
  };
}

// ── Supabase upsert ───────────────────────────────────────────
async function insertBatch(rows: QuestionRow[]): Promise<{ inserted: number; errors: number }> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/question_bank`, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'apikey':        SUPABASE_SERVICE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Prefer':        'return=minimal',
    },
    body: JSON.stringify(rows),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase error ${res.status}: ${text}`);
  }
  return { inserted: rows.length, errors: 0 };
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  if (!FILE_PATH) {
    console.error('❌ Informe o caminho do arquivo CSV:');
    console.error('   pnpm --filter @workspace/scripts run importar ./minhas_questoes.csv');
    process.exit(1);
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('❌ Variáveis VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não encontradas.');
    process.exit(1);
  }

  const filePath = resolve(process.cwd(), FILE_PATH);
  console.log(`\n📂 Lendo: ${filePath}`);
  if (DRY_RUN) console.log('🔍 MODO DRY-RUN: nenhuma linha será inserida\n');

  const content = readFileSync(filePath, 'utf-8');
  const raw     = parseCSV(content);
  console.log(`📋 ${raw.length} linha(s) encontradas no CSV`);

  const rows: QuestionRow[] = [];
  raw.forEach((r, i) => {
    const mapped = mapRow(r, i + 2);
    if (mapped) rows.push(mapped);
  });

  console.log(`✅ ${rows.length} questão(ões) válidas | ⚠  ${raw.length - rows.length} ignoradas\n`);

  if (rows.length === 0) {
    console.log('Nada a importar.');
    return;
  }

  // Preview
  console.log('── Prévia das primeiras 3 questões ─────────────────────');
  rows.slice(0, 3).forEach((r, i) => {
    console.log(`\n[${i + 1}] ${r.discipline} › ${r.topic ?? '(sem tópico)'}`);
    console.log(`    Q: ${r.question_text.slice(0, 80)}…`);
    console.log(`    A: ${r.reference_answer.slice(0, 80)}…`);
    if (r.source_banca) console.log(`    Banca: ${r.source_banca} ${r.source_year ?? ''}`);
  });
  console.log('\n────────────────────────────────────────────────────────');

  if (DRY_RUN) {
    console.log('\n✔ Dry-run concluído. Remova --dry-run para inserir de verdade.');
    return;
  }

  // Insert in batches of 50
  const BATCH = 50;
  let totalInserted = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    process.stdout.write(`⬆  Inserindo lote ${Math.floor(i / BATCH) + 1}/${Math.ceil(rows.length / BATCH)}… `);
    const { inserted } = await insertBatch(batch);
    totalInserted += inserted;
    console.log(`${inserted} ok`);
  }

  console.log(`\n🎉 Importação concluída: ${totalInserted} questão(ões) adicionadas ao banco!`);
}

main().catch(err => { console.error('❌ Erro fatal:', err.message); process.exit(1); });
