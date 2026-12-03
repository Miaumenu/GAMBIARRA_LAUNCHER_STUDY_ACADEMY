import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildResultsLedger,
  classifyResultStatus,
  filterAndSortGpus,
  getGpuCrossReferences,
  getGpuProblemsAndSolutions,
  getGpuStudyBundle,
  getRelatedGpusForProblem,
} from './studyLogic.js'

const SAMPLE_PLACAS = [
  {
    slug: 'rx-550',
    nome: 'Radeon RX 550',
    plataforma: 'amd',
    confianca: 'um',
    autores: ['estudo', 'miaumenu'],
    ficha: {
      arquitetura: 'Polaris (GCN 4)',
      mesh: false,
      onda: '64',
      vram: '2 GB',
      vram_gb: 2,
      rebar: false,
      frame_gen: 'FSR 3',
      faixa: 'F0',
    },
    motores: ['GambiarraLauncher'],
    melhor: { fps_real: 1, motor: 'GambiarraLauncher' },
    relatorios: [
      { id: '1', resultado: 'ok', estado: 'funcionou-1-maquina', url: '/estudos/quadro' },
      { id: '1b', resultado: 'em-teste', estado: 'estudo', url: 'https://github.com/example/rx550' },
    ],
    receitas: [
      { id: 'R-003', titulo: 'Emulação de mesh', link: '/funciona/r-003-emulacao-mesh', nota: 'só sem mesh', vale: true, relatos: [{ quem: 'estudo', resultado: 'ok' }] },
      { id: 'R-005', titulo: 'Perfil low', link: '/funciona/r-005-perfil-low', nota: 'até 4 GB', vale: true, relatos: [{ quem: 'estudo', resultado: 'ok' }] },
    ],
  },
  {
    slug: 'rx-580',
    nome: 'Radeon RX 580',
    plataforma: 'amd',
    confianca: 'nenhum',
    autores: [],
    ficha: {
      arquitetura: 'Polaris (GCN 4)',
      mesh: false,
      onda: '64',
      vram: '4 ou 8 GB',
      vram_gb: 8,
      rebar: false,
      frame_gen: 'FSR 3',
      faixa: 'F0',
    },
    motores: [],
    melhor: null,
    relatorios: [],
    receitas: [
      { id: 'R-003', titulo: 'Emulação de mesh', link: '/funciona/r-003-emulacao-mesh', nota: 'só sem mesh', vale: true, relatos: [] },
    ],
  },
  {
    slug: 'rtx-3060-ti',
    nome: 'GeForce RTX 3060 Ti',
    plataforma: 'nvidia',
    confianca: 'reproduzido',
    autores: ['estudo', 'colab'],
    ficha: {
      arquitetura: 'Ampere',
      mesh: true,
      onda: '32',
      vram: '8 GB',
      vram_gb: 8,
      rebar: true,
      frame_gen: 'FSR 3',
      faixa: 'F1',
    },
    motores: ['Motor de referência'],
    melhor: { fps_real: 14.1, motor: 'Motor de referência' },
    relatorios: [{ id: '2', resultado: 'ok', estado: 'confirmado', url: '/estudos/tracker-rtx' }],
    receitas: [
      { id: 'R-003', titulo: 'Emulação de mesh', link: '/funciona/r-003-emulacao-mesh', nota: 'só sem mesh', vale: false, relatos: [] },
    ],
  },
  {
    slug: 'rtx-4060-ti',
    nome: 'GeForce RTX 4060 Ti',
    plataforma: 'nvidia',
    confianca: 'um',
    autores: ['juliemantrov'],
    ficha: {
      arquitetura: 'Ada',
      mesh: true,
      onda: '32',
      vram: '8 ou 16 GB',
      vram_gb: 8,
      rebar: true,
      frame_gen: 'DLSS FG ou FSR 3',
      faixa: 'F1–F2',
    },
    motores: ['Motor de referência'],
    melhor: { fps_real: 9.2, motor: 'Motor de referência' },
    relatorios: [
      { id: '3', resultado: 'ok', estado: 'funcionou-1-maquina' },
      { id: '4', resultado: 'falhou', estado: 'nao-funciona' },
    ],
    receitas: [],
  },
]

const SAMPLE_NAO_FUNCIONA = [
  { tentado: 'Mover as janelas de memória para a VRAM na RX 550', resultado: 'Sem Resizable BAR', refLabel: 'Memória', refLink: '/estudos/memoria' },
  { tentado: 'Juntar dois grupos wave32 numa onda de 64', resultado: 'Piorou 2–3×', refLabel: 'Quadro', refLink: '/estudos/quadro' },
  { tentado: 'Motor de referência: VICTORY_FILL_TITLE=1', resultado: 'Não mudou na RTX 3060 Ti', refLabel: 'Melhorias', refLink: '/estudos/melhorias-motor' },
]

