/**
 * Funções puras de lógica, classificação padronizada de status,
 * organização padronizada de GPUs em 7 módulos, consolidação de resultados
 * e referências cruzadas sem inventar métricas ou dados ausentes.
 */

export function filterAndSortGpus(placas, { vendor = 'all', sort = 'fps' } = {}) {
  return [...placas]
    .filter((p) => vendor === 'all' || p.plataforma === vendor)
    .sort((a, b) => {
      if (sort === 'reports') return b.relatorios.length - a.relatorios.length
      if (sort === 'name') return a.nome.localeCompare(b.nome)
      return (b.melhor?.fps_real ?? -1) - (a.melhor?.fps_real ?? -1)
    })
}

/**
 * Classificação padronizada de status:
 * 'comprovado' | 'experimental' | 'reprovado' | 'investigacao' | 'nao-testado'
 */
export function classifyResultStatus(value) {
  const v = String(value || '').toLowerCase()
  if (v === 'consenso' || v === 'reproduzido' || v === 'confirmado' || v === 'ok') return 'comprovado'
  if (v === 'um' || v === 'funcionou-1-maquina' || v === 'funcionou') return 'experimental'
  if (v === 'falhou' || v === 'nao-funciona') return 'reprovado'
  if (v === 'divergente' || v === 'em-teste' || v === 'estudo' || v === 'andamento') return 'investigacao'
  return 'nao-testado'
}

/**
 * Gera referências reais para placas parecidas (mesma arquitetura ou mesmas
 * capacidades de mesh shaders + tamanho de onda), destacando o que é igual
 * e o que muda objetivamente pela ficha técnica em dados/placas.json.
 * Não inventa valores ausentes.
 */
export function getGpuCrossReferences(placa, allPlacas = []) {
  if (!placa || !placa.ficha) return []
  const f = placa.ficha

  const candidates = allPlacas.filter((other) => {
    if (other.slug === placa.slug || !other.ficha) return false
    const sameArch = other.ficha.arquitetura === f.arquitetura
    const sameCaps = other.ficha.mesh === f.mesh && other.ficha.onda === f.onda
    return sameArch || sameCaps
  })

  return candidates.map((other) => {
    const o = other.ficha
    const shared = []
    if (o.arquitetura === f.arquitetura) shared.push(`arquitetura ${o.arquitetura}`)
    if (o.mesh === f.mesh) shared.push(o.mesh ? 'com mesh shaders' : 'sem mesh shaders')
    if (o.onda === f.onda) shared.push(`onda ${o.onda}`)

    const diffs = []
    if (o.vram !== f.vram) diffs.push(`VRAM: ${o.vram} (vs ${f.vram})`)
    if (o.frame_gen !== f.frame_gen) diffs.push(`Frame gen: ${o.frame_gen} (vs ${f.frame_gen})`)
    if (o.rebar !== f.rebar) diffs.push(`ReBAR: ${o.rebar ? 'sim' : 'não'} (vs ${f.rebar ? 'sim' : 'não'})`)
    if (o.faixa !== f.faixa) diffs.push(`Faixa: ${o.faixa} (vs ${f.faixa})`)

    return {
      slug: other.slug,
      nome: other.nome,
      plataforma: other.plataforma,
      melhorFps: other.melhor?.fps_real ?? null,
      melhorMotor: other.melhor?.motor ?? null,
      relatoriosCount: other.relatorios.length,
      shared,
      diffs,
    }
  })
}

/**
 * Consolida os problemas e soluções reais aplicáveis a uma GPU específica,
 * cruzando as receitas de dados/receitas.json, a ficha técnica de dados/placas.json
 * e os relatos de falhas/sucessos em colaboradores/.
 */
