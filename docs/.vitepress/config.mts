import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { montar, llms, NOME_PLATAFORMA, PLATAFORMAS } from '../../scripts/relatorios.mjs'

const dados = montar()
const placas = PLATAFORMAS.map((p) => ({
  text: NOME_PLATAFORMA[p],
  items: dados.placas.filter((x) => x.plataforma === p).map((x) => ({ text: x.nome, link: `/placas/${x.slug}` })),
})).filter((g) => g.items.length)

// ===== Barras laterais por área =====
const L = (text, link, extra = {}) => ({ text, link, ...extra })

// Resolver: receitas, problemas comuns e o que não funciona
const resolver = [
  { text: 'Resolver', items: [L('Visão da área', '/resolver/')] },
  {
    text: 'Receitas',
    collapsed: false,
    items: [
      L('Todas as receitas', '/funciona/'),
      L('R-001 Agility SDK', '/funciona/r-001-agility-sdk'),
      L('R-002 DLLs reais', '/funciona/r-002-dlls-reais'),
      L('R-003 Emulação de mesh', '/funciona/r-003-emulacao-mesh'),
      L('R-004 Resolução interna', '/funciona/r-004-resolucao-interna'),
      L('R-005 Perfil low estável', '/funciona/r-005-perfil-low'),
      L('R-006 Diagnóstico da cena preta', '/funciona/r-006-light-probe'),
    ],
  },
  {
    text: 'Problemas comuns',
    collapsed: false,
    items: [
      L('Todos os problemas', '/problemas/'),
      L('Tela preta', '/problemas/tela-preta'),
      L('Tela cinza', '/problemas/tela-cinza'),
      L('Shaders', '/problemas/shaders'),
      L('Crash', '/problemas/crash'),
    ],
  },
  { text: 'Não funciona', collapsed: false, items: [L('Já testado e descartado', '/funciona/nao-funciona')] },
]

// Native: documentação com seções e subseções
const nativo = [
  {
    text: 'Introdução',
    items: [L('Visão geral', '/nativo/'), L('Por que nativo', '/nativo/por-que'), L('Estado e bloqueio', '/nativo/estado')],
  },
  {
    text: 'Arquitetura',
    collapsed: false,
    items: [
      L('Visão da arquitetura', '/nativo/mapeado'),
      L('Identidade e imports', '/nativo/arquitetura/identidade'),
      L('Superfície D3D12.X', '/nativo/arquitetura/superficie'),
      L('Modelo de memória', '/nativo/arquitetura/memoria'),
      L('Os três remendos', '/nativo/arquitetura/remendos'),
      L('Shaders', '/nativo/arquitetura/shaders'),
      L('Formatos', '/nativo/arquitetura/formatos'),
      L('Ray tracing e BVH', '/nativo/arquitetura/raytracing'),
      L('O executável por dentro', '/nativo/arquitetura/executavel'),
      L('Comparação com outro fork', '/nativo/arquitetura/comparacao'),
    ],
  },
  {
    text: 'Decisões e qualidade',
    collapsed: false,
    items: [L('Decisões de arquitetura (ADRs)', '/nativo/decisoes'), L('Auditorias e correções', '/nativo/auditorias')],
  },
  {
    text: 'Roteiro',
    collapsed: false,
    items: [
      L('Fatias', '/nativo/roteiro'),
      L('Resultados medidos', '/nativo/resultados'),
      {
        text: 'Pendências',
        link: '/nativo/a-mapear',
        collapsed: true,
        items: [
          L('Bloqueio atual', '/nativo/a-mapear#_0-bloqueio-atual'),
          L('Fatia 3: primeira tela', '/nativo/a-mapear#_1-fatia-3-—-fechar-a-primeira-tela'),
          L('Entrada', '/nativo/a-mapear#_2-entrada-—-sair-da-tela-inicial'),
          L('Fatia 4: envio e cercas', '/nativo/a-mapear#_3-fatia-4-—-envio-e-cercas'),
          L('Fatia 5: shaders', '/nativo/a-mapear#_4-fatia-5-—-shaders-100-do-zero'),
          L('Fatia 6: streaming', '/nativo/a-mapear#_5-fatia-6-—-streaming-nativo'),
          L('Fatia 8: ray tracing', '/nativo/a-mapear#_6-fatia-8-—-ray-tracing'),
          L('Alvo RX 550', '/nativo/a-mapear#_7-ajuste-de-alvo-—-rx-550-amd-gcn4-2-gb'),
        ],
      },
      L('Alvo por placa', '/nativo/alvos'),
    ],
  },
  { text: 'Diário', collapsed: false, items: [L('Da emulação à virada nativa', '/nativo/diario-sessao')] },
]