const SAMPLE_CATALOG = [
  { group: 'devkit', title: 'AMD (Radeon)', link: '/devkit/amd', ic: 'cpu' },
  { group: 'devkit', title: 'NVIDIA (GeForce)', link: '/devkit/nvidia', ic: 'cpu' },
  { group: 'emulacao', title: 'Onde vai o quadro', link: '/estudos/quadro', ic: 'gauge' },
  { group: 'rtx', title: 'Tracker de testes', link: '/estudos/tracker-rtx', ic: 'activity' },
]

test('classifyResultStatus maps raw states into the 5 standard labels', () => {
  assert.equal(classifyResultStatus('consenso'), 'comprovado')
  assert.equal(classifyResultStatus('reproduzido'), 'comprovado')
  assert.equal(classifyResultStatus('um'), 'experimental')
  assert.equal(classifyResultStatus('falhou'), 'reprovado')
  assert.equal(classifyResultStatus('estudo'), 'investigacao')
  assert.equal(classifyResultStatus('nenhum'), 'nao-testado')
})

test('filterAndSortGpus filters by vendor and sorts by fps or reports', () => {
  const amd = filterAndSortGpus(SAMPLE_PLACAS, { vendor: 'amd', sort: 'fps' })
  assert.equal(amd.length, 2)
  assert.equal(amd[0].slug, 'rx-550')

  const byReports = filterAndSortGpus(SAMPLE_PLACAS, { vendor: 'all', sort: 'reports' })
  assert.equal(byReports[0].slug, 'rx-550')
})

test('getGpuCrossReferences links RX 580 to RX 550 with exact VRAM diff and zero invented metrics', () => {
  const refs = getGpuCrossReferences(SAMPLE_PLACAS[1], SAMPLE_PLACAS)
  assert.equal(refs.length, 1)
  assert.equal(refs[0].slug, 'rx-550')
  assert.ok(refs[0].shared.includes('arquitetura Polaris (GCN 4)'))
  assert.ok(refs[0].diffs.some((d) => d.includes('2 GB') && d.includes('4 ou 8 GB')))
})

test('getGpuProblemsAndSolutions omits non-applicable recipes and preserves missing references as null', () => {
  const rtxProblems = getGpuProblemsAndSolutions(SAMPLE_PLACAS[2], {})
  assert.equal(rtxProblems.length, 0)

  const rx580Problems = getGpuProblemsAndSolutions(SAMPLE_PLACAS[1], {
    'R-003': { tituloLongo: 'Emulação de mesh shaders', resumo: 'Faz o mundo aparecer', refLabel: null, refLink: null },
  })
  assert.equal(rx580Problems.length, 1)
  assert.equal(rx580Problems[0].statusKey, 'nao-testado')
  assert.equal(rx580Problems[0].refLink, null)
})

test('getRelatedGpusForProblem finds real matching GPUs without fabrication', () => {
  const shaderGpus = getRelatedGpusForProblem('Shaders', SAMPLE_PLACAS)
  assert.ok(shaderGpus.some((g) => g.slug === 'rx-550'))
  assert.ok(shaderGpus.some((g) => g.slug === 'rtx-3060-ti'))
})

test('getGpuStudyBundle returns 7 standardized GPU sections accurately', () => {
  const rx550 = getGpuStudyBundle(SAMPLE_PLACAS[0], {
    allPlacas: SAMPLE_PLACAS,
    naoFunciona: SAMPLE_NAO_FUNCIONA,
    receitasDetalhes: {},
    studyCatalog: SAMPLE_CATALOG,
  })
  assert.equal(rx550.visaoGeral.situacaoStatus, 'experimental')
  assert.equal(rx550.configuracoes.confirmados.length, 2)
  assert.equal(rx550.testesDesempenho.relatoriosOk.length, 1)
  assert.equal(rx550.testesDesempenho.relatoriosEmInvestigacao.length, 1)
  assert.ok(rx550.compatibilidade.limitacoes.some((l) => l.includes('mesh shaders')))
  assert.ok(rx550.compatibilidade.limitacoes.some((l) => l.includes('VRAM limitada')))
  assert.ok(rx550.problemasSolucoes.descartadosRelacionados.some((d) => d.escopo === 'Nesta placa'))
  assert.ok(rx550.estudosInvestigacoes.estudosRelacionados.some((s) => s.link === '/devkit/amd'))
  assert.equal(rx550.historicoDocumentacao.relatorios.length, 2)
})

test('buildResultsLedger aggregates approved, failed, investigating, and comparisons cleanly', () => {
  const ledger = buildResultsLedger({
    placas: SAMPLE_PLACAS,
    relatorios: SAMPLE_PLACAS.flatMap((p) => p.relatorios),
    pedidos: [{ texto: 'Confirmar RX 550' }],
  }, SAMPLE_NAO_FUNCIONA)

  assert.equal(ledger.aprovados.length, 3)
  assert.equal(ledger.reprovados.length, 1)
  assert.equal(ledger.emInvestigacao.length, 1)
  assert.equal(ledger.pendentes.length, 1)
  assert.equal(ledger.placasComparativo[0].slug, 'rtx-3060-ti')
})
