---
title: "As quatro camadas"
description: "Proxy DLL, correção de VTable, memória unificada e tradução de entrada, com código de exemplo."
---

# As quatro camadas da tradução

A camada é modular: cada módulo resolve um dos pontos onde o jogo fala uma língua que o PC não entende. O código abaixo é **exemplo de desenho**, não implementação final.

## Camada 1: Proxy DLL

**Problema.** O jogo pede a identidade do usuário Xbox por um `XUserLocalId` de 32 bytes. Sem um `APP_LOCAL_DEVICE_ID` válido associado ao dispositivo, a UI não aceita entrada, mesmo detectando os botões. É a primeira porta a abrir.

**Abordagem.** Uma DLL-proxy com o mesmo nome da DLL do sistema fica no lugar dela, repassa (forward) o que não precisa mudar para a DLL real renomeada, e intercepta só o que importa — aqui, a consulta de usuário, à qual respondemos com um **perfil local fictício** (como um emulador cria um perfil vazio para rodar offline). Nada de serviço online.

```cpp
// xgameruntime_proxy.cpp — exemplo de proxy com forwarding
#include <windows.h>

typedef HRESULT(__stdcall* QueryApiImpl_t)(void*, void*, void**);
typedef HRESULT(__stdcall* XUserGetLocalId_t)(void*, unsigned char*);

static QueryApiImpl_t    pRealQueryApiImpl    = nullptr;
static XUserGetLocalId_t pRealXUserGetLocalId = nullptr;

// Perfil local fictício, constante na sessão (um usuário offline).
static const unsigned char kLocalUserId[32] = {
    0xAB, 0xCD, 0xEF, 0x01, 0x23, 0x45, 0x67, 0x89,
    0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17,
    0x18, 0x19, 0x1A, 0x1B, 0x1C, 0x1D, 0x1E, 0x1F,
    0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27,
};

HRESULT __stdcall HookXUserGetLocalId(void* pUser, unsigned char* pLocalId) {
    memcpy(pLocalId, kLocalUserId, 32);  // sempre o mesmo usuário local
    return S_OK;
}

HRESULT __stdcall HookQueryApiImpl(void* pApi, void* pGuid, void** ppIface) {
    // Repassa o que não precisamos mudar para a implementação real.
    return pRealQueryApiImpl ? pRealQueryApiImpl(pApi, pGuid, ppIface) : E_NOTIMPL;
}

BOOL APIENTRY DllMain(HMODULE, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        HMODULE real = LoadLibraryA("xgameruntime_real.dll");
        if (real) {
            pRealQueryApiImpl    = (QueryApiImpl_t)GetProcAddress(real, "QueryApiImpl");
            pRealXUserGetLocalId = (XUserGetLocalId_t)GetProcAddress(real, "XUserGetLocalId");
        }
    }
    return TRUE;
}

extern "C" {
    __declspec(dllexport) HRESULT __stdcall QueryApiImpl(void* a, void* g, void** i) {
        return HookQueryApiImpl(a, g, i);
    }
    __declspec(dllexport) HRESULT __stdcall XUserGetLocalId(void* u, unsigned char* id) {
        return HookXUserGetLocalId(u, id);
    }
}
```

> **Procedência.** As exportações a interceptar são confirmadas com `dumpbin /exports` nas DLLs e nos **headers públicos do Xbox-GDK** (os mesmos que o projeto já cita, MIT), cruzadas com as chamadas do jogo no Ghidra. Nenhum material de console sob contrato entra no projeto.

## Camada 2: Correção de VTable

**Problema.** A lista de comando do D3D12.X tem a tabela de funções deslocada: +4 slots a partir de `0x100` e +2 em `ExecuteIndirect` (ver [Superfície D3D12.X](/nativo/arquitetura/superficie)). Chamar pelo slot do PC aponta para a função errada e trava na hora.

**Abordagem.** Um wrapper em volta da `ID3D12GraphicsCommandList`: o jogo chama o wrapper, e o wrapper chama a lista real do PC pelo slot certo. Assim o deslocamento é corrigido num lugar só.

```cpp
// d3d12_vtable_hook.cpp — wrapper que corrige o slot
#include <d3d12.h>
#include "MinHook.h"

typedef HRESULT(WINAPI* CreateCommandList_t)(
    ID3D12Device*, UINT, D3D12_COMMAND_LIST_TYPE,
    ID3D12CommandAllocator*, ID3D12PipelineState*, REFIID, void**);

static CreateCommandList_t pRealCreate = nullptr;

HRESULT WINAPI HookCreateCommandList(
    ID3D12Device* dev, UINT mask, D3D12_COMMAND_LIST_TYPE type,
    ID3D12CommandAllocator* alloc, ID3D12PipelineState* init,
    REFIID riid, void** ppList) {

    HRESULT hr = pRealCreate(dev, mask, type, alloc, init, riid, ppList);
    if (SUCCEEDED(hr) && ppList) {
        // Envolve a lista real; o wrapper traduz cada chamada para o slot do PC.
        *ppList = WrapCommandList(static_cast<ID3D12GraphicsCommandList*>(*ppList));
    }
    return hr;
}

bool InstallVTableHook() {
    if (MH_Initialize() != MH_OK) return false;
    void* target = GetProcAddress(GetModuleHandleA("d3d12.dll"), "D3D12CreateCommandList");
    if (MH_CreateHook(target, &HookCreateCommandList,
                      reinterpret_cast<void**>(&pRealCreate)) != MH_OK) return false;
    return MH_EnableHook(target) == MH_OK;
}
```