// Pesquisa: estudos da emulação, motor de referência e devkit
const pesquisa = [
  { text: 'Pesquisa', items: [L('Visão da área', '/pesquisa/')] },
  {
    text: 'Emulação (GambiarraLauncher)',
    collapsed: false,
    items: [
      L('Visão geral', '/estudos/visao-geral'),
      L('Métodos e procedência', '/estudos/metodos'),
      L('Compatibilidade', '/estudos/compatibilidade'),
      L('Onde vai o quadro', '/estudos/quadro'),
      L('Memória', '/estudos/memoria'),
      L('Cena preta e fator de lux', '/estudos/cena-preta'),
      L('Cache, FSR e telas de abertura', '/estudos/cache-fsr-abertura'),
      L('CPU, iluminação e exportação', '/estudos/cpu-fallback'),
    ],
  },
  {
    text: 'Motor de referência (RTX)',
    collapsed: true,
    items: [
      L('Motor e ecossistema', '/estudos/motor-referencia'),
      L('Tracker de testes', '/estudos/tracker-rtx'),
      L('Melhorias e redução de RAM', '/estudos/melhorias-motor'),
    ],
  },
  {
    text: 'Devkit: Xbox GDK',
    collapsed: true,
    items: [
      L('Visão geral do devkit', '/devkit/'),
      L('AMD (Radeon)', '/devkit/amd'),
      L('NVIDIA (GeForce)', '/devkit/nvidia'),
      L('Intel (Arc e integradas)', '/devkit/intel'),
      L('Fontes públicas por problema', '/devkit/fontes-publicas'),
    ],
  },
  {
    text: 'Análise',
    collapsed: true,
    items: [L('Hipóteses e validade', '/estudos/hipoteses'), L('Roteiro e conclusão', '/estudos/conclusao')],
  },
]

// Camada de tradução: estudo de arquitetura da emulação
const arquitetura = [
  {
    text: 'Camada de tradução',
    items: [
      L('Visão geral', '/arquitetura/'),
      L('As quatro camadas', '/arquitetura/camadas'),
      L('Mapa de DLLs', '/arquitetura/dlls'),
      L('Verificação e validação', '/arquitetura/verificacao'),
      L('Ambiente e técnicas', '/arquitetura/ambiente'),
      L('Ferramentas, roteiro e riscos', '/arquitetura/roteiro'),
    ],
  },
  {
    text: 'Ver também',
    collapsed: false,
    items: [
      L('Arquitetura e mapeamento', '/nativo/mapeado'),
      L('Native: portar, não emular', '/nativo/'),
    ],
  },
]

// Comunidade: colaborar, pedidos e referência
const comunidade = [
  { text: 'Comunidade', items: [L('Visão da área', '/comunidade/')] },
  {
    text: 'Participar',
    collapsed: false,
    items: [
      L('Como participar', '/colaborar/'),
      L('Regras', '/colaborar/regras'),
      L('Protocolo de testes', '/colaborar/protocolo'),
      L('Arquivos e modelo', '/colaborar/arquivos'),
    ],
  },
  {
    text: 'Pessoas e pedidos',
    collapsed: false,
    items: [L('Colaboradores', '/colaborar/colaboradores'), L('Pedidos de teste', '/pedidos')],
  },
  { text: 'Referência', collapsed: false, items: [L('Hardware', '/hardware'), L('Referências e variáveis', '/referencias')] },
]

const placasLateral = [
  { text: 'Placas', items: [L('Todas as placas', '/placas/'), L('Pedidos de teste', '/pedidos')] },
  ...placas.map((g) => ({ ...g, collapsed: false })),
]

