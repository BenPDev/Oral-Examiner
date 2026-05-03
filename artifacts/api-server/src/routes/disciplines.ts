import { Router, Request, Response } from 'express';
import { createServiceClient } from '../lib/supabase-server';

const router = Router();

// GET /api/disciplines
// Retorna todas as matérias com metadados + total de questões disponíveis no banco.
// Rota pública (sem auth) — usada para popular dropdowns no frontend.
router.get('/', async (req: Request, res: Response) => {
  try {
    const supabase = createServiceClient();

    const [{ data: disciplines, error: dErr }, { data: counts, error: cErr }] =
      await Promise.all([
        supabase
          .from('disciplines')
          .select('slug, label, description, icon, sort_order')
          .order('sort_order'),
        supabase
          .from('question_bank')
          .select('discipline')
          .eq('active', true),
      ]);

    if (dErr) throw dErr;
    if (cErr) throw cErr;

    // Count active questions per discipline
    const questionCountMap: Record<string, number> = {};
    for (const row of counts ?? []) {
      questionCountMap[row.discipline] = (questionCountMap[row.discipline] ?? 0) + 1;
    }

    const result = (disciplines ?? []).map(d => ({
      ...d,
      question_count: questionCountMap[d.slug] ?? 0,
    }));

    req.log.info('[disciplines] served');
    res.json(result);
  } catch (err: any) {
    req.log.error({ err }, '[disciplines] error');
    res.status(500).json({ error: err.message });
  }
});

export default router;