export function getGpuProblemsAndSolutions(placa, receitasDetalhes = {}) {
  if (!placa) return []
  const entries = []

  const recipeProblemMap = {
    'R-001': {
      problema: 'Shader Model 6.5 no Windows 10 recusando root signatures do título',
      condicao: 'Windows 10 sem Agility SDK',
      categoriaProblema: 'Shaders / Compatibilidade',
      problemLink: '/problemas/shaders',
    },
    'R-002': {
      problema: 'Crashes iniciais no System Init, BVH, vídeo e divisão por zero',
      condicao: 'Substituição dos stubs pelas DLLs reais do pacote',
      categoriaProblema: 'Crash / Execução',
      problemLink: '/problemas/crash',
    },
    'R-003': {
      problema: 'Cena sem geometria do mundo (~280 draws) por ausência de mesh shaders em hardware',
      condicao: 'GPUs sem mesh shaders nativos',
      categoriaProblema: 'Shaders',
      problemLink: '/problemas/shaders',
    },
    'R-004': {
      problema: 'Tempo de GPU elevado por quadro em 1080p interno',
      condicao: 'Redução de resolução interna para 720p',
      categoriaProblema: 'Desempenho gráfico',
      problemLink: '/estudos/quadro',
    },
    'R-005': {
      problema: 'E_OUTOFMEMORY e fechamento por GPU Loc Sig em placa com pouca VRAM',
      condicao: 'GPUs com até 4 GB de VRAM',
      categoriaProblema: 'Memória / Crash',
      problemLink: '/estudos/memoria',
    },
    'R-006': {
      problema: 'Cena preta após entrar no mundo (fator de lux zerado)',
      condicao: 'Diagnóstico quadro a quadro com light probe',
      categoriaProblema: 'Tela preta',
      problemLink: '/problemas/tela-preta',
    },
  }

  for (const rc of placa.receitas || []) {
    if (rc.vale === false) continue
    const det = receitasDetalhes[rc.id] || {}
    const mapped = recipeProblemMap[rc.id]
    const okCount = rc.relatos.filter((x) => x.resultado === 'ok').length
    const failCount = rc.relatos.filter((x) => x.resultado === 'falhou').length
    const statusKey =
      failCount > 0 && okCount === 0
        ? 'reprovado'
        : okCount >= 2
        ? 'comprovado'
        : okCount === 1
        ? 'experimental'
        : 'nao-testado'

    entries.push({
      id: rc.id,
      titulo: det.tituloLongo || rc.titulo,
      problema: mapped ? mapped.problema : rc.titulo,
      solucao: det.resumo || rc.nota,
      problemLink: mapped?.problemLink || '/problemas/',
      statusKey,
      statusNaPlaca: okCount > 0 ? 'funcionou' : failCount > 0 ? 'falhou' : 'nao-testada',
      autores: rc.relatos.map((x) => x.quem),
      link: rc.link,
      refLabel: det.refLabel || null,
      refLink: det.refLink || null,
    })
  }

  return entries
}

/**
 * Mapeia grupos de placas relacionados a cada problema comum,
 * exclusivamente com base nas capacidades reais em dados/placas.json.
 */
export function getRelatedGpusForProblem(titulo, placas = []) {
  const t = String(titulo || '').toLowerCase()
  if (t.includes('shader')) {
    return placas.filter((p) => p.ficha && (!p.ficha.mesh || p.ficha.onda === '32'))
  }
  if (t.includes('tela preta') || t.includes('crash')) {
    return placas.filter((p) => p.relatorios.length > 0)
  }
  return []
}

/**
 * Modelo estrutural padronizado de 7 seções para TODA GPU:
 * 3.1 visaoGeral
 * 3.2 configuracoes
 * 3.3 testesDesempenho
 * 3.4 compatibilidade
 * 3.5 problemasSolucoes
 * 3.6 estudosInvestigacoes
 * 3.7 historicoDocumentacao
 * Estritamente baseado em dados reais, zero invenção.
 */