export default defineConfig({
  lang: 'pt-BR',
  title: 'GambiarraLauncher',
  description: 'Estudos abertos do GambiarraLauncher: rodar um título de Xbox Series em PCs de vários hardwares, rumo a 30 fps.',
  base: '/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['**/painel-tracker.html'],
  vite: {
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
  },
  transformPageData(pageData) {
    if (pageData.params?.title) pageData.title = pageData.params.title
  },
  // Dados para IA e para quem quiser analisar: tudo o que foi testado, por quem, em qual placa.
  buildEnd({ outDir }) {
    const d = montar()
    fs.writeFileSync(path.join(outDir, 'dados.json'), JSON.stringify(d, null, 2))
    fs.writeFileSync(path.join(outDir, 'llms.txt'), llms(d))
  },
  head: [
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:ital,wght@0,400;0,600;1,400&display=swap' }],
    ['meta', { name: 'theme-color', content: '#2a5bd7' }],
  ],
  themeConfig: {
    siteTitle: 'GambiarraLauncher',
    nav: [
      { text: 'Placas', link: '/placas/', activeMatch: '/placas/' },
      {
        text: 'Resolver',
        activeMatch: '/(resolver|funciona|problemas)/',
        items: [
          { text: 'Receitas', link: '/funciona/' },
          { text: 'Problemas comuns', link: '/problemas/' },
          { text: 'Não funciona', link: '/funciona/nao-funciona' },
        ],
      },
      { text: 'Native', link: '/nativo/', activeMatch: '/nativo/' },
      {
        text: 'Pesquisa',
        activeMatch: '/(pesquisa|estudos|devkit)/',
        items: [
          { text: 'Emulação: estudos', link: '/estudos/visao-geral' },
          { text: 'Camada de tradução', link: '/arquitetura/' },
          { text: 'Devkit: Xbox GDK', link: '/devkit/' },
          { text: 'Motor de referência', link: '/estudos/motor-referencia' },
          { text: 'Hipóteses e conclusão', link: '/estudos/hipoteses' },
        ],
      },
      {
        text: 'Comunidade',
        activeMatch: '/(comunidade|colaborar|pedidos|hardware|referencias)',
        items: [
          { text: 'Como participar', link: '/colaborar/' },
          { text: 'Colaboradores', link: '/colaborar/colaboradores' },
          { text: 'Pedidos de teste', link: '/pedidos' },
          { text: 'Regras', link: '/colaborar/regras' },
          { text: 'Hardware e referências', link: '/hardware' },
        ],
      },
    ],
    sidebar: {
      '/resolver/': resolver,
      '/funciona/': resolver,
      '/problemas/': resolver,
      '/nativo/': nativo,
      '/pesquisa/': pesquisa,
      '/arquitetura/': arquitetura,
      '/estudos/': pesquisa,
      '/devkit/': pesquisa,
      '/comunidade/': comunidade,
      '/colaborar/': comunidade,
      '/pedidos': comunidade,
      '/hardware': comunidade,
      '/referencias': comunidade,
      '/placas/': placasLateral,
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY' }],
    editLink: {
      pattern: 'https://github.com/Miaumenu/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/edit/main/docs/:path',
      text: 'Sugerir mudança nesta página',
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar' },
          modal: {
            displayDetails: 'Mostrar detalhes',
            resetButtonTitle: 'Limpar busca',
            backButtonTitle: 'Fechar busca',
            noResultsText: 'Nada encontrado para',
            footer: { selectText: 'abrir', navigateText: 'navegar', closeText: 'fechar' },
          },
        },
      },
    },
    outline: { level: [2, 3], label: 'Nesta página' },
    docFooter: { prev: 'Anterior', next: 'Próximo' },
    lastUpdated: { text: 'Atualizado em', formatOptions: { dateStyle: 'short', timeStyle: 'short' } },
    darkModeSwitchLabel: 'Tema',
    lightModeSwitchTitle: 'Usar tema claro',
    darkModeSwitchTitle: 'Usar tema escuro',
    sidebarMenuLabel: 'Menu',
    returnToTopLabel: 'Voltar ao topo',
    langMenuLabel: 'Idioma',
    notFound: { title: 'Página não encontrada', quote: 'O endereço pode ter mudado com a nova organização do site.', linkText: 'Ir para o início' },
    footer: {
      message: 'Estudos abertos, feitos por colaboradores com hardwares diferentes. Nenhum material de console sob contrato é usado.',
      copyright: 'GambiarraLauncher · Study Academy',
    },
  },
})
