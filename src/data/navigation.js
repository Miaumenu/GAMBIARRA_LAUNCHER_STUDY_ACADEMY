import studyData from 'virtual:study-data'

const { dados } = studyData

const L = (id, label, link, extra = {}) => ({
  id,
  label,
  link,
  ...extra,
})

const G = (id, label, ic, children, extra = {}) => ({
  id,
  label,
  ic,
  children,
  ...extra,
})

export const GPU_STANDARD_SECTIONS = [
  { id: 'visao-geral', hash: '#visao-geral', label: 'Visão geral', ic: 'layout-dashboard' },
  { id: 'configuracoes', hash: '#configuracoes', label: 'Configurações', ic: 'settings' },
  { id: 'testes-desempenho', hash: '#testes-desempenho', label: 'Testes e desempenho', ic: 'gauge' },
  { id: 'compatibilidade', hash: '#compatibilidade', label: 'Compatibilidade', ic: 'shield-check' },
  { id: 'problemas-solucoes', hash: '#problemas-solucoes', label: 'Problemas e soluções', ic: 'bug' },
  { id: 'estudos-investigacoes', hash: '#estudos-investigacoes', label: 'Estudos e investigações', ic: 'microscope' },
  { id: 'historico-documentacao', hash: '#historico-documentacao', label: 'Histórico e documentação', ic: 'history' },
]

