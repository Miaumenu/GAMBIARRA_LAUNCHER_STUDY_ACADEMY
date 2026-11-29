// Constantes que o navegador também usa (sem acesso a arquivos).
export const PLATAFORMAS = ['amd', 'nvidia', 'intel', 'mac']
export const NOME_PLATAFORMA = { amd: 'AMD', nvidia: 'NVIDIA', intel: 'Intel', mac: 'Mac' }
export const DIAS_ANTIGO = 90
export const META_FPS = 30

// Nível de confiança: quantas pessoas diferentes chegaram ao mesmo resultado.
export const CONFIANCA = {
  nenhum: { nome: 'Sem relato', dica: 'Ninguém testou ainda' },
  um: { nome: '1 relato', dica: 'Uma pessoa, uma máquina' },
  reproduzido: { nome: 'Reproduzido', dica: '2 pessoas ou mais chegaram ao mesmo resultado' },
  consenso: { nome: 'Consenso', dica: '3 pessoas ou mais, em placas diferentes' },
  divergente: { nome: 'Divergente', dica: 'Na mesma placa, uma pessoa conseguiu e outra não' },
}
