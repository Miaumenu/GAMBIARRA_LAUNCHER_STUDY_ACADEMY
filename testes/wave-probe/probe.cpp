// Lista os tiers da GPU e testa duas formas de rodar codigo wave32 numa GPU wave64.
// Uso: probe.exe <pasta-com-os-cso>
#define NOMINMAX
#include <windows.h>
#include <d3d12.h>
#include <dxgi1_4.h>
#include <wrl/client.h>
#include <cstdio>
#include <vector>
#include <string>
#include <algorithm>
using Microsoft::WRL::ComPtr;

#define OK(x) do { HRESULT h_ = (x); if (FAILED(h_)) { printf("FALHA 0x%08lX linha %d\n", h_, __LINE__); exit(1); } } while (0)

static const UINT ELEMS = 1u << 19, STRIDE = 10;

static ComPtr<ID3D12Device> dev;
static ComPtr<ID3D12CommandQueue> queue;
static ComPtr<ID3D12CommandAllocator> alloc;
static ComPtr<ID3D12GraphicsCommandList> cl;
static ComPtr<ID3D12Fence> fence;
static UINT64 fenceValue = 0, tsFreq = 0;

static ComPtr<ID3D12Resource> Buffer(UINT64 size, D3D12_HEAP_TYPE type, D3D12_RESOURCE_STATES state, D3D12_RESOURCE_FLAGS flags = D3D12_RESOURCE_FLAG_NONE) {
    D3D12_HEAP_PROPERTIES hp = { type };
    D3D12_RESOURCE_DESC d = {};
    d.Dimension = D3D12_RESOURCE_DIMENSION_BUFFER; d.Width = size; d.Height = 1; d.DepthOrArraySize = 1;
    d.MipLevels = 1; d.SampleDesc.Count = 1; d.Layout = D3D12_TEXTURE_LAYOUT_ROW_MAJOR; d.Flags = flags;
    ComPtr<ID3D12Resource> r;
    OK(dev->CreateCommittedResource(&hp, D3D12_HEAP_FLAG_NONE, &d, state, nullptr, IID_PPV_ARGS(&r)));
    return r;
}

static void Submit() {
    OK(cl->Close());
    ID3D12CommandList* l[] = { cl.Get() };
    queue->ExecuteCommandLists(1, l);
    OK(queue->Signal(fence.Get(), ++fenceValue));
    HANDLE ev = CreateEventW(nullptr, FALSE, FALSE, nullptr);
    OK(fence->SetEventOnCompletion(fenceValue, ev));
    if (WaitForSingleObject(ev, 20000) != WAIT_OBJECT_0) { printf("FALHA: GPU nao respondeu\n"); exit(1); }
    CloseHandle(ev);
    OK(dev->GetDeviceRemovedReason());
    OK(alloc->Reset());
    OK(cl->Reset(alloc.Get(), nullptr));
}

static void Caps() {
    D3D12_FEATURE_DATA_D3D12_OPTIONS o = {}; D3D12_FEATURE_DATA_D3D12_OPTIONS1 o1 = {};
    D3D12_FEATURE_DATA_D3D12_OPTIONS3 o3 = {}; D3D12_FEATURE_DATA_D3D12_OPTIONS5 o5 = {};
    D3D12_FEATURE_DATA_D3D12_OPTIONS6 o6 = {}; D3D12_FEATURE_DATA_D3D12_OPTIONS7 o7 = {};
    auto q = [](D3D12_FEATURE f, void* p, UINT n) { return SUCCEEDED(dev->CheckFeatureSupport(f, p, n)); };
    if (q(D3D12_FEATURE_D3D12_OPTIONS, &o, sizeof o)) {
        printf("ResourceBindingTier            %d\n", (int)o.ResourceBindingTier);
        printf("ResourceHeapTier               %d\n", (int)o.ResourceHeapTier);
        printf("TiledResourcesTier             %d\n", (int)o.TiledResourcesTier);
        printf("ConservativeRasterizationTier  %d\n", (int)o.ConservativeRasterizationTier);
        printf("TypedUAVLoadAdditionalFormats  %d\n", (int)o.TypedUAVLoadAdditionalFormats);
        printf("DoublePrecision                %d\n", (int)o.DoublePrecisionFloatShaderOps);
    }
    if (q(D3D12_FEATURE_D3D12_OPTIONS1, &o1, sizeof o1))
        printf("WaveOps %d  WaveLaneCountMin %u  Max %u  Int64 %d\n", (int)o1.WaveOps, o1.WaveLaneCountMin, o1.WaveLaneCountMax, (int)o1.Int64ShaderOps);
    if (q(D3D12_FEATURE_D3D12_OPTIONS3, &o3, sizeof o3)) printf("BarycentricsSupported          %d\n", (int)o3.BarycentricsSupported);
    if (q(D3D12_FEATURE_D3D12_OPTIONS5, &o5, sizeof o5)) printf("RaytracingTier (10=1.0)        %d\n", (int)o5.RaytracingTier);
    if (q(D3D12_FEATURE_D3D12_OPTIONS6, &o6, sizeof o6)) printf("VariableShadingRateTier        %d\n", (int)o6.VariableShadingRateTier);
    if (q(D3D12_FEATURE_D3D12_OPTIONS7, &o7, sizeof o7)) printf("MeshShaderTier (10=1.0)        %d\n", (int)o7.MeshShaderTier);
    for (int sm = 0x66; sm >= 0x60; sm--) {
        D3D12_FEATURE_DATA_SHADER_MODEL m = { (D3D_SHADER_MODEL)sm };
        if (q(D3D12_FEATURE_SHADER_MODEL, &m, sizeof m)) { printf("ShaderModel                    %d.%d\n", m.HighestShaderModel >> 4, m.HighestShaderModel & 15); break; }
    }
}

