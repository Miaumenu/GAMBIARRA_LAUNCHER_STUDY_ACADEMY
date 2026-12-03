---
title: "Verificação e validação"
description: "Conferir o hash antes de aplicar, inspecionar a memória e validar o render."
---

# Verificação e validação

Antes de confiar em qualquer gancho, o desenho exige provar três coisas: que a versão do jogo é a esperada, que a memória está onde deveria e que o render chega à GPU sem erro.

## 1. Conferir o hash antes de aplicar

Cada gancho depende de endereços de uma versão específica. Um patch do jogo muda os endereços, então o primeiro passo é conferir o SHA-256 do executável (ou das funções envolvidas, como fazem os [três remendos](/nativo/arquitetura/remendos)). Se não bater, não aplica nada.

```cpp
// Confere o SHA-256 do executável antes de qualquer gancho.
#include <windows.h>
#include <wincrypt.h>
#include <vector>

bool HashConfere(const char* caminho, const BYTE esperado[32]) {
    HANDLE f = CreateFileA(caminho, GENERIC_READ, FILE_SHARE_READ,
                           nullptr, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;

    DWORD tam = GetFileSize(f, nullptr), lido = 0;
    std::vector<BYTE> buf(tam);
    ReadFile(f, buf.data(), tam, &lido, nullptr);
    CloseHandle(f);

    HCRYPTPROV prov = 0; HCRYPTHASH h = 0; BYTE hash[32]; DWORD n = 32;
    CryptAcquireContext(&prov, nullptr, nullptr, PROV_RSA_AES, CRYPT_VERIFYCONTEXT);
    CryptCreateHash(prov, CALG_SHA_256, 0, 0, &h);
    CryptHashData(h, buf.data(), tam, 0);
    CryptGetHashParam(h, HP_HASHVAL, hash, &n, 0);
    CryptDestroyHash(h);
    CryptReleaseContext(prov, 0);

    return memcmp(hash, esperado, 32) == 0;
}
```

Preferir **assinaturas de bytes** (padrões) a endereços fixos, para o gancho sobreviver a pequenas mudanças de versão (ver [Riscos](/arquitetura/roteiro#riscos-e-mitigacoes)).

## 2. Inspecionar a memória em tempo real

Confirmar que os buffers estão onde o jogo espera, usando um inspetor de memória anexado ao processo:

1. Anexar ao processo do jogo.
2. Procurar os endereços conhecidos (`0x9e1dac0` da CPU, `0x9e1dad0` da GPU).
3. Conferir que a região é contígua.
4. Observar leituras e escritas enquanto o jogo roda.

## 3. Validar o render

Com um capturador de quadros do D3D12 e o **debug layer** ligado:

1. Capturar um quadro.
2. Ver se as chamadas de desenho chegam à GPU.
3. Conferir os heaps de descritores.
4. Confirmar que o debug layer do D3D12 não acusa erro de validação.

Isto liga direto com os [problemas comuns](/problemas/): se o render não sai, o sinal no log diz qual camada falhou.