export function resolveGpuSectionHash(hashStr) {
  const clean = String(hashStr || '').replace(/^#/, '')
  if (!clean) return 'visao-geral'
  const legacyMap = {
    ficha: 'visao-geral',
    melhor: 'configuracoes',
    'deu-certo': 'configuracoes',
    'nao-deu-certo': 'problemas-solucoes',
    'estudos-placa': 'estudos-investigacoes',
    relatos: 'historico-documentacao',
    'referencias-cruzadas': 'estudos-investigacoes',
  }
  const normalized = legacyMap[clean] || clean
  const exists = GPU_STANDARD_SECTIONS.some((s) => s.id === normalized)
  return exists ? normalized : 'visao-geral'
}

const GPU_ORDER = {
  nvidia: ['rtx-3060-ti', 'rtx-4060-ti', 'rtx-3070-ti', 'rtx-3080'],
  amd: ['rx-550', 'rx-580', 'rx-7600'],
}

function buildGpuNodesForVendor(vendor) {
  const order = GPU_ORDER[vendor] || []
  const list = dados.placas
    .filter((p) => p.plataforma === vendor)
    .sort((a, b) => {
      const ia = order.indexOf(a.slug)
      const ib = order.indexOf(b.slug)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.nome.localeCompare(b.nome)
    })

  return list.map((p) => {
    const shortName = p.nome.replace(/^GeForce\s+|^Radeon\s+/i, '')
    return {
      id: `gpu-${p.slug}`,
      label: shortName,
      fullLabel: p.nome,
      link: `/placas/${p.slug}`,
      slug: p.slug,
      plataforma: p.plataforma,
      fps: p.melhor?.fps_real ?? null,
      isGpu: true,
      children: GPU_STANDARD_SECTIONS.map((sec) => ({
        id: `gpu-${p.slug}-${sec.id}`,
        label: sec.label,
        link: `/placas/${p.slug}${sec.hash}`,
        ic: sec.ic,
        isGpuSection: true,
        sectionId: sec.id,
      })),
    }
  })
}

export const SIDEBAR_TREE = [
  G('inicio', 'Início', 'house', [
    L('inicio-painel', 'Painel geral e medições', '/'),
    L('inicio-medicoes', 'Medições na tela inicial', '/#medicoes-e-resultados'),
  ], { link: '/' }),

  G('base-conhecimento', 'Base de conhecimento', 'book-open', [
    G('hardware', 'Hardware', 'monitor', [
      G('hardware-placas', 'Placas de vídeo', 'gpu', [
        G('hardware-nvidia', 'NVIDIA', null, buildGpuNodesForVendor('nvidia'), { isVendorGroup: true }),
        G('hardware-amd', 'AMD', null, buildGpuNodesForVendor('amd'), { isVendorGroup: true }),
      ]),
      G('hardware-docs', 'Documentação de hardware', 'file-text', [
        L('hw-todas', 'Todas as placas', '/placas/'),
        L('hw-especificacoes', 'Especificações e hardware', '/hardware'),
        L('hw-compat', 'Recursos suportados', '/hardware#o-que-cada-placa-tem-e-o-que-falta'),
        L('hw-metas', 'Limitações e metas por faixa', '/hardware#metas-por-faixa-proposta'),
        L('hw-matriz', 'Matriz receita × placa', '/hardware#matriz-receita--placa'),
      ]),
    ]),

    G('problemas', 'Problemas', 'bug', [
      G('problemas-graficos', 'Problemas gráficos', null, [
        L('prob-tela-preta-visual', 'Tela preta: guia visual', '/tela-preta/'),
        L('prob-tela-preta', 'Tela preta', '/problemas/tela-preta'),
        L('prob-tela-cinza', 'Tela cinza', '/problemas/tela-cinza'),
        L('prob-outros', 'Outros problemas de imagem', '/problemas/#outros-problemas'),
      ]),
      G('problemas-execucao', 'Problemas de execução', null, [
        L('prob-crash', 'Crash', '/problemas/crash'),
        L('prob-travamentos', 'Travamentos e redução de RAM', '/estudos/melhorias-motor'),
      ]),
      G('problemas-tecnicos', 'Problemas técnicos', null, [
        L('prob-shaders', 'Shaders', '/problemas/shaders'),
        L('prob-memoria', 'Memória', '/estudos/memoria'),
        L('prob-compatibilidade', 'Compatibilidade', '/estudos/compatibilidade'),
        L('prob-processamento', 'Processamento e CPU', '/estudos/cpu-fallback'),
      ]),
      G('problemas-indice', 'Índice de problemas', null, [
        L('prob-todos', 'Todos os problemas', '/problemas/'),
      ]),
    ]),

    G('solucoes', 'Soluções', 'wrench', [
      G('solucoes-guias', 'Guias e procedimentos', null, [
        L('sol-guia', 'Guia de resolução', '/resolver/'),
        L('sol-protocolo', 'Procedimentos e protocolo', '/colaborar/protocolo'),
      ]),
      G('solucoes-comprovadas', 'Soluções comprovadas', null, [
        L('sol-todas', 'Todas as receitas', '/funciona/'),
        L('sol-r001', 'R-001 Agility SDK', '/funciona/r-001-agility-sdk'),
        L('sol-r002', 'R-002 DLLs reais', '/funciona/r-002-dlls-reais'),
        L('sol-r003', 'R-003 Emulação de mesh', '/funciona/r-003-emulacao-mesh'),
        L('sol-r004', 'R-004 Resolução interna', '/funciona/r-004-resolucao-interna'),
        L('sol-r005', 'R-005 Perfil low estável', '/funciona/r-005-perfil-low'),
        L('sol-r006', 'R-006 Diagnóstico da cena preta', '/funciona/r-006-light-probe'),
      ]),
      G('solucoes-reprovadas', 'Soluções reprovadas', null, [
        L('sol-nao-funciona', 'Já testado e descartado', '/funciona/nao-funciona'),
      ]),
    ]),
  ]),

  G('pesquisa-desenvolvimento', 'Pesquisa e desenvolvimento', 'flask-conical', [
    G('projeto-native', 'Projeto Native', 'code-2', [
      L('nat-visao', 'Visão geral', '/nativo/'),
      L('nat-estado', 'Inicialização e estado', '/nativo/estado'),
      L('nat-porque', 'Por que nativo', '/nativo/por-que'),
      G('nat-planejamento', 'Roteiro e decisões', null, [
        L('nat-roteiro', 'Roteiro e fatias', '/nativo/roteiro'),
        L('nat-resultados', 'Resultados medidos', '/nativo/resultados'),
        L('nat-decisoes', 'Decisões de arquitetura (ADRs)', '/nativo/decisoes'),
        L('nat-auditorias', 'Auditorias e correções', '/nativo/auditorias'),
        L('nat-alvos', 'Alvo por placa', '/nativo/alvos'),
        L('nat-pendencias', 'Pendências (a mapear)', '/nativo/a-mapear'),
        L('nat-diario', 'Diário da sessão', '/nativo/diario-sessao'),
      ]),
      G('nat-arquitetura', 'Arquitetura D3D12.X', null, [
        L('nat-mapeado', 'Visão da arquitetura', '/nativo/mapeado'),
        L('nat-superficie', 'Superfície D3D12.X', '/nativo/arquitetura/superficie'),
        L('nat-memoria', 'Modelo de memória', '/nativo/arquitetura/memoria'),
        L('nat-remendos', 'Os três remendos', '/nativo/arquitetura/remendos'),
        L('nat-shaders', 'Shaders', '/nativo/arquitetura/shaders'),
        L('nat-formatos', 'Formatos', '/nativo/arquitetura/formatos'),
        L('nat-raytracing', 'Ray tracing e BVH', '/nativo/arquitetura/raytracing'),
        L('nat-comparacao', 'Comparação com outro fork', '/nativo/arquitetura/comparacao'),
      ]),
    ]),

    G('engenharia-reversa', 'Engenharia reversa', 'binary', [
      L('er-executavel', 'O executável por dentro', '/nativo/arquitetura/executavel'),
      L('er-identidade', 'Identidade e imports', '/nativo/arquitetura/identidade'),
      L('er-dlls', 'Mapa de DLLs', '/arquitetura/dlls'),
      L('er-metodos', 'Métodos e procedência', '/estudos/metodos'),
    ]),

    G('emulacao', 'Emulação', 'cpu', [
      L('emu-visao', 'Visão geral', '/estudos/visao-geral'),
      L('emu-compat', 'Compatibilidade', '/estudos/compatibilidade'),
      L('emu-quadro', 'Onde vai o quadro', '/estudos/quadro'),
      L('emu-wave-tiers', 'Wave32/64 e tiers (RX 550)', '/estudos/wave-e-tiers'),
      L('emu-memoria', 'Memória', '/estudos/memoria'),
      L('emu-cena-preta', 'Cena preta e fator de lux', '/estudos/cena-preta'),
      L('emu-cache-fsr', 'Cache, FSR e telas de abertura', '/estudos/cache-fsr-abertura'),
      L('emu-cpu-fallback', 'CPU, iluminação e exportação', '/estudos/cpu-fallback'),
    ]),

    G('motor-rtx', 'Motor RTX', 'gauge', [
      L('rtx-motor', 'Motor e ecossistema', '/estudos/motor-referencia'),
      L('rtx-tracker', 'Tracker de testes', '/estudos/tracker-rtx'),
      L('rtx-melhorias', 'Melhorias e redução de RAM', '/estudos/melhorias-motor'),
    ]),

    G('tecnologias-xbox', 'Tecnologias Xbox', 'gamepad-2', [
      L('xbox-devkit', 'Visão geral do devkit', '/devkit/'),
      L('xbox-amd', 'AMD (Radeon)', '/devkit/amd'),
      L('xbox-nvidia', 'NVIDIA (GeForce)', '/devkit/nvidia'),
      L('xbox-intel', 'Intel (Arc e integradas)', '/devkit/intel'),
      L('xbox-fontes', 'Fontes públicas por problema', '/devkit/fontes-publicas'),
    ]),

    G('arquitetura-traducao', 'Arquitetura e tradução', 'network', [
      L('arq-visao', 'Camada de tradução', '/arquitetura/'),
      L('arq-camadas', 'As quatro camadas', '/arquitetura/camadas'),
      L('arq-dlls', 'Mapa de DLLs', '/arquitetura/dlls'),
      L('arq-verificacao', 'Verificação e validação', '/arquitetura/verificacao'),
      L('arq-ambiente', 'Ambiente e técnicas', '/arquitetura/ambiente'),
      L('arq-roteiro', 'Ferramentas, roteiro e riscos', '/arquitetura/roteiro'),
    ]),

    G('indice-pesquisas', 'Índice de pesquisas', 'library', [
      L('pesq-indice', 'Todos os estudos', '/pesquisa/'),
      L('pesq-hipoteses', 'Hipóteses e validade', '/estudos/hipoteses'),
      L('pesq-conclusao', 'Roteiro e conclusão', '/estudos/conclusao'),
      L('pesq-referencias', 'Referências e variáveis', '/referencias'),
    ]),
  ]),

  G('testes-validacao', 'Testes e validação', 'clipboard-check', [
    G('testes-solicitacoes', 'Solicitações', 'test-tube', [
      L('test-pedidos', 'Pedidos de teste', '/pedidos'),
      L('test-participar', 'Como participar', '/colaborar/'),
    ]),
    G('testes-execucao', 'Execução', 'file-text', [
      L('test-protocolo', 'Protocolo de testes', '/colaborar/protocolo'),
      L('test-regras', 'Regras de envio', '/colaborar/regras'),
      L('test-arquivos', 'Arquivos e modelo', '/colaborar/arquivos'),
    ]),
    G('testes-resultados', 'Resultados', 'chart-no-axes-combined', [
      L('res-central', 'Central de resultados', '/testes/'),
      L('res-aprovados', 'Aprovados', '/testes/#aprovados'),
      L('res-reprovados', 'Reprovados', '/testes/#reprovados'),
      L('res-pendentes', 'Pendentes', '/testes/#pendentes'),
      L('res-comparativo', 'Comparativo de GPUs', '/testes/#comparativo'),
      L('res-historico', 'Histórico completo', '/testes/#historico'),
    ]),
  ]),
]

export const SIDEBAR_FOOTER_TREE = G('comunidade-footer', 'Comunidade', 'users', [
  L('com-visao', 'Visão da área', '/comunidade/', { ic: 'users' }),
  L('com-colaboradores', 'Colaboradores', '/colaborar/colaboradores', { ic: 'user-round' }),
  L('com-participar', 'Como participar', '/colaborar/', { ic: 'git-pull-request' }),
  L('com-protocolo', 'Protocolo de testes', '/colaborar/protocolo', { ic: 'clipboard-check' }),
  L('com-regras', 'Regras de contribuição', '/colaborar/regras', { ic: 'file-text' }),
  L('com-arquivos', 'Arquivos e modelo', '/colaborar/arquivos', { ic: 'package' }),
  L('com-hardware', 'Hardware de referência', '/hardware', { ic: 'monitor' }),
])

export const STUDY_CATALOG = [
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Visão geral', link: '/estudos/visao-geral', ic: 'compass' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Métodos e procedência', link: '/estudos/metodos', ic: 'microscope' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Compatibilidade', link: '/estudos/compatibilidade', ic: 'shield' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Onde vai o quadro', link: '/estudos/quadro', ic: 'gauge' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Wave32/64 e tiers (RX 550)', link: '/estudos/wave-e-tiers', ic: 'cpu' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Memória', link: '/estudos/memoria', ic: 'hard-drive' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Cena preta e fator de lux', link: '/estudos/cena-preta', ic: 'monitor-off' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'Cache, FSR e telas de abertura', link: '/estudos/cache-fsr-abertura', ic: 'zap' },
  { group: 'emulacao', groupLabel: 'Emulação', title: 'CPU, iluminação e exportação', link: '/estudos/cpu-fallback', ic: 'cpu' },

  { group: 'rtx', groupLabel: 'Motor RTX', title: 'Motor e ecossistema', link: '/estudos/motor-referencia', ic: 'layers' },
  { group: 'rtx', groupLabel: 'Motor RTX', title: 'Tracker de testes', link: '/estudos/tracker-rtx', ic: 'activity' },
  { group: 'rtx', groupLabel: 'Motor RTX', title: 'Melhorias e redução de RAM', link: '/estudos/melhorias-motor', ic: 'sliders' },

  { group: 'devkit', groupLabel: 'Devkit GDK', title: 'Visão geral do devkit', link: '/devkit/', ic: 'book' },
  { group: 'devkit', groupLabel: 'Devkit GDK', title: 'AMD (Radeon)', link: '/devkit/amd', ic: 'cpu' },
  { group: 'devkit', groupLabel: 'Devkit GDK', title: 'NVIDIA (GeForce)', link: '/devkit/nvidia', ic: 'cpu' },
  { group: 'devkit', groupLabel: 'Devkit GDK', title: 'Intel (Arc e integradas)', link: '/devkit/intel', ic: 'cpu' },
  { group: 'devkit', groupLabel: 'Devkit GDK', title: 'Fontes públicas por problema', link: '/devkit/fontes-publicas', ic: 'file-code' },

  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'Camada de tradução', link: '/arquitetura/', ic: 'layers' },
  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'As quatro camadas', link: '/arquitetura/camadas', ic: 'git-branch' },
  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'Mapa de DLLs', link: '/arquitetura/dlls', ic: 'file-code' },
  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'Verificação e validação', link: '/arquitetura/verificacao', ic: 'check-circle' },
  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'Ambiente e técnicas', link: '/arquitetura/ambiente', ic: 'terminal' },
  { group: 'arquitetura', groupLabel: 'Arquitetura', title: 'Ferramentas, roteiro e riscos', link: '/arquitetura/roteiro', ic: 'wrench' },

  { group: 'analise', groupLabel: 'Análise', title: 'Hipóteses e validade', link: '/estudos/hipoteses', ic: 'scale' },
  { group: 'analise', groupLabel: 'Análise', title: 'Roteiro e conclusão', link: '/estudos/conclusao', ic: 'checklist' },
]

