---
title: "Alvo por placa"
description: "O plano mira uma RTX; a máquina de estudo é uma RX 550. O que muda em cada alvo."
---

# Alvo por placa: RTX e RX 550

O plano original mira uma **RTX 5060 Ti 16 GB** (NVIDIA): shaders RDNA2 → NVIDIA,
**DLSS**, **DXR em RT Cores**, e streaming abaixo de 85% de 16 GB. A máquina do
estudo é uma **RX 550 (AMD GCN4/Polaris, 2 GB, sem mesh shaders, sem RT cores)** —
o oposto. No alvo RX 550:

- **Shaders:** RDNA2 → **GCN4** (não NVIDIA).
- **Ampliação:** **FSR** no lugar do DLSS (sem NVIDIA).
- **Ray tracing:** por software ou fora (sem RT Cores).
- **VRAM:** menus e cenas pequenas (a "cela") são viáveis; **a cidade completa
  provavelmente não cabe em 2 GB**.

O **mapeamento do Ghidra é o mesmo** independente da placa (é o código do jogo);
muda só o alvo de geração e os limites de hardware.

<NativoPainel secao="alvos" />
