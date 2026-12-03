# Auditorias e correções

O RKP-Nativo tem uma regra inflexível: **tudo escrito do zero** (ver
[ADR 0003](/nativo/decisoes#0003-tudo-do-zero-regra-vigente)). Essa regra
nasceu de uma auditoria que pegou uma violação, e o processo se repetiu —
cinco rodadas de auditoria e correção, cada uma achando um problema novo.
Documentamos as cinco porque **o processo importa tanto quanto o código**:
mostra como o projeto se corrige quando erra.

## Como a auditoria funciona

Cada rodada é **só leitura**: compara linhas normalizadas do código contra
árvores de outros projetos (detecta cópia literal) e faz leitura manual lado
a lado (detecta tradução disfarçada — a mesma lógica, palavra por palavra,
com nomes trocados).

## Onda 1 — o achado original

`crates/formatos` era uma **cópia traduzida** de outro projeto: cabeçalhos
diziam literalmente *"Portado do projeto irmão, revisão ..."*; um arquivo
tinha **85% das linhas iguais** ao original, outro 74%, outro 41%; uma tabela
de números era idêntica à do FFmpeg (`libavcodec/wmaprodata.h`). Dois outros
arquivos tinham trechos traduzidos palavra por palavra. E o carregador
reescrevia código do jogo **sem conferência de hash**. Veredito: cópia clara.
Levou direto ao **ADR 0003**.

## Onda 2 e 3 — o que sobrou depois da 1ª correção

Depois da primeira limpeza, três arquivos ainda tinham **7–9% de linhas em
comum** (cabeçalhos traduzidos) — marcados como suspeita. Na onda seguinte,
foram reescritos de verdade (caindo para 2–5%). Achados dois problemas de
higiene: duas pastas `target/` extras no lugar errado (o projeto tem uma
regra de "uma única pasta `target/`" depois de já ter custado **100 GB** de
espaço em disco antes) e um link quebrado.

## Onda 4 — ajuste fino

Um módulo de compressão (`zlib`) foi confirmado como escrito do zero (só
3 de 217 linhas em comum — são as constantes da especificação pública RFC
1951, inevitáveis). A ponte de FFI com o FFmpeg também ficou limpa (0 linhas
em comum). Um relatório anterior citava "4 números de amostra de áudio
decodificado" como prova — marcado como imprudente mesmo não sendo cópia de
obra, e trocado por descrição.

## Onda 5 — o achado mais sério

Esta auditoria focou em **segurança de rede** e nos **remendos**. Dois
problemas:

1. **Rede:** o bloqueio *interno* (conexões, DNS, WinHTTP) estava bom, mas a
   proteção *externa* era frágil — o script de rodada ligava o jogo **antes**
   do monitor de rede subir, e o monitor só registrava, nunca derrubava o
   processo. "Zero conexões capturadas" estava sendo lido como sucesso, mesmo
   quando significava só "o monitor não estava olhando ainda".
2. **Grave:** um trecho do código **tinha voltado** a reescrever instruções
   do jogo (`mov r64, gs:[0x58]` → `call`) **sem conferência de SHA-256** —
   repetindo o mesmo problema da Onda 1, contra a própria regra do ADR 0003.

## As correções

- Removida a árvore antiga de `formatos`/`carregador`; reescrita citando só
  fontes públicas (formato PE oficial, BCrypt, formatos de áudio do DirectXTK).
- `aplicar_remendos_na_imagem` implementado com **SHA-256 por função antes de
  qualquer escrita** — se divergir, não grava nada.
- A reescrita de TLS por padrão de bytes foi **removida** e trocada pelo
  mecanismo sem remendo do [ADR 0006](/nativo/decisoes#0006-tls-sem-remendo-de-c%C3%B3digo)
  (o jogo nunca é alterado).
- Ordem corrigida: o monitor de rede agora sobe **antes** do jogo.
- Fechadas brechas adicionais: bloqueio de `CreateProcess*`/`WinExec`/
  `CoCreateInstance*` não autorizados, de caminhos de rede (UNC), de escrita
  na pasta do jogo, e um *wrapper* que força toda escuta de rede a ficar em
  loopback.

## Instrumentação de depuração nascida das auditorias

- **Rastro de heap** (`RKP_VALIDAR_HEAP`): confere a integridade do heap do
  Windows depois de cada chamada nossa. Achado curioso: validar um heap
  `HEAP_NO_SERIALIZE` **de outra thread** pode causar o próprio crash que se
  está investigando — não é falso positivo do validador, é o validador
  interferindo. A instrumentação aprendeu a nunca tocar funções de
  desenrolamento de exceção.
- **Marcadores de confiança:** todo o conhecimento do projeto usa as etiquetas
  `[fato]` / `[confirmado]` / `[suposição]` / `[pista]` / `[hipótese]` /
  `[opinião]` — para que qualquer leitor saiba o que já foi **provado** por
  medição e o que ainda é uma teoria a confirmar.

## Uma descoberta que veio junto: BCPack não existe em software

Durante a Onda 4, a investigação do formato BCPack (compressão de textura do
console) confirmou algo importante: **não existe decodificador de BCPack por
software** no executável nem nas DLLs do título. A descompressão é delegada
**100% ao hardware** do DirectStorage do console. Nenhum dos pacotes de
arquivo desta cópia do jogo contém blocos do formato que ativaria esse
caminho — todos os dicionários de textura usam **zlib puro**. Decisão sobre
implementar BCPack por outra via: pendente.