export function getGpuStudyBundle(
  placa,
  { allPlacas = [], naoFunciona = [], receitasDetalhes = {}, studyCatalog = [], nativo = null, metaFps = 30 } = {}
) {
  if (!placa) return null

  const shortName = placa.nome.replace(/^GeForce\s+|^Radeon\s+/i, '').toLowerCase()
  const fullNameLower = placa.nome.toLowerCase()
  const problemsAndSolutions = getGpuProblemsAndSolutions(placa, receitasDetalhes)
  const crossRefs = getGpuCrossReferences(placa, allPlacas)
  const relatorios = placa.relatorios || []

  // Alvo Native (somente se existir correspondência real em nativo.alvos)
  const alvoNativo = (nativo?.alvos || []).find((a) => {
    const ap = String(a.placa || '').toLowerCase()
    if (ap.includes(shortName)) return true
    if (placa.plataforma === 'nvidia' && ap.includes('rtx') && shortName.includes('rtx')) return true
    return false
  }) || null

  // 3.1 Visão geral
  const situacaoStatus = classifyResultStatus(placa.confianca)
  const metaPct = placa.melhor ? Math.min(100, Math.round((placa.melhor.fps_real / metaFps) * 100)) : 0

  // 3.2 Configurações
  const confirmados = problemsAndSolutions.filter((x) => x.statusNaPlaca === 'funcionou')
  const pendentes = problemsAndSolutions.filter((x) => x.statusNaPlaca === 'nao-testada')
  const naoAplicaveis = (placa.receitas || []).filter((r) => r.vale === false)

  // 3.3 Testes e desempenho
  const relatoriosOk = relatorios.filter((r) => r.resultado === 'ok')
  const relatoriosFalhos = relatorios.filter((r) => r.resultado === 'falhou')
  const relatoriosEmInvestigacao = relatorios.filter((r) => r.resultado === 'em-teste')

  // 3.4 Compatibilidade (extraída estritamente de placa.ficha)
  const f = placa.ficha || null
  const limitacoes = []
  if (f) {
    if (!f.mesh) limitacoes.push('Sem mesh shaders nativos em hardware (depende da emulação via compute R-003).')
    if (!f.rebar) limitacoes.push('Sem Resizable BAR (impede janelas de memória na VRAM quando cheia).')
    if (f.vram_gb != null && f.vram_gb <= 4) limitacoes.push(`VRAM limitada (${f.vram}): requer perfil low estável (R-005).`)
    if (f.onda === '32') limitacoes.push('Tamanho de onda 32: shaders compute pensados para onda 64 requerem atenção.')
  }

  // 3.5 Problemas e soluções + descartados (O que não funcionou)
  const receitasFalhas = problemsAndSolutions.filter((x) => x.statusNaPlaca === 'falhou')
  const descartadosRelacionados = []
  for (const item of naoFunciona) {
    const txt = `${item.tentado} ${item.resultado}`.toLowerCase()
    const isRefMotor = item.tentado.toLowerCase().startsWith('motor de referência')
    const mentionsOtherSpecificGpu =
      (txt.includes('rx 550') && placa.slug !== 'rx-550') ||
      (txt.includes('rtx 3060 ti') && placa.slug !== 'rtx-3060-ti')

    if (txt.includes(shortName) || txt.includes(fullNameLower)) {
      descartadosRelacionados.push({ ...item, escopo: 'Nesta placa' })
    } else if (f && f.rebar === false && txt.includes('resizable bar')) {
      descartadosRelacionados.push({ ...item, escopo: 'Hardware sem Resizable BAR' })
    } else if (f && f.onda === '32' && txt.includes('wave32')) {
      descartadosRelacionados.push({ ...item, escopo: 'GPU wave32' })
    } else if (isRefMotor && ((placa.motores || []).includes('Motor de referência') || placa.plataforma === 'nvidia')) {
      descartadosRelacionados.push({ ...item, escopo: 'Motor de referência' })
    } else if (!mentionsOtherSpecificGpu && !isRefMotor) {
      descartadosRelacionados.push({ ...item, escopo: 'Estudo geral (GambiarraLauncher)' })
    }
  }

  // 3.6 Estudos e investigações
  const studyLinksWanted = new Set()
  if (placa.plataforma === 'nvidia') studyLinksWanted.add('/devkit/nvidia')
  if (placa.plataforma === 'amd') studyLinksWanted.add('/devkit/amd')
  if (placa.plataforma === 'intel') studyLinksWanted.add('/devkit/intel')

  if (placa.plataforma === 'nvidia' || (placa.motores || []).includes('Motor de referência')) {
    studyLinksWanted.add('/estudos/tracker-rtx')
    studyLinksWanted.add('/estudos/motor-referencia')
    studyLinksWanted.add('/estudos/melhorias-motor')
  }
  if ((f && !f.mesh) || (placa.motores || []).includes('GambiarraLauncher') || placa.slug === 'rx-550' || placa.slug === 'rx-580') {
    studyLinksWanted.add('/estudos/quadro')
    studyLinksWanted.add('/estudos/memoria')
    studyLinksWanted.add('/estudos/cena-preta')
    studyLinksWanted.add('/estudos/compatibilidade')
  }
  for (const r of relatorios) {
    if (r.url && r.url.startsWith('/')) {
      studyLinksWanted.add(r.url)
    }
  }
  const estudosRelacionados = studyCatalog.filter((s) => studyLinksWanted.has(s.link))

  return {
    visaoGeral: {
      ficha: f,
      situacaoStatus,
      metaPct,
      autoresCount: (placa.autores || []).length,
      relatoriosCount: relatorios.length,
      motores: placa.motores || [],
      ultimo: placa.ultimo || null,
    },
    configuracoes: {
      melhor: placa.melhor || null,
      alvoNativo,
      confirmados,
      pendentes,
      naoAplicaveis,
    },
    testesDesempenho: {
      relatoriosOk,
      relatoriosFalhos,
      relatoriosEmInvestigacao,
      melhor: placa.melhor || null,
      tipico: placa.tipico ?? null,
      comparativos: crossRefs,
    },
    compatibilidade: {
      ficha: f,
      limitacoes,
      receitasAplicaveis: problemsAndSolutions,
      naoAplicaveis,
    },
    problemasSolucoes: {
      problemas: problemsAndSolutions,
      receitasFalhas,
      relatoriosFalhos,
      descartadosRelacionados,
    },
    estudosInvestigacoes: {
      estudosRelacionados,
      crossRefs,
      relatoriosEmInvestigacao,
    },
    historicoDocumentacao: {
      relatorios,
      pastaColaborador: `colaboradores/${placa.plataforma}/${placa.slug}/`,
    },
    // Aliases mantidos para retrocompatibilidade interna
    deuCerto: { confirmados, pendentes, relatoriosOk },
    naoDeuCerto: { receitasFalhas, relatoriosFalhos, descartadosRelacionados },
    estudos: { relatorios, estudosRelacionados, crossRefs },
  }
}

