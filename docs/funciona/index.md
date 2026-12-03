---
title: O que funciona
---

# O que funciona

Cada receita é um resultado que deu certo, com passo a passo para quem quiser repetir. O estado diz quantas pessoas já reproduziram:

| Estado | Quer dizer |
|---|---|
| <Selo nivel="um" /> | Funcionou numa máquina, com uma pessoa |
| <Selo nivel="reproduzido" /> | 2 pessoas ou mais chegaram ao mesmo resultado |
| <Selo nivel="consenso" /> | 3 pessoas ou mais, em placas diferentes |
| <Selo nivel="divergente" /> | Na mesma placa, uma pessoa conseguiu e outra não |

Todas as receitas abaixo foram medidas numa única máquina, uma Radeon RX 550 de 2 GB com o GambiarraLauncher. Para subir de nível, falta alguém reproduzir em outro hardware e registrar na própria pasta de colaborador.

<div class="cartoes">
  <a class="cartao" href="./r-001-agility-sdk"><span class="id">R-001</span><h3>Agility SDK habilita Shader Model 6.6 no Windows 10</h3><p>Sem ele, o runtime do Windows 10 parava em 6.5 e recusava as root signatures do título.</p><span class="estado"><EstadoReceita id="R-001" /></span></a>
  <a class="cartao" href="./r-002-dlls-reais"><span class="id">R-002</span><h3>DLLs reais do pacote no lugar dos stubs</h3><p>Corrige os quatro primeiros crashes: System Init, BVH, vídeo e divisão por zero.</p><span class="estado"><EstadoReceita id="R-002" /></span></a>
  <a class="cartao" href="./r-003-emulacao-mesh"><span class="id">R-003</span><h3>Emulação de mesh shaders via compute</h3><p>Faz o mundo aparecer em placa sem mesh shaders: de ~280 para ~5.000 draws por quadro.</p><span class="estado"><EstadoReceita id="R-003" /></span></a>
  <a class="cartao" href="./r-004-resolucao-interna"><span class="id">R-004</span><h3>Resolução interna em 720p</h3><p>Corta cerca de metade do tempo de GPU por quadro em relação ao 1080p interno.</p><span class="estado"><EstadoReceita id="R-004" /></span></a>
  <a class="cartao" href="./r-005-perfil-low"><span class="id">R-005</span><h3>Perfil low estável em placa de 2 GB</h3><p>720p de saída, textura 700 MB e buffer de mesh 32 MB: 300 s estáveis e o mundo alcançado.</p><span class="estado"><EstadoReceita id="R-005" /></span></a>
  <a class="cartao" href="./r-006-light-probe"><span class="id">R-006</span><h3>Diagnóstico da cena preta com o light probe</h3><p>Mostra, quadro a quadro, que o fator de lux sai zero. É ferramenta de diagnóstico, não a cura.</p><span class="estado"><EstadoReceita id="R-006" /></span></a>
</div>

## Como propor uma receita

1. Teste e registre na sua pasta de colaborador, no padrão de [Arquivos e modelo](/colaborar/arquivos).
2. Abra um PR acrescentando a receita aqui, com o mesmo formato das existentes.
3. Quem reproduzir em outro hardware registra na própria pasta, citando o ID da receita (ex.: `R-003`).