export const TOP_NAV = [
  { text: 'Início', link: '/', section: 'inicio' },
  { text: 'Docs', link: '/pesquisa/', section: 'pesquisa' },
  { text: 'Tela preta', link: '/tela-preta/', section: 'telapreta' },
  { text: 'Native', link: '/nativo/', section: 'nativo' },
]

function normalizeTarget(route, activeHash = '') {
  const cleanRoute = route || '/'
  if (cleanRoute.startsWith('/placas/') && cleanRoute !== '/placas/' && activeHash) {
    const resolved = resolveGpuSectionHash(activeHash)
    return `${cleanRoute}#${resolved}`
  }
  return activeHash ? `${cleanRoute}${activeHash}` : cleanRoute
}

function findNodePath(nodes, targetFull, targetRoute, bestMatch = { exact: null, routeOnly: null }, trail = []) {
  for (const node of nodes) {
    const currentTrail = [...trail, node]
    if (node.link) {
      if (node.link === targetFull && !bestMatch.exact) {
        bestMatch.exact = currentTrail
      }
      if (node.link === targetRoute && !bestMatch.routeOnly) {
        bestMatch.routeOnly = currentTrail
      }
    }
    if (node.children?.length) {
      findNodePath(node.children, targetFull, targetRoute, bestMatch, currentTrail)
    }
  }
  return bestMatch
}

