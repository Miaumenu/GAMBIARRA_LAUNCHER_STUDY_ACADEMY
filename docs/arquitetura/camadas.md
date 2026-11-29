---
title: "As quatro camadas"
description: "Proxy DLL, correção de VTable, memória unificada e tradução de entrada, com código de exemplo."
---

# As quatro camadas da tradução

A camada é modular: cada módulo resolve um dos pontos onde o jogo fala uma língua que o PC não entende. O código abaixo é **exemplo de desenho**, não implementação final. Cada camada termina com onde a mesma coisa vive no GambiarraLauncher. O que os documentos de origem afirmavam errado está em [Correções](/arquitetura/correcoes).

## Camada 1: Identidade (runtime)

**Problema.** O jogo precisa de um usuário conectado para sair da tela inicial. Ele pergunta pelo usuário (`XUserAddAsync`, `XUserGetLocalId`, `XUserGetState`, `XUserGetGamertag`, `XUserCheckPrivilege`…) e, sem resposta, fica parado.

**Como o jogo chama.** Não há import de `xgameruntime.dll` no executável. Um *stub* linkado no título carrega a DLL com `LoadLibraryExA`, pega `InitializeApiImpl`/`QueryApiImpl`/`XErrorReport` por `GetProcAddress` e, **a cada chamada** `XUser*`, pede ao `QueryApiImpl` um objeto COM da área (GUID do provedor + GUID da interface), chama um método e solta o objeto. Por isso exportar `XUserGetLocalId` numa DLL-proxy não faz nada: ninguém procura esse nome.

**Abordagem.** Interceptar **um** ponto, o `QueryApiImpl`, e devolver objetos nossos para as áreas que conhecemos, respondendo como um **console offline com um usuário local**: conectado, nunca convidado, ID estável. Tudo o que pede serviço (token, assinatura) devolve o erro documentado de falha. Áreas desconhecidas falham a consulta, e o jogo trata o erro sem tocar no objeto.

```cpp
// queryapi.cpp — esboço: responder ao QueryApiImpl com um usuário local
#include <windows.h>
#include <cstdint>

struct XUserLocalId { uint64_t value; };       // 8 bytes, como em XUser.h
static const XUserLocalId kLocal{ 1 };          // um usuário, ID estável

// Provedor de usuário (GUID público: ver xuser.rs no motor).
static const GUID kUserProvider = { 0x01acd177, 0x91f9, 0x4763,
    { 0xa3, 0x8e, 0xcc, 0xbb, 0x55, 0xce, 0x32, 0xe0 } };

// Métodos na ORDEM da interface do runtime (o slot muda com a versão:
// só responda aos IIDs cujos slots você conferiu).
static HRESULT WINAPI GetLocalId(void*, void* /*user*/, XUserLocalId* out) {
    if (!out) return E_INVALIDARG;
    *out = kLocal;                              // escreve 8 bytes, não 32
    return S_OK;
}
// ...GetState -> SignedIn, GetIsGuest -> false, token -> 0x89245111

extern "C" HRESULT WINAPI QueryApiImpl(const GUID* provider, const GUID* iid, void** out) {
    if (!out) return E_POINTER;
    *out = nullptr;
    if (provider && IsEqualGUID(*provider, kUserProvider))
        return ServeUserObject(iid, out);       // falha se o IID for outro
    // Área ainda não implementada: o motor devolve
    // HRESULT_FROM_WIN32(ERROR_NOT_SUPPORTED) = 0x80070032.
    return HRESULT_FROM_WIN32(ERROR_NOT_SUPPORTED);
}
```

**No GambiarraLauncher.** `gambiarra-hle/src/modules/xgameruntime.rs` (o `QueryApiImpl` e o despacho por área) e `xuser.rs` (o usuário local; token devolve `FAILED_TO_GET_TOKEN`). O carregador responde ao `LoadLibraryExA("xgameruntime.dll")` com um *pseudo handle* (`kernel`), então não há DLL real nem DLL-proxy no disco.

