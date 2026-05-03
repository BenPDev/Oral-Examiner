export const MOCK_META = {
  id: 'session-abc123',
  subject: 'Direito Penal — Crimes Dolosos contra a Vida',
  discipline: 'Direito Penal',
  difficulty: 'Avançado',
  questions_count: 4,
  status: 'completed',
  created_at: '2026-05-03T14:12:00Z',
  completed_at: '2026-05-03T14:56:00Z',
};

export const MOCK_EVALUATION = {
  final_score: 6.4,
  overall_feedback:
    'O candidato demonstrou sólido domínio dos elementos objetivos dos crimes dolosos contra a vida, citando corretamente as qualificadoras do art. 121 §2º do CP. Contudo, apresentou lacunas relevantes na distinção entre o dolo eventual e a culpa consciente nas hipóteses de homicídio de trânsito, bem como deixou de explorar a teoria da actio libera in causa nas questões sobre embriaguez preordenada. A estrutura argumentativa foi adequada na maioria das respostas, com início pela definição legal, mas a fundamentação ficou superficial nos pontos de jurisprudência do STJ.',

  insights: [
    { type: 'strength' as const,          text: 'Domínio preciso das qualificadoras objetivas do art. 121 §2º CP, com citação dos incisos corretos e distinção entre objetivas e subjetivas.' },
    { type: 'strength' as const,          text: 'Boa articulação do iter criminis nas hipóteses de tentativa, abordando corretamente a cogitação, preparação, execução e consumação.' },
    { type: 'weakness' as const,          text: 'Distinção entre dolo eventual e culpa consciente apresentada de forma genérica, sem aplicar o critério da teoria do consentimento ao caso concreto de trânsito.' },
    { type: 'weakness' as const,          text: 'Ausência de menção ao § 3º do art. 121 CP (homicídio culposo) e suas causas de aumento de pena nas hipóteses de inobservância de regra técnica.' },
    { type: 'critical_omission' as const, text: 'Teoria da actio libera in causa não foi abordada na questão sobre embriaguez preordenada, ponto central e de alta probabilidade em concurso de Delegado.' },
    { type: 'critical_omission' as const, text: 'Súmula 631 do STJ (desistência voluntária) ignorada na questão sobre arrependimento posterior, comprometendo a precisão técnica da resposta.' },
  ],

  turns_analysis: [
    {
      turn_number: 1,
      question_text: 'Disserte sobre os elementos constitutivos do homicídio qualificado, distinguindo qualificadoras objetivas de subjetivas e explique o efeito da coexistência entre qualificadoras e privilégios.',
      topic: 'Homicídio Qualificado',
      score: 8.2,
      argumentation_structure: 'Estrutura clara: definição → classificação das qualificadoras → aplicação ao caso. Boa progressão lógica, com desfecho conclusivo adequado.',
      feedback: 'Resposta tecnicamente sólida. O candidato distinguiu corretamente as qualificadoras objetivas (meios e modos de execução) das subjetivas (motivos torpes, fúteis). A abordagem do homicídio privilegiado-qualificado seguiu a jurisprudência do STJ. Pequena imprecisão na menção ao inciso III do §2º.',
      key_points_hit: ['Qualificadoras objetivas: incisos III e IV §2º', 'Qualificadoras subjetivas: incisos I e II §2º', 'Compatibilidade privilegiado-qualificado (STJ)', 'Efeito hediondo apenas nas qualificadoras objetivas'],
      key_points_missed: ['Inciso VI (feminicídio) como qualificadora objetiva', 'Impacto da coexistência na pena-base'],
      doctrine_references: ['Art. 121 §2º CP', 'Súmula 162 STJ', 'STJ HC 312.472', 'Nelson Hungria — Comentários ao CP, vol. V'],
    },
    {
      turn_number: 2,
      question_text: 'Explique a distinção entre dolo eventual e culpa consciente, aplicando-a ao homicídio de trânsito. Qual o impacto prático dessa distinção para a competência do julgamento?',
      topic: 'Dolo Eventual vs. Culpa Consciente',
      score: 5.1,
      argumentation_structure: 'Resposta iniciou corretamente com a definição de dolo eventual (teoria do consentimento), mas não aplicou o raciocínio ao caso concreto de trânsito. Faltou encadeamento entre os critérios teóricos e as consequências práticas.',
      feedback: 'A definição teórica foi satisfatória, mas a aplicação ao homicídio de trânsito ficou superficial. O candidato não indicou os critérios práticos usados pelo STJ para diferenciar as hipóteses (velocidade excessiva, embriaguez, racha). A questão da competência (Júri vs. Juiz singular) foi respondida de forma incompleta.',
      key_points_hit: ['Teoria do consentimento para dolo eventual', 'Teoria da representação para culpa consciente', 'Competência do Tribunal do Júri para dolo eventual'],
      key_points_missed: ['Critérios STJ para homicídio de trânsito: racha, embriaguez, velocidade', 'Juiz singular para culpa consciente no trânsito', 'STJ AgRg no REsp 1.689.778', 'Impacto na pena: detenção (culposo) vs. reclusão (doloso)'],
      doctrine_references: ['Art. 121 §3º CP', 'Art. 302 CTB', 'STJ AgRg no REsp 1.689.778', 'Rogério Greco — Curso de Direito Penal, vol. II'],
    },
    {
      turn_number: 3,
      question_text: 'Disserte sobre a actio libera in causa, seus fundamentos doutrinários e aplicação nos casos de embriaguez preordenada e culposa. Como o art. 28 do CP trata a questão?',
      topic: 'Actio Libera in Causa',
      score: 4.0,
      argumentation_structure: 'O candidato abordou o art. 28 CP de forma genérica, mas não estruturou a resposta em torno da actio libera in causa especificamente. Ausência de distinção entre as modalidades (preordenada, voluntária, culposa) comprometeu a coerência do raciocínio.',
      feedback: 'Resposta insatisfatória para o nível de Delegado. A actio libera in causa é ponto central em concursos policiais e sua ausência representa falha grave. O art. 28 CP foi citado mas sem a construção doutrinária que justifica a responsabilidade penal do embriagado que se coloca nessa situação voluntariamente.',
      key_points_hit: ['Art. 28 CP — embriaguez não exclui imputabilidade', 'Distinção embriaguez voluntária de acidental'],
      key_points_missed: ['Conceito de actio libera in causa', 'Embriaguez preordenada: dolo antecedente → qualificadora art. 61 II "l" CP', 'Embriaguez culposa: responsabilidade a título culposo', 'Embriaguez patológica: semi-imputabilidade art. 26 parágrafo único CP', 'Eugênio Raúl Zaffaroni — fundamentação doutrinária'],
      doctrine_references: ['Art. 28 CP', 'Art. 26 parágrafo único CP', 'Art. 61 II "l" CP', 'Zaffaroni & Pierangeli — Manual de Direito Penal Brasileiro', 'STJ REsp 1.261.533'],
    },
    {
      turn_number: 4,
      question_text: 'Explique o instituto do arrependimento eficaz e da desistência voluntária (art. 15 CP), distinguindo-os da tentativa. Como a Súmula 631 do STJ se aplica ao tema?',
      topic: 'Desistência Voluntária e Arrependimento Eficaz',
      score: 7.8,
      argumentation_structure: 'Boa estrutura: definição dos institutos → distinção da tentativa → aplicação da Súmula. Raciocínio conduzido de forma didática e progressiva, adequado ao nível exigido.',
      feedback: 'Resposta de boa qualidade. O candidato distinguiu corretamente a desistência voluntária do arrependimento eficaz e os diferenciou da tentativa abandonada. A Súmula 631 do STJ, no entanto, não foi mencionada — ponto esperado em questões sobre o tema.',
      key_points_hit: ['Art. 15 CP — desistência voluntária e arrependimento eficaz', 'Distinção: "posso mas não quero" vs. "quero mas não posso"', 'Punição pelos atos já praticados', 'Tentativa vs. crime consumado no iter criminis'],
      key_points_missed: ['Súmula 631 STJ — aplicação ao arrependimento posterior', 'Arrependimento posterior (art. 16 CP) — distinção necessária'],
      doctrine_references: ['Art. 15 CP', 'Art. 16 CP', 'Súmula 631 STJ', 'Cezar Roberto Bitencourt — Tratado de Direito Penal, vol. I'],
    },
  ],

  study_agenda: [
    {
      priority: 'alta' as const,
      topico: 'Actio Libera in Causa',
      descricao: 'Ponto de alta incidência em concursos de Delegado. Estude as três modalidades de embriaguez e como a doutrina fundamenta a responsabilidade penal em cada caso. Foque especialmente na embriaguez preordenada e sua qualificadora.',
      referencias: ['Art. 28 CP', 'Art. 26 parágrafo único CP', 'Art. 61 II "l" CP', 'Zaffaroni & Pierangeli — Manual de Direito Penal Brasileiro'],
    },
    {
      priority: 'alta' as const,
      topico: 'Dolo Eventual no Homicídio de Trânsito',
      descricao: 'Domine os critérios do STJ para diferenciar dolo eventual de culpa consciente em acidentes de trânsito (velocidade, embriaguez, racha). Entenda o impacto na competência: Júri vs. Juiz singular.',
      referencias: ['Art. 302 CTB', 'STJ AgRg no REsp 1.689.778', 'STJ HC 299.446'],
    },
    {
      priority: 'media' as const,
      topico: 'Súmula 631 STJ — Arrependimento Posterior',
      descricao: 'Revise o arrependimento posterior (art. 16 CP) e como a Súmula 631 do STJ o diferencia do arrependimento eficaz. Questão frequente como ponto de atenção em provas orais.',
      referencias: ['Art. 16 CP', 'Súmula 631 STJ'],
    },
    {
      priority: 'baixa' as const,
      topico: 'Feminicídio como Qualificadora Objetiva',
      descricao: 'Revise o inciso VI do §2º do art. 121 CP (feminicídio) e sua classificação como qualificadora objetiva para fins de compatibilidade com o privilégio.',
      referencias: ['Art. 121 §2º VI CP', 'Lei 13.104/2015', 'STJ HC 433.898'],
    },
  ],

  study_agenda: [
    {
      priority: 'alta' as const,
      topico: 'Actio Libera in Causa',
      descricao: 'Ponto de alta incidência em concursos de Delegado. Estude as três modalidades de embriaguez e como a doutrina fundamenta a responsabilidade penal em cada caso. Foque especialmente na embriaguez preordenada e sua qualificadora.',
      referencias: ['Art. 28 CP', 'Art. 26 parágrafo único CP', 'Art. 61 II "l" CP', 'Zaffaroni & Pierangeli — Manual de Direito Penal Brasileiro'],
    },
    {
      priority: 'alta' as const,
      topico: 'Dolo Eventual no Homicídio de Trânsito',
      descricao: 'Domine os critérios do STJ para diferenciar dolo eventual de culpa consciente em acidentes de trânsito (velocidade, embriaguez, racha). Entenda o impacto na competência: Júri vs. Juiz singular.',
      referencias: ['Art. 302 CTB', 'STJ AgRg no REsp 1.689.778', 'STJ HC 299.446'],
    },
    {
      priority: 'media' as const,
      topico: 'Súmula 631 STJ — Arrependimento Posterior',
      descricao: 'Revise o arrependimento posterior (art. 16 CP) e como a Súmula 631 do STJ o diferencia do arrependimento eficaz. Questão frequente como ponto de atenção em provas orais.',
      referencias: ['Art. 16 CP', 'Súmula 631 STJ'],
    },
    {
      priority: 'baixa' as const,
      topico: 'Feminicídio como Qualificadora Objetiva',
      descricao: 'Revise o inciso VI do §2º do art. 121 CP (feminicídio) e sua classificação como qualificadora objetiva para fins de compatibilidade com o privilégio.',
      referencias: ['Art. 121 §2º VI CP', 'Lei 13.104/2015', 'STJ HC 433.898'],
    },
  ],
};