export function getActiveTreePath(route, activeHash = '') {
  const targetRoute = route || '/'
  const targetFull = normalizeTarget(targetRoute, activeHash)
  const allRoots = [...SIDEBAR_TREE, SIDEBAR_FOOTER_TREE]
  const found = findNodePath(allRoots, targetFull, targetRoute)
  return found.exact || found.routeOnly || []
}

export function getAncestorIdsForRoute(route, activeHash = '') {
  const pathNodes = getActiveTreePath(route, activeHash)
  return pathNodes.map((n) => n.id)
}

export function getBreadcrumbTrail(route, activeHash = '', pageTitle = '') {
  const pathNodes = getActiveTreePath(route, activeHash)
  const crumbs = [{ label: 'Início', link: '/' }]

  for (let i = 0; i < pathNodes.length; i++) {
    const node = pathNodes[i]
    if (node.id === 'inicio' || node.id === 'inicio-painel') continue
    const label = node.fullLabel || node.label
    const isLast = i === pathNodes.length - 1
    crumbs.push({
      label: isLast && pageTitle && !node.isGpuSection ? pageTitle : label,
      link: node.link || null,
    })
  }

  if (crumbs.length === 1 && pageTitle && route !== '/') {
    crumbs.push({ label: pageTitle, link: route })
  }

  return crumbs
}