/**
 * Consolida a central de Resultados (Seção 3.3 Testes e Validação) sem duplicar dados.
 */
export function buildResultsLedger(dados, naoFunciona = []) {
  const relatorios = (dados?.relatorios || []).map((r) => ({
    ...r,
    statusKey: classifyResultStatus(r.estado || r.resultado),
  }))

  const aprovados = relatorios.filter((r) => r.statusKey === 'comprovado' || r.statusKey === 'experimental')
  const reprovados = relatorios.filter((r) => r.statusKey === 'reprovado')
  const emInvestigacao = relatorios.filter((r) => r.statusKey === 'investigacao')
  const pendentes = dados?.pedidos || []

  const placasComparativo = filterAndSortGpus(dados?.placas || [], { vendor: 'all', sort: 'fps' }).map((p) => ({
    slug: p.slug,
    nome: p.nome,
    plataforma: p.plataforma,
    arquitetura: p.ficha?.arquitetura || '—',
    fpsReal: p.melhor?.fps_real ?? null,
    fpsExibido: p.melhor?.fps_exibido ?? null,
    motor: p.melhor?.motor || '—',
    relatoriosCount: p.relatorios.length,
    statusKey: classifyResultStatus(p.confianca),
  }))

  return {
    aprovados,
    reprovados,
    emInvestigacao,
    pendentes,
    descartadosGerais: naoFunciona,
    placasComparativo,
    historico: relatorios,
  }
}