**Cuidado.** Os mesh shaders usam os slots de root **de compute** (`0x108..0x168`). O wrapper precisa rotear os comandos de mesh por esse caminho, senão a falha é silenciosa (ver [Shaders](/nativo/arquitetura/shaders)).

## Camada 3: Memória unificada

**Problema.** O jogo espera memória **única e contígua** entre CPU e GPU. As áreas C, D e E são um buffer só, indexado por offsets de 32 bits a partir da base (ver [Modelo de memória](/nativo/arquitetura/memoria)). No PC, CPU e GPU têm memórias separadas.

**Abordagem.** Alocar um bloco contíguo que cubra `C + D + E` num heap de upload do D3D12 (visível à CPU e à GPU), guardar os offsets de cada área e sincronizar com barreiras de recurso.

```cpp
// unified_memory.cpp — bloco contíguo C+D+E num heap de upload
bool AllocateContiguousCDE(ID3D12Device* dev,
                           size_t sizeC, size_t sizeD, size_t sizeE,
                           void** ppCpuBase, D3D12_GPU_VIRTUAL_ADDRESS* pGpuBase) {
    const size_t total = sizeC + sizeD + sizeE;

    D3D12_HEAP_PROPERTIES heap{};
    heap.Type = D3D12_HEAP_TYPE_UPLOAD;            // CPU escreve, GPU lê

    D3D12_RESOURCE_DESC desc{};
    desc.Dimension        = D3D12_RESOURCE_DIMENSION_BUFFER;
    desc.Width            = total;
    desc.Height           = 1;
    desc.DepthOrArraySize = 1;
    desc.MipLevels        = 1;
    desc.Format           = DXGI_FORMAT_UNKNOWN;
    desc.SampleDesc.Count = 1;
    desc.Layout           = D3D12_TEXTURE_LAYOUT_ROW_MAJOR;

    ID3D12Resource* res = nullptr;
    if (FAILED(dev->CreateCommittedResource(
            &heap, D3D12_HEAP_FLAG_NONE, &desc,
            D3D12_RESOURCE_STATE_GENERIC_READ, nullptr, IID_PPV_ARGS(&res))))
        return false;

    void* cpu = nullptr;
    res->Map(0, nullptr, &cpu);                    // mesmo bloco visível à CPU
    *ppCpuBase = cpu;
    *pGpuBase  = res->GetGPUVirtualAddress();       // ...e à GPU
    // offsetC = 0; offsetD = sizeC; offsetE = sizeC + sizeD;
    return true;
}
```

**Cuidado.** Ler de volta memória de upload pela CPU pode trazer dado velho sem uma barreira antes do envio. O mapeamento marca os caminhos proibidos (ver [Modelo de memória](/nativo/arquitetura/memoria)).

## Camada 4: Tradução de entrada

**Problema.** O jogo lê a entrada por GameInput, com máscaras de botão próprias (A `0x4`, B `0x8`, X `0x10`, Y `0x20`, etc. — ver [Identidade e entrada](/nativo/arquitetura/identidade)). O PC tem teclado, mouse e controle genérico.

**Abordagem.** Um tradutor que lê o teclado ou o controle do PC e monta o estado de gamepad que o jogo espera, com as máscaras certas.

```cpp
// input_translator.cpp — teclado do PC -> máscara de botões do jogo
#include <windows.h>
#include <unordered_map>

enum Botao : unsigned {
    A = 0x4, B = 0x8, X = 0x10, Y = 0x20,
    CIMA = 0x40, BAIXO = 0x80, ESQ = 0x100, DIR = 0x200,
};

DWORD TraduzirTeclado() {
    static const std::unordered_map<int, unsigned> mapa = {
        { VK_SPACE, A }, { VK_ESCAPE, B }, { 'X', X }, { 'Y', Y },
        { VK_UP, CIMA }, { VK_DOWN, BAIXO }, { VK_LEFT, ESQ }, { VK_RIGHT, DIR },
    };
    DWORD estado = 0;
    for (auto& [tecla, botao] : mapa)
        if (GetAsyncKeyState(tecla) & 0x8000) estado |= botao;
    return estado;
}
```

A ordem completa das máscaras e a associação de 32 bytes entre GameInput e o usuário estão em [Identidade e entrada](/nativo/arquitetura/identidade).