> **Procedência.** GUIDs, assinaturas e erros vêm dos **headers públicos do Xbox-GDK** (MIT) e do código aberto do motor. Nenhum material de console sob contrato entra no projeto. O que o estudo original dizia sobre isto, e por que não vale, está em [Correções](/arquitetura/correcoes#identidade-e-entrada).

## Camada 2: Correção de VTable

**Problema.** O jogo foi compilado contra o D3D12.X do console, cujas vtables têm **2 slots a mais** em dois pontos (ver [Superfície D3D12.X](/nativo/arquitetura/superficie)). Os offsets abaixo são em bytes; em x64 cada slot tem 8 bytes:

| Interface | Igual ao PC até | A partir daí | Conferência no PC |
|---|---|---|---|
| Aparelho (`ID3D12Device`) | `0x68` (`CheckFeatureSupport`) | console = PC + `0x10` | `CreateDescriptorHeap` é o slot 14 = `0x70` |
| Fila (`ID3D12CommandQueue`) | `0x68` (`EndEvent`) | console = PC + `0x10` | `Signal` é o slot 14 = `0x70`; no console, `0x80` |
| Lista (`ID3D12GraphicsCommandList`) | `0x1d0` (`EndEvent`) | console = PC + `0x10` | `ExecuteIndirect` é o slot 59 = `0x1d8`; no console, `0x1e8` |

Consequência que o estudo original errou: `DrawInstanced` (`0x60`), `SetPipelineState` (`0xc8`), `SetDescriptorHeaps` (`0xe0`) e `ClearRenderTargetView` (`0x180`) ficam **antes** do deslocamento e têm o mesmo slot nas duas plataformas. Quem quebra é `ExecuteIndirect` e tudo depois dele, mais os métodos só do console (`DispatchMesh` em `0x408`, `BarrierGroups` em `0x490`…).

**Por que um wrapper C++ não resolve.** Uma classe `WrappedCommandList : public ID3D12GraphicsCommandList` compilada com os headers do PC tem a vtable **na ordem do PC**. O jogo continua chamando `[vtbl+0x1e8]` esperando `ExecuteIndirect` e cai em outro método. E `D3D12CreateCommandList` não é exportação de `d3d12.dll` (é método do aparelho); o jogo nem carrega `d3d12.dll`: cria tudo por `D3D12XboxCreateDevice`, de `d3d12_xs.dll`.

**Abordagem.** Montar à mão uma vtable **na ordem do console**. O objeto que o jogo recebe é nosso (`{ vtbl, real }`); cada slot é um *thunk* de 13 bytes que troca o `this` pelo objeto real do PC e salta para o slot do PC. Como o *thunk* não mexe em mais nenhum registrador, serve para qualquer assinatura que siga a ABI normal do x64.

```cpp
// vtable_console.cpp — vtable na ordem do console, slot n -> slot m do PC
#include <windows.h>
#include <cstdint>
#include <cstring>

struct ObjetoConsole { void** vtbl; void* real; };   // o que o jogo recebe

// mov rcx,[rcx+8] ; mov rax,[rcx] ; jmp qword ptr [rax+slotPC*8]
static void EmitirThunk(uint8_t* p, uint32_t slotPc) {
    const uint8_t c[] = { 0x48,0x8B,0x49,0x08, 0x48,0x8B,0x01, 0xFF,0xA0 };
    memcpy(p, c, sizeof c);
    const uint32_t disp = slotPc * 8;
    memcpy(p + sizeof c, &disp, 4);
}

// slots: tamanho da vtable do console; inicio: 1º slot deslocado; extra: +2
void** MontarVtable(size_t slots, size_t inicio, size_t extra,
                    void* const* soDoConsole /* implementações nossas */) {
    auto* code = static_cast<uint8_t*>(VirtualAlloc(nullptr, slots * 16,
                     MEM_COMMIT | MEM_RESERVE, PAGE_READWRITE));
    auto** vt = new void*[slots];
    for (size_t s = 0; s < slots; ++s) {
        if (s >= inicio && s < inicio + extra) {      // não existe no PC
            vt[s] = soDoConsole[s - inicio];
            continue;
        }
        const size_t pc = s < inicio ? s : s - extra;
        EmitirThunk(code + s * 16, static_cast<uint32_t>(pc));
        vt[s] = code + s * 16;
    }
    DWORD velho;
    VirtualProtect(code, slots * 16, PAGE_EXECUTE_READ, &velho);
    FlushInstructionCache(GetCurrentProcess(), code, slots * 16);
    return vt;
}
// Lista: MontarVtable(160, 0x1d8 / 8, 2, ...). Aparelho e fila: inicio 0x70 / 8.
```

**O que o thunk não cobre.**

- **ABI diferente.** Vários métodos do D3D12.X usam `sret` com `RCX`/`RDX` trocados em relação ao PC (`Resource::GetDesc` sobrescrevia o próprio objeto). Esses slots precisam de função própria, não de *thunk*.
- **Objetos nos argumentos.** Um método que recebe outro objeto (`SetPipelineState(pso)`, `ResourceBarrier(...)`) recebe o **nosso** objeto; antes de repassar, troca-se pelo `real`. Idem `QueryInterface`/`AddRef`/`Release`, que cuidam do tempo de vida do invólucro.
- **Slots além do fim da vtable do PC** (a lista do console tem 160) são todos só do console e precisam de implementação nossa.
- **Duas camadas de lista.** Entre o jogo e a lista real existe a lista do próprio jogo (Camada A, 96 slots); a lista D3D12.X fica em `ctx+0x48` (ver [Superfície](/nativo/arquitetura/superficie#duas-camadas-de-lista-correcao-do-ghidra)).

**No GambiarraLauncher.** O motor não repassa para uma lista do PC por *thunk*: `gambiarra-hle/src/modules/d3d12x.rs` exporta `D3D12XboxCreateDevice` e o aparelho, as filas e as listas são objetos do `gambiarra-gpu` (`device.rs`, `list.rs`, `queue.rs`) com vtable na ordem do console, cada método traduzido à mão.

**Cuidado com mesh shaders.** O mapeamento registra que o jogo liga os parâmetros dos mesh shaders pelos slots de root **de compute** (`0x108..0x168`). No PC, mesh shader lê a root signature **gráfica**; a tradução precisa encaminhar essas ligações para os `SetGraphicsRoot*` quando o pipeline ativo é de mesh, senão a falha é silenciosa (ver [Shaders](/nativo/arquitetura/shaders)).

## Camada 3: Memória unificada

**Problema.** No console, CPU e GPU leem a mesma memória pelo mesmo endereço. O jogo declara o papel de cada alocação nos bits de proteção de `XMemVirtualAlloc` (ver [Modelo de memória](/nativo/arquitetura/memoria)). Os casos que importam aqui:

| Pool | Tamanho medido | Uso | Destino no PC |
|---|---|---|---|
| Área C (`0x8404`) | ~27 MiB | Constantes, vértices e argumentos indiretos, reescritos todo quadro | Anel `GPU_UPLOAD` (ou `UPLOAD`) inteiro |
| Áreas A+B | ~11 MiB | Descritores | `DescriptorHeap` |
| `0x2404` (`0x283`) | 1.277 MiB | Buffers pequenos escritos todo quadro | Anel `GPU_UPLOAD`/`UPLOAD` + `DEFAULT` |
| Pool 4 (`0x2404` + `0x42000`) | 1.790 MiB | Alvos de desenho só-GPU, com apelido (*aliasing*) | `CreatePlacedResource` + `AliasingBarrier` |
| Streaming (`0x2004` + `0x42000`) | 3.977 MiB | Texturas, malhas, BVHs | Sobe via `UPLOAD` para `DEFAULT`/reserved |

**Abordagem.** Um recurso só, mapeado uma vez: o ponteiro do `Map()` é o endereço da CPU e `GetGPUVirtualAddress()` é o da GPU, **do mesmo bloco**. Onde a placa tem ReBAR (heap `GPU_UPLOAD`, Agility SDK 1.613+), o bloco fica na VRAM e a CPU escreve direto nela; sem ReBAR (RX 550), cai para `UPLOAD`, na RAM, e a GPU lê pela PCIe.

```cpp
// unified_memory.cpp — área C como um bloco só, GPU_UPLOAD quando der
#include <d3d12.h>

bool CriarAreaC(ID3D12Device* dev, UINT64 tamanho,
                ID3D12Resource** res, void** cpu, D3D12_GPU_VIRTUAL_ADDRESS* gpu) {
    D3D12_FEATURE_DATA_D3D12_OPTIONS16 o16{};
    const bool rebar = SUCCEEDED(dev->CheckFeatureSupport(
        D3D12_FEATURE_D3D12_OPTIONS16, &o16, sizeof o16)) && o16.GPUUploadHeapSupported;

    D3D12_HEAP_PROPERTIES heap{};
    heap.Type = rebar ? D3D12_HEAP_TYPE_GPU_UPLOAD : D3D12_HEAP_TYPE_UPLOAD;

    D3D12_RESOURCE_DESC d{};
    d.Dimension = D3D12_RESOURCE_DIMENSION_BUFFER;
    d.Width = tamanho;  d.Height = 1;  d.DepthOrArraySize = 1;  d.MipLevels = 1;
    d.SampleDesc.Count = 1;  d.Layout = D3D12_TEXTURE_LAYOUT_ROW_MAJOR;

    if (FAILED(dev->CreateCommittedResource(&heap, D3D12_HEAP_FLAG_NONE, &d,
            D3D12_RESOURCE_STATE_GENERIC_READ, nullptr, IID_PPV_ARGS(res))))
        return false;

    const D3D12_RANGE nadaLido{ 0, 0 };          // a CPU nunca lê de volta
    (*res)->Map(0, &nadaLido, cpu);              // fica mapeado para sempre
    *gpu = (*res)->GetGPUVirtualAddress();       // mesmo bloco, visto pela GPU
    return true;
}
```

**Sincronia é por cerca, não por barreira.** Recurso em heap `UPLOAD`/`GPU_UPLOAD` fica sempre em `GENERIC_READ` e não aceita `ResourceBarrier` de transição. O que impede a CPU de sobrescrever um dado que a GPU ainda lê é a **cerca**: o jogo mantém no máximo **2 quadros em voo** e devolve as páginas de C por cerca (ver [Regra dos 2 quadros](/nativo/arquitetura/memoria#invariantes-de-memoria-comprovadas)).

```cpp
// Antes de reescrever a fatia do quadro N, espera a GPU terminar o quadro N-2.
void EsperarFatia(ID3D12Fence* cerca, UINT64 quadro, HANDLE evento) {
    if (quadro < 2) return;
    const UINT64 alvo = quadro - 2;
    if (cerca->GetCompletedValue() < alvo) {
        cerca->SetEventOnCompletion(alvo, evento);
        WaitForSingleObject(evento, INFINITE);
    }
}
// No fim de cada quadro: fila->Signal(cerca, quadro);
```

**Caminhos proibidos (medidos).**

- Nunca ler de volta pela CPU: `UPLOAD` e `GPU_UPLOAD` são memória *write-combined*, muito lenta para ler (e, em `GPU_UPLOAD`, a leitura atravessa a PCIe). Emitir `_mm_sfence` antes de enviar a lista, para as escritas combinadas saírem do buffer da CPU.
- Nunca a GPU ler heaps quentes na RAM pela PCIe.
- Nunca `UpdateTileMappings` sobre `OpenExistingHeapFromFileMapping` (derruba o driver com `0x887A0005`).
- Endereços que a `XboxBvhBuilder.dll` lê precisam ficar abaixo de `2^40`.

**No GambiarraLauncher.** `gambiarra-gpu/src/memclass.rs` (classe de memória por pool), `upload.rs` (blocos de 64 KiB em arenas entre 4 GiB e `2^37`, para caber nos 40 bits que os shaders traduzidos usam; `GAMBIARRA_UPLOAD_LOW=0` desliga) e `fence.rs`. A [Fase 3 de memória](/estudos/memoria) (`GPU_UPLOAD`) é a que depende de ReBAR.

## Camada 4: Tradução de entrada

**Problema.** O jogo lê a entrada pelo GameInput: um `GameInputGamepadState` com um campo de botões (máscaras abaixo), dois gatilhos de `0` a `1` e quatro eixos de `-1` a `1`. O PC tem controle XInput, teclado e mouse.

| Botão | Máscara | Teclado (no motor) |
|---|---|---|
| Menu | `0x1` | Esc |
| View | `0x2` | Tab |
| A | `0x4` | Enter |
| B | `0x8` | Backspace |
| X | `0x10` | X |
| Y | `0x20` | Y |
| DPad ↑ ↓ ← → | `0x40` `0x80` `0x100` `0x200` | Setas |
| LB / RB | `0x400` / `0x800` | Q / E |
| L3 / R3 | `0x1000` / `0x2000` | F / H |
| LT / RT (analógico) | `float` 0..1 | Z / C |
| Analógico esquerdo / direito | `float` -1..1 | W A S D / I J K L |

As máscaras são as do `GameInput.h` público. A coluna do teclado é a do GambiarraLauncher (`FALLBACK_BUTTONS` em `gameinput.rs`).

**Abordagem.** Primeiro o controle de verdade (XInput, slots 0–3); só quando nenhum está ligado, o teclado vira um controle substituto. Teclas contam **só com a janela do jogo em foco**: `GetAsyncKeyState` sozinho lê o teclado do sistema inteiro, inclusive o que você digita em outra janela.

```cpp
// input_translator.cpp — XInput ou teclado -> GameInputGamepadState
#include <windows.h>
#include <Xinput.h>
#include <cstdint>

struct EstadoPad {                       // layout de GameInputGamepadState
    uint32_t botoes;
    float lt, rt, lx, ly, rx, ry;        // gatilhos 0..1; eixos -1..1, +y = cima
};

enum : uint32_t {
    MENU = 0x1, VIEW = 0x2, A = 0x4, B = 0x8, X = 0x10, Y = 0x20,
    CIMA = 0x40, BAIXO = 0x80, ESQ = 0x100, DIR = 0x200,
    LB = 0x400, RB = 0x800, L3 = 0x1000, R3 = 0x2000,
};

static float Eixo(SHORT v) { return v < 0 ? v / 32768.0f : v / 32767.0f; }

static bool DoXInput(DWORD slot, EstadoPad& e) {
    XINPUT_STATE s{};
    if (XInputGetState(slot, &s) != ERROR_SUCCESS) return false;
    static const struct { WORD x; uint32_t g; } m[] = {
        { XINPUT_GAMEPAD_START, MENU }, { XINPUT_GAMEPAD_BACK, VIEW },
        { XINPUT_GAMEPAD_A, A }, { XINPUT_GAMEPAD_B, B },
        { XINPUT_GAMEPAD_X, X }, { XINPUT_GAMEPAD_Y, Y },
        { XINPUT_GAMEPAD_DPAD_UP, CIMA }, { XINPUT_GAMEPAD_DPAD_DOWN, BAIXO },
        { XINPUT_GAMEPAD_DPAD_LEFT, ESQ }, { XINPUT_GAMEPAD_DPAD_RIGHT, DIR },
        { XINPUT_GAMEPAD_LEFT_SHOULDER, LB }, { XINPUT_GAMEPAD_RIGHT_SHOULDER, RB },
        { XINPUT_GAMEPAD_LEFT_THUMB, L3 }, { XINPUT_GAMEPAD_RIGHT_THUMB, R3 },
    };
    e = {};
    for (auto& p : m) if (s.Gamepad.wButtons & p.x) e.botoes |= p.g;
    e.lt = s.Gamepad.bLeftTrigger / 255.0f;   e.rt = s.Gamepad.bRightTrigger / 255.0f;
    e.lx = Eixo(s.Gamepad.sThumbLX);          e.ly = Eixo(s.Gamepad.sThumbLY);
    e.rx = Eixo(s.Gamepad.sThumbRX);          e.ry = Eixo(s.Gamepad.sThumbRY);
    return true;
}

static EstadoPad DoTeclado(HWND janela) {
    EstadoPad e{};
    if (GetForegroundWindow() != janela) return e;   // sem foco, nada
    auto on = [](int vk) { return (GetAsyncKeyState(vk) & 0x8000) ? 1.0f : 0.0f; };
    static const struct { int vk; uint32_t g; } m[] = {
        { VK_ESCAPE, MENU }, { VK_TAB, VIEW }, { VK_RETURN, A }, { VK_BACK, B },
        { 'X', X }, { 'Y', Y }, { VK_UP, CIMA }, { VK_DOWN, BAIXO },
        { VK_LEFT, ESQ }, { VK_RIGHT, DIR }, { 'Q', LB }, { 'E', RB },
        { 'F', L3 }, { 'H', R3 },
    };
    for (auto& p : m) if (on(p.vk)) e.botoes |= p.g;
    e.lt = on('Z');  e.rt = on('C');
    e.lx = on('D') - on('A');  e.ly = on('W') - on('S');
    e.rx = on('L') - on('J');  e.ry = on('I') - on('K');
    return e;
}

EstadoPad LerPad(HWND janela) {
    EstadoPad e;
    for (DWORD s = 0; s < XUSER_MAX_COUNT; ++s) if (DoXInput(s, e)) return e;
    return DoTeclado(janela);
}
```

**Não confundir as duas identidades.** `APP_LOCAL_DEVICE_ID` (32 bytes) identifica o **dispositivo** no GameInput; `XUserLocalId` (8 bytes) identifica o **usuário**. O estudo original misturava as duas. O motor não associa nenhum dispositivo ao usuário e a entrada funciona; a afirmação de que a UI exige essa associação está como **não confirmada** em [Correções](/arquitetura/correcoes#identidade-e-entrada).

**No GambiarraLauncher.** `gambiarra-hle/src/modules/gameinput.rs`: uma *thread* lê o host a cada 8 ms, cria uma leitura nova a cada mudança (histórico de 256 por dispositivo), dispara os *callbacks* de conectar e desconectar e repassa a vibração para o XInput.