struct Result { std::vector<UINT> data; double ms; };

int main(int argc, char** argv) {
    std::string dir = argc > 1 ? argv[1] : ".";
    ComPtr<IDXGIFactory4> fac; OK(CreateDXGIFactory1(IID_PPV_ARGS(&fac)));
    ComPtr<IDXGIAdapter1> ad;
    for (UINT i = 0; fac->EnumAdapters1(i, &ad) != DXGI_ERROR_NOT_FOUND; i++) {
        DXGI_ADAPTER_DESC1 d; ad->GetDesc1(&d);
        if (d.VendorId == 0x1002 && SUCCEEDED(D3D12CreateDevice(ad.Get(), D3D_FEATURE_LEVEL_11_0, IID_PPV_ARGS(&dev)))) {
            printf("Adaptador: %ls  VRAM %llu MiB\n", d.Description, (unsigned long long)(d.DedicatedVideoMemory >> 20));
            break;
        }
    }
    if (!dev) { printf("FALHA: nenhuma GPU AMD com D3D12\n"); return 1; }
    Caps();
    // o titulo pede 1.245.184 vistas; os tiers 1 e 2 param em 1.000.000. So testa a CRIACAO do heap.
    for (UINT n : { 1000000u, 1245184u }) {
        D3D12_DESCRIPTOR_HEAP_DESC hd = { D3D12_DESCRIPTOR_HEAP_TYPE_CBV_SRV_UAV, n, D3D12_DESCRIPTOR_HEAP_FLAG_SHADER_VISIBLE };
        ComPtr<ID3D12DescriptorHeap> h;
        HRESULT hr = dev->CreateDescriptorHeap(&hd, IID_PPV_ARGS(&h));
        printf("Heap visivel com %u vistas: %s (0x%08lX)\n", n, SUCCEEDED(hr) ? "criado" : "recusado", hr);
    }
    OK(dev->GetDeviceRemovedReason());

    D3D12_COMMAND_QUEUE_DESC qd = {}; qd.Type = D3D12_COMMAND_LIST_TYPE_DIRECT;
    OK(dev->CreateCommandQueue(&qd, IID_PPV_ARGS(&queue)));
    OK(dev->CreateCommandAllocator(qd.Type, IID_PPV_ARGS(&alloc)));
    OK(dev->CreateCommandList(0, qd.Type, alloc.Get(), nullptr, IID_PPV_ARGS(&cl)));
    OK(dev->CreateFence(0, D3D12_FENCE_FLAG_NONE, IID_PPV_ARGS(&fence)));
    OK(queue->GetTimestampFrequency(&tsFreq));

    D3D12_ROOT_PARAMETER p[3] = {};
    p[0].ParameterType = D3D12_ROOT_PARAMETER_TYPE_SRV;
    p[1].ParameterType = D3D12_ROOT_PARAMETER_TYPE_UAV;
    p[2].ParameterType = D3D12_ROOT_PARAMETER_TYPE_32BIT_CONSTANTS; p[2].Constants.Num32BitValues = 1;
    D3D12_ROOT_SIGNATURE_DESC rsd = { 3, p };
    ComPtr<ID3DBlob> blob, err;
    OK(D3D12SerializeRootSignature(&rsd, D3D_ROOT_SIGNATURE_VERSION_1, &blob, &err));
    ComPtr<ID3D12RootSignature> rs;
    OK(dev->CreateRootSignature(0, blob->GetBufferPointer(), blob->GetBufferSize(), IID_PPV_ARGS(&rs)));

    const UINT64 inSize = ELEMS * 4ull, outSize = ELEMS * 4ull * STRIDE;
    auto in = Buffer(inSize, D3D12_HEAP_TYPE_UPLOAD, D3D12_RESOURCE_STATE_GENERIC_READ);
    auto out = Buffer(outSize, D3D12_HEAP_TYPE_DEFAULT, D3D12_RESOURCE_STATE_UNORDERED_ACCESS, D3D12_RESOURCE_FLAG_ALLOW_UNORDERED_ACCESS);
    auto rb = Buffer(outSize, D3D12_HEAP_TYPE_READBACK, D3D12_RESOURCE_STATE_COPY_DEST);
    auto tsrb = Buffer(16, D3D12_HEAP_TYPE_READBACK, D3D12_RESOURCE_STATE_COPY_DEST);
    D3D12_QUERY_HEAP_DESC qh = { D3D12_QUERY_HEAP_TYPE_TIMESTAMP, 2 };
    ComPtr<ID3D12QueryHeap> heap; OK(dev->CreateQueryHeap(&qh, IID_PPV_ARGS(&heap)));

    std::vector<UINT> input(ELEMS);
    UINT s = 12345;
    for (UINT i = 0; i < ELEMS; i++) { s = s * 1103515245u + 12345u; input[i] = (s >> 8) & 0xFFFF; }
    void* m; OK(in->Map(0, nullptr, &m)); memcpy(m, input.data(), inSize); in->Unmap(0, nullptr);

    // referencia na CPU: o que uma onda de 32 de verdade devolveria
    std::vector<UINT> ref(ELEMS * 6);
    for (UINT t = 0; t < ELEMS; t += 32) {
        UINT sum = 0, cnt = 0, mx = 0, oddSum = 0;
        for (UINT l = 0; l < 32; l++) { UINT v = input[t + l]; sum += v; cnt += v & 1; mx = std::max(mx, v); if (v & 1) oddSum += v; }
        UINT pre = 0;
        for (UINT l = 0; l < 32; l++) {
            UINT v = input[t + l]; UINT* r = &ref[(t + l) * 6];
            r[0] = sum; r[1] = pre; r[2] = cnt; r[3] = mx; r[4] = input[t + 5]; r[5] = (v & 1) ? oddSum : 0;
            pre += v;
        }
    }

    auto load = [&](const std::string& name) {
        std::string path = dir + "\\" + name + ".cso";
        FILE* f = nullptr; fopen_s(&f, path.c_str(), "rb");
        if (!f) { printf("FALHA: sem %s\n", path.c_str()); exit(1); }
        fseek(f, 0, SEEK_END); std::vector<char> code(ftell(f)); fseek(f, 0, SEEK_SET);
        fread(code.data(), 1, code.size(), f); fclose(f);
        D3D12_COMPUTE_PIPELINE_STATE_DESC d = {}; d.pRootSignature = rs.Get(); d.CS = { code.data(), code.size() };
        ComPtr<ID3D12PipelineState> pso; OK(dev->CreateComputePipelineState(&d, IID_PPV_ARGS(&pso)));
        return pso;
    };

    auto run = [&](ID3D12PipelineState* pso, UINT threads, UINT iter, bool readData) {
        cl->SetComputeRootSignature(rs.Get()); cl->SetPipelineState(pso);
        cl->SetComputeRootShaderResourceView(0, in->GetGPUVirtualAddress());
        cl->SetComputeRootUnorderedAccessView(1, out->GetGPUVirtualAddress());
        cl->SetComputeRoot32BitConstant(2, iter, 0);
        cl->EndQuery(heap.Get(), D3D12_QUERY_TYPE_TIMESTAMP, 0);
        cl->Dispatch(ELEMS / threads, 1, 1);
        D3D12_RESOURCE_BARRIER b = {}; b.Type = D3D12_RESOURCE_BARRIER_TYPE_UAV; b.UAV.pResource = out.Get();
        cl->ResourceBarrier(1, &b);
        cl->EndQuery(heap.Get(), D3D12_QUERY_TYPE_TIMESTAMP, 1);
        cl->ResolveQueryData(heap.Get(), D3D12_QUERY_TYPE_TIMESTAMP, 0, 2, tsrb.Get(), 0);
        if (readData) {
            D3D12_RESOURCE_BARRIER t = {}; t.Type = D3D12_RESOURCE_BARRIER_TYPE_TRANSITION;
            t.Transition = { out.Get(), 0, D3D12_RESOURCE_STATE_UNORDERED_ACCESS, D3D12_RESOURCE_STATE_COPY_SOURCE };
            cl->ResourceBarrier(1, &t);
            cl->CopyResource(rb.Get(), out.Get());
            std::swap(t.Transition.StateBefore, t.Transition.StateAfter);
            cl->ResourceBarrier(1, &t);
        }
        Submit();
        Result r; void* p2;
        OK(tsrb->Map(0, nullptr, &p2)); UINT64* ts = (UINT64*)p2; r.ms = (ts[1] - ts[0]) * 1000.0 / tsFreq; tsrb->Unmap(0, nullptr);
        if (readData) { OK(rb->Map(0, nullptr, &p2)); r.data.assign((UINT*)p2, (UINT*)p2 + ELEMS * STRIDE); rb->Unmap(0, nullptr); }
        return r;
    };

    struct V { const char* name; const char* label; UINT threads; };
    const V vs[3] = { { "ingenuo", "ingenuo (64 sem traducao)", 64 }, { "meia", "meia onda (32 + 32 mortas)", 32 }, { "pareado", "pareado (2x32 em 64)", 64 } };
    const char* ops[6] = { "soma", "prefixo", "contagem", "maximo", "ler-lane", "soma-no-desvio" };

    printf("\n== Correcao: %u elementos, erros contra a referencia wave32 da CPU ==\n", ELEMS);
    for (const V& v : vs) {
        auto pso = load(std::string(v.name) + "_alu");
        Result r = run(pso.Get(), v.threads, 0, true);
        UINT64 bad[6] = {}, lane = 0, mapped = 0;
        for (UINT e = 0; e < ELEMS; e++) {
            const UINT* o = &r.data[e * STRIDE];
            for (int k = 0; k < 6; k++) bad[k] += o[k] != ref[e * 6 + k];
            lane += o[6] != (e & 31); mapped += o[9];
        }
        printf("%-28s lanes=%u  lane==thread em %.2f%%\n  ", v.label, r.data[8], 100.0 * mapped / ELEMS);
        UINT64 total = lane;
        for (int k = 0; k < 6; k++) { printf("%s=%llu ", ops[k], (unsigned long long)bad[k]); total += bad[k]; }
        printf("lane-logica=%llu -> %s\n", (unsigned long long)lane, total ? "DIFERENTE" : "IGUAL");
    }

    struct W { const char* suffix; const char* label; UINT iter; };
    const W ws[2] = { { "_alu", "carga de ALU", 512 }, { "_wave", "carga de intrinsecos de onda", 64 } };
    for (const W& w : ws) {
        printf("\n== Tempo na GPU: %s, mediana de 15 ==\n", w.label);
        ComPtr<ID3D12PipelineState> pso[3];
        for (int i = 0; i < 3; i++) pso[i] = load(std::string(vs[i].name) + w.suffix);
        std::vector<double> t[3];
        for (int rep = -2; rep < 15; rep++)          // 2 voltas de aquecimento
            for (int i = 0; i < 3; i++) {            // intercalado, para o clock afetar todos igual
                Result r = run(pso[i].Get(), vs[i].threads, w.iter, false);
                if (rep >= 0) t[i].push_back(r.ms);
            }
        for (auto& x : t) std::sort(x.begin(), x.end());
        for (int i = 0; i < 3; i++)
            printf("%-28s %8.3f ms  (min %.3f, max %.3f)  %.2fx do pareado\n", vs[i].label, t[i][7], t[i].front(), t[i].back(), t[i][7] / t[2][7]);
    }
    return 0;
}
