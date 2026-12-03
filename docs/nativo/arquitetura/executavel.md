---
title: "O executável por dentro"
description: "Threads, pools de memória por console e leitura de configuração."
---

# O executável por dentro (threads, pools, config)

- **15 threads de trabalho fixas** no boot, independente do número de núcleos:
  8 de prioridade mais alta, 5 de prioridade alta, 1 crítica, 1 de prioridade
  mínima. A thread de render cria **5 threads "Subrender"** (6 gravadores em
  paralelo no total). **Só 1 thread** envia comandos à GPU.
- O console alvo das medições (Series S) tem **14 processadores lógicos em
  2 grupos** (0–7 e 8–13); pool físico principal de **3,88 GiB**; a versão
  Series X usa **6,09 GiB**.
- Configuração do jogo (`gameconfig`) é lida por **hash Jenkins "um de cada
  vez"** (semente 0, sem mistura final, nomes normalizados para minúsculas) —
  **1.324 consultas** identificadas por nome batido (`Vehicles`, `Peds`,
  `fragInstGta`, `phInstGta`, entre outros).
- Constantes de pool de memória por console: Series S `0xF8900000`
  (3,88 GiB); Series X `0x185C00000` (6,09 GiB).