export function getSectionKey(route) {
  if (!route || route === '/') return 'inicio'
  if (route.startsWith('/placas') || route.startsWith('/hardware')) return 'placas'
  if (route.startsWith('/tela-preta')) return 'telapreta'
  if (route.startsWith('/problemas')) return 'problemas'
  if (route.startsWith('/resolver') || route.startsWith('/funciona')) return 'resolver'
  if (route.startsWith('/nativo')) return 'nativo'
  if (route.startsWith('/arquitetura')) return 'arquitetura'
  if (route.startsWith('/pesquisa') || route.startsWith('/estudos') || route.startsWith('/devkit') || route.startsWith('/referencias')) return 'pesquisa'
  if (route.startsWith('/testes') || route.startsWith('/pedidos')) return 'testes'
  if (route.startsWith('/comunidade') || route.startsWith('/colaborar')) return 'comunidade'
  return 'placas'
}

export function getSectionLabel(key) {
  const map = {
    inicio: 'Início',
    placas: 'Hardware e placas',
    problemas: 'Problemas',
    resolver: 'Soluções',
    nativo: 'Projeto Native',
    pesquisa: 'Pesquisa e desenvolvimento',
    arquitetura: 'Arquitetura e tradução',
    testes: 'Testes e validação',
    comunidade: 'Comunidade',
  }
  return map[key] || 'Documentação'
}

function flattenNavLeaves(nodes, list = []) {
  for (const n of nodes) {
    if (n.link && !n.link.includes('#') && !n.isGpuSection && n.link !== '/') {
      if (!list.some((x) => x.link === n.link)) {
        list.push({ text: n.fullLabel || n.label, link: n.link })
      }
    }
    if (n.children?.length && !n.isGpu) {
      flattenNavLeaves(n.children, list)
    }
  }
  return list
}

const ORDERED_DOC_ROUTES = flattenNavLeaves([...SIDEBAR_TREE, SIDEBAR_FOOTER_TREE])

export function getPrevNext(route) {
  const idx = ORDERED_DOC_ROUTES.findIndex((i) => i.link === route)
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? ORDERED_DOC_ROUTES[idx - 1] : null,
    next: idx < ORDERED_DOC_ROUTES.length - 1 ? ORDERED_DOC_ROUTES[idx + 1] : null,
  }
}
