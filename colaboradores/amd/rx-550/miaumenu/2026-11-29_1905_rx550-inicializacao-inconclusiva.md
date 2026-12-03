---
data: 2026-11-29
hora: "19:05"
nome: rx550-inicializacao-inconclusiva
autor: miaumenu
tipo: diagnostico
plataforma: amd
hardware: AMD Radeon RX 550 Series 2.027 MiB dedicados, Ryzen 7 3700X, 24.488 MiB RAM, Windows 10 Pro N 22H2 build 19045.6466, driver 31.0.12029.10015
fork: GambiarraLauncher, branch feature/title-patch-sha-gate, commit 0d1a0d2869be1f1630f23f1a1b16f92d3162b643
versao: commit 0d1a0d2869be1f1630f23f1a1b16f92d3162b643
estado: estudo
fps_real: -
fps_exibido: -
receita: -
---

# RX 550: inicialização D3D12 confirmada, gameplay ainda inconclusivo

**Fork usado:** GambiarraLauncher (runner Rust), branch `feature/title-patch-sha-gate`, commit `0d1a0d2869be1f1630f23f1a1b16f92d3162b643`. As ferramentas C++ foram usadas apenas para auditoria do sistema e consulta de capacidades D3D12; o motor do launcher não foi reescrito.

## Resumo

O runner compilou e, com o Microsoft D3D12 Agility SDK 1.614.1, criou o dispositivo D3D12, apresentou quadros e aceitou entrada virtual. A navegação chegou à tela de termos legais, mas foi encerrada antes do aceite. Não houve primeiro frame de mundo com 500 ou mais draws; portanto, o resultado geral é **INCONCLUSIVO para benchmark em jogo** e `fps_real` permanece sem medição.

## Contexto

- **Máquina:** Ryzen 7 3700X, 24.488 MiB de RAM e Radeon RX 550 Series com 2.027 MiB dedicados.
- **Sistema e driver:** Windows 10 Pro N 22H2, build 19045.6466; driver AMD 31.0.12029.10015, datado de 2022-11-30.
- **Capacidades reportadas pela auditoria C++:** wave lanes 64, shader model máximo 6.5 e mesh shader tier 0.
- **Diferença em relação a briefing anterior:** esta máquina é uma RX 550, não a RTX 3070 Ti mencionada anteriormente. Este relatório se refere somente à RX 550 auditada.
- **Repositório do runner:** `Miaumenu/GAMBIARRA_NATIVE_LAUNCHER`, branch `feature/title-patch-sha-gate`, HEAD `0d1a0d2869be1f1630f23f1a1b16f92d3162b643`.
- **Pergunta:** o launcher consegue inicializar o título e atravessar as telas iniciais até uma cena que permita medir gameplay?
- **Procedência:** o diretório do jogo permaneceu externo. Nenhum dump, executável ou arquivo do jogo foi copiado para este repositório ou alterado.

## Hipóteses

- **H1 — dependência de D3D12 Agility SDK:** sem o runtime apropriado, o título não inicializaria corretamente. A hipótese foi compatível com o aviso de `D3D12Core.dll` ausente e a falha observada sem o SDK.
- **H2 — com o SDK ativo, o runner alcançaria ao menos a interface inicial:** confirmado; o dispositivo D3D12 e o primeiro `present` foram observados.
- **H3 — atravessar as telas iniciais seria suficiente para iniciar uma cena de gameplay:** não confirmado. A sessão terminou no consentimento dos termos e não alcançou o marcador de 500 draws.

## Método

1. Auditar o hardware com as ferramentas C++ já existentes no projeto, sem modificar o motor.
2. Compilar o runner Rust em release com `cargo build --release --locked -p gambiarra-cli`.
3. Fazer uma execução sem o Agility SDK, mantendo dados e cache isolados.
4. Baixar o Microsoft D3D12 Agility SDK 1.614.1 para uma pasta temporária, verificar hash e assinatura Authenticode pelo script de download e executar sem alterar a configuração global do Windows.
5. Compilar o perfil de diagnóstico com `CARGO_PROFILE_DIAG_DEBUG=0 cargo build --profile diag -p gambiarra-cli --features diagnostics`.
6. Usar o harness `scripts/run-loop.py` e, por fim, uma sessão interativa com `GAMBIARRA_KEYS_FILE`, enviando uma tecla por vez.
7. Inspecionar as capturas temporárias e os logs. Parar na tela de Privacy Policy e Terms of Service, sem marcar as caixas e sem confirmar o aceite.

