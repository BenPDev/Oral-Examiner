#!/usr/bin/env tsx
/**
 * extrair-questoes.ts
 * ─────────────────────────────────────────────────────────────
 * Usa Gemini para extrair questões de um arquivo de texto bruto
 * (copie & cole de PDF, Word, etc.) e as insere no Supabase.
 *
 * Uso:
 *   pnpm --filter @workspace/scripts run extrair ./meu_livro.txt
 *   pnpm --filter @workspace/scripts run extrair ./cap_direito_penal.txt --disciplina "Direito Penal"
 *   pnpm --filter @workspace/scripts run extrair ./cap_direito_penal.txt --dry-run
 *
 * O arquivo .txt deve conter texto copiado diretamente do seu
 * material (livro, apostila, prova anterior, etc.).
 * O Gemini identificará as questões dissertativas e os gabaritos.
 * ─────────────────────────────────────────────────────────────
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

// ── Config ────────────────────────────────────────────────────
const GEMINI_API_KEY       = process.env.GOOGLE_GENERATIVE_AI_API_KEY!;
const SUPABASE_URL         = process.env.VITE_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const DRY_RUN              = process.argv.includes('--dry-run');
const FILE_PATH            = process.argv.find(a => a.endsWith('.txt') || a.endsWith('.md'));

const disciplinaArg = (() => {
  const idx = process.argv.indexOf('--disciplina');
  return idx !== -1 ? process.argv[idx + 1] : null;
})();

const VALID_DISCIPLINES = [
  'Direito Penal',
  'Direito Processual Penal',
  'Direito Constitucional',
  'Direito Administrativo',
  'Direito Civil',
  'Direitos Humanos',
  'Medicina Legal',
  'Criminologia',
  'Legislação Penal Especial',
];

// ── Types ─────────────────────────────────────────────────────
interface ExtractedQuestion {
  disciplina:          string;
  topico:              string;
  questao:             string;
  resposta_referencia: string;
  palavras_chave:      string[];
  banca:               string | null;
  ano:                 number | null;
}

// ── Gemini extraction ─────────────────────────────────────────
const CHUNK_CHARS = 12_000; // process in chunks to avoid token limits

async function extractFromChunk(
  text: string,
  disciplinaHint: string | null,
): Promise<ExtractedQuestion[]> {
  const disciplinaClause = disciplinaHint
    ? `A disciplina predominante neste trecho é "${disciplinaHint}". Use-a quando não for possível determinar outra.`
    : `Identifique a disciplina mais adequada dentre as opções: ${VALID_DISCIPLINES.join(', ')}.`;

  const prompt = `Você é um especialista em concursos para Delegado de Polícia no Brasil.

Analise o trecho de texto abaixo e extraia TODAS as questões dissertativas (abertas) presentes, junto com seus respectivos gabaritos/respostas de referência.

${disciplinaClause}

Para cada questão encontrada, retorne um objeto JSON com exatamente estes campos:
- disciplina: string (uma das disciplinas válidas acima)
- topico: string (subtópico específico da questão, ex: "Crimes contra a vida", "Prisão preventiva")
- questao: string (enunciado completo da questão, exatamente como está no texto)
- resposta_referencia: string (gabarito/resposta modelo, o mais completo possível — se não houver gabarito no texto, elabore uma resposta de referência com base no direito brasileiro atual)
- palavras_chave: array de strings (3 a 6 termos jurídicos-chave, ex: ["homicídio qualificado", "CP art. 121", "qualificadoras"])
- banca: string ou null (nome da banca examinadora se mencionada, ex: "VUNESP", "CESPE", "FCC", null se não mencionada)
- ano: number ou null (ano da prova se mencionado, null se não mencionado)

Retorne APENAS um array JSON válido, sem texto adicional, sem markdown, sem \`\`\`.
Se não houver questões dissertativas no trecho, retorne [].

TRECHO:
${text}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-04-17:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 8192 },
      }),
    },
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini error ${res.status}: ${err}`);
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';

  // Strip any accidental markdown fences
  const clean = raw.replace(/^```json?\s*/i, '').replace(/\s*```$/, '').trim();

  try {
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    console.warn('⚠  Gemini retornou JSON inválido neste chunk — ignorado');
    console.warn('   Raw:', clean.slice(0, 200));
    return [];
  }
}

// ── Supabase insert ───────────────────────────────────────────
async function insertBatch(questions: ExtractedQuestion[]): Promise<void> {
  const rows = questions.map(q => ({
    discipline:       q.disciplina,
    topic:            q.topico || null,
    question_text:    q.questao,
    reference_answer: q.resposta_referencia,
    keywords:         q.palavras_chave ?? [],
    source_banca:     q.banca ?? null,
    source_year:      q.ano ?? null,
    source:           null,
    active:           true,
  }));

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
}

// ── Validate extracted question ───────────────────────────────
function isValid(q: ExtractedQuestion): boolean {
  if (!q.questao?.trim() || q.questao.length < 20) return false;
  if (!q.resposta_referencia?.trim() || q.resposta_referencia.length < 30) return false;
  if (!VALID_DISCIPLINES.includes(q.disciplina)) return false;
  return true;
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  if (!FILE_PATH) {
    console.error('❌ Informe o caminho do arquivo .txt:');
    console.error('   pnpm --filter @workspace/scripts run extrair ./meu_livro.txt');
    console.error('   pnpm --filter @workspace/scripts run extrair ./cap.txt --disciplina "Direito Penal"');
    process.exit(1);
  }
  if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('❌ Variáveis de ambiente faltando: GOOGLE_GENERATIVE_AI_API_KEY, VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const filePath = resolve(process.cwd(), FILE_PATH);
  console.log(`\n📂 Lendo: ${filePath}`);
  if (disciplinaArg) console.log(`📚 Disciplina forçada: ${disciplinaArg}`);
  if (DRY_RUN) console.log('🔍 MODO DRY-RUN: nenhuma questão será inserida\n');

  const content = readFileSync(filePath, 'utf-8');
  console.log(`📄 ${content.length.toLocaleString()} caracteres lidos`);

  // Split into chunks
  const chunks: string[] = [];
  for (let i = 0; i < content.length; i += CHUNK_CHARS) {
    // Try to break at paragraph boundary
    let end = Math.min(i + CHUNK_CHARS, content.length);
    if (end < content.length) {
      const breakPoint = content.lastIndexOf('\n\n', end);
      if (breakPoint > i + CHUNK_CHARS * 0.5) end = breakPoint;
    }
    chunks.push(content.slice(i, end));
    i = end - i > 0 ? end - (i === 0 ? 0 : i) : end; // adjust for slice
    if (i !== 0) break; // simple linear chunking
  }
  // Simpler chunking:
  const allChunks: string[] = [];
  for (let i = 0; i < content.length; i += CHUNK_CHARS) {
    allChunks.push(content.slice(i, i + CHUNK_CHARS));
  }

  console.log(`🔪 Dividido em ${allChunks.length} bloco(s) para processamento\n`);

  const allQuestions: ExtractedQuestion[] = [];
  for (let i = 0; i < allChunks.length; i++) {
    process.stdout.write(`🤖 Bloco ${i + 1}/${allChunks.length}: extraindo com Gemini… `);
    const extracted = await extractFromChunk(allChunks[i], disciplinaArg);
    const valid = extracted.filter(isValid);
    console.log(`${extracted.length} encontradas, ${valid.length} válidas`);
    allQuestions.push(...valid);

    // Rate limit: wait 2s between chunks
    if (i < allChunks.length - 1) await new Promise(r => setTimeout(r, 2000));
  }

  // Deduplicate by question text similarity (simple: exact match)
  const seen = new Set<string>();
  const unique = allQuestions.filter(q => {
    const key = q.questao.slice(0, 100).toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`\n✅ Total extraído: ${allQuestions.length} | Únicas: ${unique.length}`);

  if (unique.length === 0) {
    console.log('\nNenhuma questão dissertativa encontrada no texto.');
    console.log('Dica: certifique-se de que o texto contém enunciados e gabaritos/respostas.');
    return;
  }

  // Preview
  console.log('\n── Prévia das primeiras 5 questões extraídas ────────────');
  unique.slice(0, 5).forEach((q, i) => {
    console.log(`\n[${i + 1}] ${q.disciplina} › ${q.topico}`);
    console.log(`    Q: ${q.questao.slice(0, 100)}…`);
    console.log(`    A: ${q.resposta_referencia.slice(0, 100)}…`);
    if (q.banca) console.log(`    Banca: ${q.banca} ${q.ano ?? ''}`);
  });
  console.log('\n──────────────────────────────────────────────────────────');

  // Summary by discipline
  const byDisc = unique.reduce<Record<string, number>>((acc, q) => {
    acc[q.disciplina] = (acc[q.disciplina] ?? 0) + 1; return acc;
  }, {});
  console.log('\n📊 Por disciplina:');
  Object.entries(byDisc).sort((a, b) => b[1] - a[1]).forEach(([d, n]) =>
    console.log(`   ${d}: ${n}`)
  );

  if (DRY_RUN) {
    console.log('\n✔ Dry-run concluído. Remova --dry-run para inserir de verdade.');
    return;
  }

  // Insert in batches of 25
  const BATCH = 25;
  let total = 0;
  for (let i = 0; i < unique.length; i += BATCH) {
    const batch = unique.slice(i, i + BATCH);
    process.stdout.write(`⬆  Inserindo lote ${Math.floor(i / BATCH) + 1}/${Math.ceil(unique.length / BATCH)}… `);
    await insertBatch(batch);
    total += batch.length;
    console.log(`${batch.length} ok`);
  }

  console.log(`\n🎉 ${total} questão(ões) inseridas no banco com sucesso!`);
}

main().catch(err => { console.error('❌ Erro fatal:', err.message); process.exit(1); });
