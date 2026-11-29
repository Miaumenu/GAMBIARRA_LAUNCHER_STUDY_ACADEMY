---
title: "Ambiente e técnicas"
description: "As técnicas de interceptação e como montar o projeto no Visual Studio e no CMake."
---

# Ambiente e técnicas

## As técnicas

### Envolver a DLL (wrapping)

Uma DLL com o mesmo nome da original fica no caminho de busca do jogo. Ela carrega a DLL real (renomeada), intercepta as funções que importam e repassa o resto. Não toca no executável do jogo — trabalha só em memória, o que é mais seguro e mais fácil de depurar.

### Encaminhar o que não muda (forwarding)

A maioria das funções não precisa de mudança. Em vez de reescrever cada uma, o linker encaminha direto para a DLL real:

```cpp
#pragma comment(linker, "/export:XUserGetId=xgameruntime_real.XUserGetId")
#pragma comment(linker, "/export:XUserGetState=xgameruntime_real.XUserGetState")
// ...uma linha por função que só passa adiante
```

Assim o custo é zero e o código fica pequeno: só as funções interceptadas têm corpo.

::: warning Não vale para o xgameruntime deste jogo
Os nomes acima são só ilustração da técnica. O jogo não importa `xgameruntime.dll` nem procura `XUserGetId` por nome: tudo passa por `QueryApiImpl` ([Camada 1](/arquitetura/camadas#camada-1-identidade-runtime)). *Forwarding* serve para DLLs que o jogo importa de verdade.
:::

### Gancho em linha (inline hooking)

Para funções **internas** do executável (ou métodos virtuais), um gancho troca as primeiras instruções por um desvio para o nosso código. A biblioteca [MinHook](https://github.com/TsudaKageyu/minhook) faz isso:

```cpp
#include "MinHook.h"

typedef void(*DrawInstanced_t)(ID3D12GraphicsCommandList*, UINT, UINT, UINT, UINT);
static DrawInstanced_t pReal = nullptr;

void HookDrawInstanced(ID3D12GraphicsCommandList* lista,
                       UINT v, UINT inst, UINT v0, UINT i0) {
    // ...lógica nossa antes...
    pReal(lista, v, inst, v0, i0);   // chama a original
    // ...e depois.
}

void Instalar(ID3D12GraphicsCommandList* lista) {
    MH_Initialize();
    void** vtable = *reinterpret_cast<void***>(lista);  // VTable do objeto
    void* alvo = vtable[12];  // DrawInstanced: slot 12 (0x60), igual no console e no PC
    MH_CreateHook(alvo, &HookDrawInstanced, reinterpret_cast<void**>(&pReal));
    MH_EnableHook(alvo);
}
```

O slot certo sai do [mapeamento da VTable](/nativo/arquitetura/superficie); confira sempre no disassembly antes de instalar o gancho. `DrawInstanced` está antes do deslocamento; a partir de `ExecuteIndirect` (`0x1d8` no PC, `0x1e8` no console) o slot muda. E o gancho em linha altera o código **do driver** compartilhado por todas as listas: prefira trocar o ponteiro na vtable do seu próprio invólucro.

## Montar o projeto

### Visual Studio 2022

Cada proxy é uma **DLL** (`DynamicLibrary`), x64, C++20, com otimização de release:

```xml
<PropertyGroup>
  <ConfigurationType>DynamicLibrary</ConfigurationType>
  <PlatformToolset>v143</PlatformToolset>
  <LanguageStandard>stdcpp20</LanguageStandard>
  <Platform>x64</Platform>
</PropertyGroup>
```

**Dependências:** Windows SDK recente, DirectX 12 Agility SDK, MinHook (como subprojeto ou pacote).

### Estrutura de pastas sugerida

```
projeto/
├─ src/
│  ├─ proxies/      xgameruntime, gameinput, d3d12
│  ├─ hooks/        vtable, memory
│  ├─ emuladores/   memoria_unificada, tradutor_entrada
│  └─ util/         sha256, log
├─ include/
├─ externo/         MinHook e outras libs
└─ build/
```

### CMake

```cmake
cmake_minimum_required(VERSION 3.20)
project(camada_traducao)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

if(NOT CMAKE_SIZEOF_VOID_P EQUAL 8)
  message(FATAL_ERROR "Requer compilação x64")
endif()

add_library(xgameruntime SHARED src/proxies/xgameruntime_proxy.cpp)
add_library(GameInput     SHARED src/proxies/gameinput_proxy.cpp)

add_library(d3d12_wrapper SHARED
  src/hooks/d3d12_wrapper.cpp
  externo/MinHook/src/hook.c
  externo/MinHook/src/trampoline.c
  externo/MinHook/src/buffer.c
  externo/MinHook/src/hde/hde64.c)
target_include_directories(d3d12_wrapper PRIVATE externo/MinHook/include)
target_link_libraries(d3d12_wrapper PRIVATE d3d12.lib dxgi.lib)
```

## Template mínimo de proxy

```cpp
// minimal_proxy.cpp — carrega a DLL real e encaminha
#include <windows.h>
static HMODULE g_real = nullptr;

BOOL APIENTRY DllMain(HMODULE, DWORD motivo, LPVOID) {
    if (motivo == DLL_PROCESS_ATTACH)      g_real = LoadLibraryA("nome_real.dll");
    else if (motivo == DLL_PROCESS_DETACH) if (g_real) FreeLibrary(g_real);
    return TRUE;
}
// Funções que só passam adiante vão por #pragma /export (forwarding).
// Só as interceptadas têm corpo próprio.
```