A navegação depende de consentimento apresentado pelo próprio título. O teste foi encerrado nessa tela; o relatório não orienta nem automatiza o aceite.

## Linha do tempo de tentativas

| Execução | Configuração | Resultado |
|---|---|---|
| Release sem SDK | Console `series-s`, dados/cache isolados | Falhou com aviso de `D3D12Core.dll` ausente e exceção `0xC0000005`, leitura de `0x68). |
| Release com SDK, sem entrada | `GAMBIARRA_LOG=info` | Presents contínuos a cerca de 30 FPS e 19 draws/frame por aproximadamente 2 minutos; nenhuma cena de mundo observada. |
| Release com SDK e duas teclas | `GAMBIARRA_KEYS=30:Enter,40:Enter` | Janela “Americas | GambiarraLauncher”, cerca de 20 draws/frame e uma recusa de pipeline compute `0x80070057`; sem mundo. |
| Harness sem caminho do jogo | `scripts/run-loop.py` | Erro de configuração em aproximadamente 1 segundo: `GAMBIARRA_GAME_DIR` estava vazio e a leitura de `game_scarlett_master.exe` retornou erro 2. Corrigido antes das execuções seguintes. |
| Harness corrigido, duas teclas | Build `diag`, SDK ativo, timeout nominal de 75 s | Dispositivo em ~2 s, primeiro present em 2,4 s e pipelines em 3,2 s. Menus a ~30 FPS, 4–20 draws/frame; duas recusas de pipeline registradas, incluindo `0x80070057`. Sem mundo. |
| Harness, três teclas | `30:Enter,40:Enter,56:Enter` | Captura mostrou “UI Text Size”; sem mundo. |
| Harness, quatro teclas | `30:Enter,40:Enter,56:Enter,64:Enter` | Exceção do título `0x80000003` após 6,4 s. O relatório de crash tentou enviar um minidump de 15.650.253 bytes a `submit.backtrace.io`; o HLE registrou conexão HTTP bloqueada. |
| Sessão interativa final | `GAMBIARRA_KEYS_FILE`, uma tecla por vez | Inicialização e navegação confirmadas até “Rockstar Games Legal Terms & Policies”. As caixas de Privacy Policy e Terms of Service permaneceram desmarcadas; o botão Confirm estava desabilitado. Sessão encerrada ali. |

## Dados

### Hardware

| Medida | Resultado |
|---|---:|
| CPU | AMD Ryzen 7 3700X |
| RAM detectada | 24.488 MiB |
| GPU | Radeon RX 550 Series |
| Memória dedicada | 2.027 MiB |
| Wave lanes | 64 |
| Shader model máximo | 6.5 |
| Mesh shader tier | 0 |
| Windows | 10 Pro N 22H2, build 19045.6466 |
| Driver | 31.0.12029.10015 (2022-11-30) |

### Observações de execução

- Com o SDK 1.614.1 ativo, o launcher registrou o SDK 614 como selecionado e criou o dispositivo D3D12.
- O primeiro `present` ocorreu aproximadamente 2–3 segundos após a inicialização. O título solicitou 1920×1080; a janela do host ficou em 1848×1040.
- A entrada virtual funcionou e permitiu navegar pelas páginas de configuração: “Player A”, “Navigation Experience”, “UI Text Size”, “Subtitles”, brilho padrão 15 e “Finish Setup?”.
- Os menus permaneceram perto de 30 FPS. O maior valor observado foi de até 50 draws/frame, abaixo do marcador de mundo definido pelo projeto (500 draws/frame).
- Um pipeline compute foi recusado com `0x80070057` (`The parameter is incorrect`), shader `068c90badc86f1fd`. O título continuou renderizando os menus; o efeito na cena de jogo não foi medido.

**Nível de evidência:** Medido para compilação, inicialização, criação do dispositivo, presents, entrada e telas observadas; não medido para gameplay.

## Análise

### O que funcionou

- `cargo build --release --locked -p gambiarra-cli` compilou o runner de release.
- A compilação de diagnóstico terminou com sucesso usando `CARGO_PROFILE_DIAG_DEBUG=0`.
- O Microsoft D3D12 Agility SDK 1.614.1 foi baixado para pasta temporária; hash do pacote e assinatura Authenticode foram verificados pelo script do projeto.
- Com o SDK ativo, o runner criou o dispositivo D3D12, apresentou quadros e recebeu entrada virtual.
- Nenhuma configuração global do Windows foi alterada.

### Problemas e ressalvas

- **Pipeline compute:** houve recusa `0x80070057` para o shader informado. A consequência em gameplay é desconhecida.
- **Classificação de mesh shaders:** o harness contou `mesh_missing` ao encontrar a linha `host Shader Model 6.6 support supported=true`. Isso é um falso positivo do padrão genérico de classificação neste caso: a auditoria C++ da RX 550 reporta shader model máximo 6.5 e mesh shader tier 0. A linha do host, isoladamente, não demonstra suporte físico a mesh shaders.
- **Limpeza do harness:** `scripts/run-loop.py` deixou processos `gambiarra-cli` ativos após timeout/fatal nesta máquina. Eles foram encerrados manualmente e a ausência de instâncias remanescentes foi conferida. Próximas execuções devem verificar o PID e garantir a limpeza em todos os caminhos de saída.
- **Contagem de capturas:** o resumo do harness indicou `frames: 0` porque `GAMBIARRA_CAPTURE` apontava para pasta temporária fora do diretório padrão. Os logs registraram as capturas e os arquivos foram inspecionados antes de apagar apenas as pastas temporárias de frames.
- **Não confundir desempenho de menu com gameplay:** os ~30 FPS pertencem às telas iniciais e não são um benchmark do jogo.

### O que não foi medido

- T-00: três intervalos de 120 segundos dentro do mundo, FPS/frametime de gameplay, 1% low e P50/P95/P99.
- Comparação B-limpo contra B-oficial.
- T-01 PerfMon durante gameplay e T-02 PCIe sob carga.
- Integridade visual e estabilidade de uma cena 3D, VRAM durante gameplay ou TDR no mundo.

Não existe resultado de benchmark em jogo nesta sessão. A conclusão correta permanece **inconclusiva**, não “30 FPS no jogo”.

## Como conferir

O código, o snapshot técnico e a sonda usados no teste permanecem no repositório do runner:

- [Auditoria de hardware (TXT)](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/blob/feature/title-patch-sha-gate/reports/hardware/etapa-0-t03-cpp-2026-11-29.txt)
- [Auditoria de hardware (CSV)](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/blob/feature/title-patch-sha-gate/reports/hardware/etapa-0-t03-cpp-2026-11-29.csv)
- [Ferramenta C++ de auditoria do sistema](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/blob/feature/title-patch-sha-gate/tools/system-audit/system-audit.cpp)
- [Sonda de capacidades D3D12](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/blob/feature/title-patch-sha-gate/tools/gpu-probe/d3d12-capabilities.cpp)
- [Harness de execução](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/blob/feature/title-patch-sha-gate/scripts/run-loop.py)
- Commit auditado: [`0d1a0d2`](https://github.com/Miaumenu/GAMBIARRA_NATIVE_LAUNCHER/commit/0d1a0d2869be1f1630f23f1a1b16f92d3162b643)

Os logs detalhados de execução, o SDK e os dados/cache temporários permaneceram fora do repositório. Nenhum dump, executável ou arquivo do título foi enviado à Academy.

## Como isto ajuda outros

- **Quem ganha:** colaboradores com Radeon RX 550/Polaris, especialmente placas de 2 GB, e quem investiga inicialização D3D12 em Windows 10.
- **O que dá para repetir:** compilar os perfis release/diag, verificar o Agility SDK em escopo local, conferir a criação do dispositivo e reproduzir a navegação até a tela legal, sem automatizar o consentimento.
- **O que muda no projeto:** confirma um caminho de inicialização e entrada em RX 550 com SDK 1.614.1; registra como pendências a recusa de pipeline compute, o falso positivo de mesh shader no harness e a limpeza de processos após timeout/fatal. Não cria uma receita de desempenho nem acrescenta FPS de gameplay.

## Próximos passos

1. O usuário deve ler e aceitar os termos diretamente no título, caso concorde com eles. O relatório não marca as caixas nem confirma o aceite.
2. Reabrir o jogo sem replay automático do arquivo `keys.txt` e confirmar, pelos logs, o primeiro frame de mundo com pelo menos 500 draws.
3. Só depois desse marcador, executar T-00 em três intervalos de 120 segundos com configuração e telemetria registradas.
4. Repetir a auditoria C++ antes das medições e executar T-01/T-02 durante a carga apropriada.
5. Corrigir a classificação de mesh shader para distinguir a capacidade do host/API da capacidade física efetiva da GPU.
6. Ajustar o harness para terminar e verificar o processo filho também em timeout, exceção e fatal.

