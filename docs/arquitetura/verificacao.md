---
title: "Verificação e validação"
description: "Conferir o hash antes de aplicar, inspecionar a memória e validar o render."
---

# Verificação e validação

Antes de confiar em qualquer gancho, o desenho exige provar três coisas: que a versão do jogo é a esperada, que a memória está onde deveria e que o render chega à GPU sem erro.

## 1. Conferir o hash antes de aplicar

Cada gancho depende de endereços de uma versão específica. Um patch do jogo muda os endereços, então o primeiro passo é conferir o SHA-256 do executável (ou das funções envolvidas, como fazem os [três remendos](/nativo/arquitetura/remendos)). Se não bater, não aplica nada.

```cpp
// Confere o SHA-256 do executável antes de qualquer gancho (BCrypt, em blocos).
#include <windows.h>
#include <bcrypt.h>
#include <cstring>
#pragma comment(lib, "bcrypt.lib")

bool HashConfere(const wchar_t* caminho, const BYTE esperado[32]) {
    HANDLE f = CreateFileW(caminho, GENERIC_READ, FILE_SHARE_READ, nullptr,
                           OPEN_EXISTING, FILE_FLAG_SEQUENTIAL_SCAN, nullptr);
    if (f == INVALID_HANDLE_VALUE) return false;

    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_HASH_HANDLE h = nullptr;
    bool ok = BCRYPT_SUCCESS(BCryptOpenAlgorithmProvider(&alg, BCRYPT_SHA256_ALGORITHM, nullptr, 0))
           && BCRYPT_SUCCESS(BCryptCreateHash(alg, &h, nullptr, 0, nullptr, 0, 0));

    static BYTE buf[1 << 20];                      // 1 MiB por vez: serve para > 4 GiB
    DWORD lido = 0;
    while (ok && ReadFile(f, buf, sizeof buf, &lido, nullptr) && lido > 0)
        ok = BCRYPT_SUCCESS(BCryptHashData(h, buf, lido, 0));

    BYTE hash[32]{};
    ok = ok && BCRYPT_SUCCESS(BCryptFinishHash(h, hash, sizeof hash, 0));
    if (h) BCryptDestroyHash(h);
    if (alg) BCryptCloseAlgorithmProvider(alg, 0);
    CloseHandle(f);

    return ok && memcmp(hash, esperado, 32) == 0;  // compara de verdade
}
```

O exemplo dos documentos de origem usava `GetFileSize` sem a parte alta (falha acima de 4 GiB), lia o arquivo inteiro para a RAM, usava a CryptoAPI antiga e terminava com `return true` sem comparar. Esta versão corrige os quatro pontos.

Preferir **assinaturas de bytes** (padrões) a endereços fixos, para o gancho sobreviver a pequenas mudanças de versão (ver [Riscos](/arquitetura/roteiro#riscos-e-mitigacoes)).

## 2. Inspecionar a memória em tempo real

Confirmar que os buffers estão onde o jogo espera, usando um inspetor de memória anexado ao processo:

1. Anexar ao processo do jogo.
2. Somar a base real do executável aos endereços conhecidos (`0x9e1dad0`, janela da CPU; `0x9e1dac0`, reserva da placa — são relativos à base `0x140000000`) e ler o ponteiro guardado em cada um. Não são valores para "buscar".
3. Conferir que a região é contígua.
4. Observar leituras e escritas enquanto o jogo roda.

## 3. Validar o render

Com um capturador de quadros do D3D12 e o **debug layer** ligado:

1. Capturar um quadro.
2. Ver se as chamadas de desenho chegam à GPU.
3. Conferir os heaps de descritores.
4. Confirmar que o debug layer do D3D12 não acusa erro de validação.

Isto liga direto com os [problemas comuns](/problemas/): se o render não sai, o sinal no log diz qual camada falhou.
