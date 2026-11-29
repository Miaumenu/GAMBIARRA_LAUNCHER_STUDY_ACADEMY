import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { montar, llms, NOME_PLATAFORMA, PLATAFORMAS } from '../../scripts/relatorios.mjs'

const dados = montar()
const placas = PLATAFORMAS.map((p) => ({
  text: NOME_PLATAFORMA[p],
  items: dados.placas.filter((x) => x.plataforma === p).map((x) => ({ text: x.nome, link: `/placas/${x.slug}` })),
})).filter((g) => g.items.length)

const estudos = [
  {
    text: 'Visão geral',
    items: [
      { text: 'Visão geral', link: '/estudos/visao-geral' },
      { text: 'Métodos e procedência', link: '/estudos/metodos' },
    ],
  },
  {
    text: 'Resultados (RX 550)',
    items: [
      { text: 'Compatibilidade', link: '/estudos/compatibilidade' },
      { text: 'Onde vai o quadro', link: '/estudos/quadro' },
      { text: 'Memória', link: '/estudos/memoria' },
      { text: 'Cena preta e fator de lux', link: '/estudos/cena-preta' },
      { text: 'Cache, FSR e telas de abertura', link: '/estudos/cache-fsr-abertura' },
      { text: 'CPU, iluminação e exportação', link: '/estudos/cpu-fallback' },
    ],
  },
  {
    text: 'Motor de referência (RTX)',
    items: [
      { text: 'Motor e ecossistema', link: '/estudos/motor-referencia' },
      { text: 'Tracker de testes', link: '/estudos/tracker-rtx' },
      { text: 'Melhorias e redução de RAM', link: '/estudos/melhorias-motor' },
    ],
  },
  {
    text: 'Análise',
    items: [
      { text: 'Hipóteses e validade', link: '/estudos/hipoteses' },
      { text: 'Roteiro e conclusão', link: '/estudos/conclusao' },
    ],
  },
]

const outrasFrentes = {
  text: 'Outras frentes',
  items: [
    { text: 'Native: portar, não emular', link: '/nativo/' },
    { text: 'Devkit: Xbox GDK', link: '/devkit/' },
  ],
}

const funciona = [
  {
    text: 'O que funciona',
    items: [
      { text: 'Todas as receitas', link: '/funciona/' },
      { text: 'R-001 Agility SDK', link: '/funciona/r-001-agility-sdk' },
      { text: 'R-002 DLLs reais', link: '/funciona/r-002-dlls-reais' },
      { text: 'R-003 Emulação de mesh', link: '/funciona/r-003-emulacao-mesh' },
      { text: 'R-004 Resolução interna', link: '/funciona/r-004-resolucao-interna' },
      { text: 'R-005 Perfil low estável', link: '/funciona/r-005-perfil-low' },
      { text: 'R-006 Diagnóstico da cena preta', link: '/funciona/r-006-light-probe' },
    ],
  },
  { text: 'Não funciona', items: [{ text: 'Já testado e descartado', link: '/funciona/nao-funciona' }] },
]

const devkit = [
  {
    text: 'Devkit: Xbox GDK',
    items: [
      { text: 'Visão geral do devkit', link: '/devkit/' },
      { text: 'Fontes públicas por problema', link: '/devkit/fontes-publicas' },
    ],
  },
  {
    text: 'Por fabricante',
    items: [
      { text: 'AMD (Radeon)', link: '/devkit/amd' },
      { text: 'NVIDIA (GeForce)', link: '/devkit/nvidia' },
      { text: 'Intel (Arc e integradas)', link: '/devkit/intel' },
    ],
  },
]

const problemas = [
  {
    text: 'Problemas comuns',
    items: [
      { text: 'Todos os problemas', link: '/problemas/' },
      { text: 'Tela preta', link: '/problemas/tela-preta' },
      { text: 'Tela cinza', link: '/problemas/tela-cinza' },
      { text: 'Shaders', link: '/problemas/shaders' },
      { text: 'Crash', link: '/problemas/crash' },
    ],
  },
]

const nativo = [
  {
    text: 'Native (portar, não emular)',
    items: [
      { text: 'Painel do Native', link: '/nativo/' },
      { text: 'Tudo que foi mapeado', link: '/nativo/mapeado' },
      { text: 'Decisões de arquitetura', link: '/nativo/decisoes' },
      { text: 'Auditorias e correções', link: '/nativo/auditorias' },
      { text: 'O que falta mapear', link: '/nativo/a-mapear' },
      { text: 'Diário da sessão', link: '/nativo/diario-sessao' },
    ],
  },
]

const colaborar = [
  {
    text: 'Colaborar',
    items: [
      { text: 'Como participar', link: '/colaborar/' },
      { text: 'Regras', link: '/colaborar/regras' },
      { text: 'Protocolo de testes', link: '/colaborar/protocolo' },
      { text: 'Arquivos e modelo', link: '/colaborar/arquivos' },
      { text: 'Colaboradores', link: '/colaborar/colaboradores' },
    ],
  },
]

export default defineConfig({
  lang: 'pt-BR',
  title: 'GambiarraLauncher',
  description: 'Estudos abertos do GambiarraLauncher: rodar um título de Xbox Series em PCs de vários hardwares, rumo a 30 fps.',
  base: '/GAMBIARRA_LAUNCHER_STUDY_ACADEMY/',
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['**/painel-tracker.html'],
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
      { text: 'O que funciona', link: '/funciona/', activeMatch: '/funciona/' },
      { text: 'Placas', link: '/placas/', activeMatch: '/placas/' },
      { text: 'Problemas', link: '/problemas/', activeMatch: '/problemas/' },
      {
        text: 'Estudos',
        activeMatch: '/(estudos|devkit)/',
        items: [
          { text: 'Estudos do relatório', link: '/estudos/visao-geral', activeMatch: '/estudos/' },
          { text: 'Devkit: Xbox GDK', link: '/devkit/', activeMatch: '/devkit/' },
        ],
      },
      { text: 'Native', link: '/nativo/', activeMatch: '/nativo/' },
      { text: 'Colaborar', link: '/colaborar/', activeMatch: '/colaborar/' },
      {
        text: 'Mais',
        items: [
          { text: 'Pedidos de teste', link: '/pedidos' },
          { text: 'Hardware', link: '/hardware' },
          { text: 'Referências', link: '/referencias' },
        ],
      },
    ],
    sidebar: {
      '/estudos/': [...estudos, outrasFrentes],
      '/nativo/': nativo,
      '/funciona/': funciona,
      '/devkit/': devkit,
      '/problemas/': problemas,
      '/colaborar/': colaborar,
      '/placas/': [{ text: 'Placas', items: [{ text: 'Todas as placas', link: '/placas/' }, { text: 'Pedidos de teste', link: '/pedidos' }] }, ...placas],
      '/pedidos': [{ text: 'Placas', items: [{ text: 'Todas as placas', link: '/placas/' }, { text: 'Pedidos de teste', link: '/pedidos' }] }, ...placas],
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
