// A GPU consegue LER uma vista acima da posicao 1.000.000 do heap visivel?
// Uso: descritor.exe <pasta-com-descritor.cso>
#include <windows.h>
#include <d3d12.h>
#include <dxgi1_4.h>
#include <wrl/client.h>
#include <cstdio>
#include <vector>
#include <string>
using Microsoft::WRL::ComPtr;
#define OK(x) do { HRESULT h_ = (x); if (FAILED(h_)) { printf("FALHA 0x%08lX linha %d\n", h_, __LINE__); return 1; } } while (0)

static ID3D12Device* dev;

static ComPtr<ID3D12Resource> Buffer(UINT64 size, D3D12_HEAP_TYPE type, D3D12_RESOURCE_STATES state, D3D12_RESOURCE_FLAGS flags = D3D12_RESOURCE_FLAG_NONE) {
    D3D12_HEAP_PROPERTIES hp = { type };
    D3D12_RESOURCE_DESC d = {};
    d.Dimension = D3D12_RESOURCE_DIMENSION_BUFFER; d.Width = size; d.Height = 1; d.DepthOrArraySize = 1;
    d.MipLevels = 1; d.SampleDesc.Count = 1; d.Layout = D3D12_TEXTURE_LAYOUT_ROW_MAJOR; d.Flags = flags;
    ComPtr<ID3D12Resource> r;
    dev->CreateCommittedResource(&hp, D3D12_HEAP_FLAG_NONE, &d, state, nullptr, IID_PPV_ARGS(&r));
    return r;
}

int main(int argc, char** argv) {
    std::string path = std::string(argc > 1 ? argv[1] : ".") + "\\descritor.cso";
    ComPtr<IDXGIFactory4> fac; OK(CreateDXGIFactory1(IID_PPV_ARGS(&fac)));
    ComPtr<IDXGIAdapter1> ad; ComPtr<ID3D12Device> device;
    for (UINT i = 0; fac->EnumAdapters1(i, &ad) != DXGI_ERROR_NOT_FOUND; i++) {
        DXGI_ADAPTER_DESC1 d; ad->GetDesc1(&d);
        if (d.VendorId == 0x1002 && SUCCEEDED(D3D12CreateDevice(ad.Get(), D3D_FEATURE_LEVEL_11_0, IID_PPV_ARGS(&device)))) break;
    }
    if (!device) { printf("FALHA: nenhuma GPU AMD com D3D12\n"); return 1; }
    dev = device.Get();

    const UINT TOTAL = 1245184;
    const UINT at[] = { 0, 999999, 1000000, 1100000, TOTAL - 1 };
    const UINT N = 5, NULL_AT = 1200000;

    D3D12_DESCRIPTOR_HEAP_DESC hd = { D3D12_DESCRIPTOR_HEAP_TYPE_CBV_SRV_UAV, TOTAL, D3D12_DESCRIPTOR_HEAP_FLAG_SHADER_VISIBLE };
    ComPtr<ID3D12DescriptorHeap> heap; OK(dev->CreateDescriptorHeap(&hd, IID_PPV_ARGS(&heap)));
    const UINT inc = dev->GetDescriptorHandleIncrementSize(hd.Type);

    D3D12_SHADER_RESOURCE_VIEW_DESC sv = {};
    sv.Format = DXGI_FORMAT_R32_TYPELESS; sv.ViewDimension = D3D12_SRV_DIMENSION_BUFFER;
    sv.Shader4ComponentMapping = D3D12_DEFAULT_SHADER_4_COMPONENT_MAPPING;
    sv.Buffer.NumElements = 4; sv.Buffer.Flags = D3D12_BUFFER_SRV_FLAG_RAW;
    auto cpu = [&](UINT i) { D3D12_CPU_DESCRIPTOR_HANDLE h = heap->GetCPUDescriptorHandleForHeapStart(); h.ptr += (SIZE_T)i * inc; return h; };

    std::vector<ComPtr<ID3D12Resource>> src;
    for (UINT i = 0; i < N; i++) {
        auto b = Buffer(256, D3D12_HEAP_TYPE_UPLOAD, D3D12_RESOURCE_STATE_GENERIC_READ);
        void* m; OK(b->Map(0, nullptr, &m)); *(UINT*)m = 0xA0000000u + i; b->Unmap(0, nullptr);
        dev->CreateShaderResourceView(b.Get(), &sv, cpu(at[i]));
        src.push_back(b);
    }
    dev->CreateShaderResourceView(nullptr, &sv, cpu(NULL_AT)); // controle: vista nula de proposito

    D3D12_DESCRIPTOR_RANGE range = { D3D12_DESCRIPTOR_RANGE_TYPE_SRV, UINT_MAX, 0, 1, 0 };
    D3D12_ROOT_PARAMETER p[3] = {};
    p[0].ParameterType = D3D12_ROOT_PARAMETER_TYPE_DESCRIPTOR_TABLE; p[0].DescriptorTable = { 1, &range };
    p[1].ParameterType = D3D12_ROOT_PARAMETER_TYPE_UAV;
    p[2].ParameterType = D3D12_ROOT_PARAMETER_TYPE_32BIT_CONSTANTS; p[2].Constants.Num32BitValues = 2;
    D3D12_ROOT_SIGNATURE_DESC rsd = { 3, p };
    ComPtr<ID3DBlob> blob, err; OK(D3D12SerializeRootSignature(&rsd, D3D_ROOT_SIGNATURE_VERSION_1, &blob, &err));
    ComPtr<ID3D12RootSignature> rs; OK(dev->CreateRootSignature(0, blob->GetBufferPointer(), blob->GetBufferSize(), IID_PPV_ARGS(&rs)));

    FILE* f = nullptr; fopen_s(&f, path.c_str(), "rb");
    if (!f) { printf("FALHA: sem %s\n", path.c_str()); return 1; }
    fseek(f, 0, SEEK_END); std::vector<char> code(ftell(f)); fseek(f, 0, SEEK_SET); fread(code.data(), 1, code.size(), f); fclose(f);
    D3D12_COMPUTE_PIPELINE_STATE_DESC pd = {}; pd.pRootSignature = rs.Get(); pd.CS = { code.data(), code.size() };
    ComPtr<ID3D12PipelineState> pso; OK(dev->CreateComputePipelineState(&pd, IID_PPV_ARGS(&pso)));

    ComPtr<ID3D12CommandQueue> q; D3D12_COMMAND_QUEUE_DESC qd = {}; OK(dev->CreateCommandQueue(&qd, IID_PPV_ARGS(&q)));
    ComPtr<ID3D12CommandAllocator> al; OK(dev->CreateCommandAllocator(qd.Type, IID_PPV_ARGS(&al)));
    ComPtr<ID3D12GraphicsCommandList> cl; OK(dev->CreateCommandList(0, qd.Type, al.Get(), nullptr, IID_PPV_ARGS(&cl)));
    auto out = Buffer(256, D3D12_HEAP_TYPE_DEFAULT, D3D12_RESOURCE_STATE_UNORDERED_ACCESS, D3D12_RESOURCE_FLAG_ALLOW_UNORDERED_ACCESS);
    auto rb = Buffer(256, D3D12_HEAP_TYPE_READBACK, D3D12_RESOURCE_STATE_COPY_DEST);

    ID3D12DescriptorHeap* heaps[] = { heap.Get() };
    cl->SetDescriptorHeaps(1, heaps);
    cl->SetComputeRootSignature(rs.Get()); cl->SetPipelineState(pso.Get());
    cl->SetComputeRootDescriptorTable(0, heap->GetGPUDescriptorHandleForHeapStart());
    cl->SetComputeRootUnorderedAccessView(1, out->GetGPUVirtualAddress());
    for (UINT i = 0; i <= N; i++) {
        UINT c[2] = { i < N ? at[i] : NULL_AT, i };
        cl->SetComputeRoot32BitConstants(2, 2, c, 0);
        cl->Dispatch(1, 1, 1);
    }
    D3D12_RESOURCE_BARRIER t = {}; t.Type = D3D12_RESOURCE_BARRIER_TYPE_TRANSITION;
    t.Transition = { out.Get(), 0, D3D12_RESOURCE_STATE_UNORDERED_ACCESS, D3D12_RESOURCE_STATE_COPY_SOURCE };
    cl->ResourceBarrier(1, &t); cl->CopyResource(rb.Get(), out.Get()); OK(cl->Close());
    ID3D12CommandList* l[] = { cl.Get() }; q->ExecuteCommandLists(1, l);
    ComPtr<ID3D12Fence> fe; OK(dev->CreateFence(0, D3D12_FENCE_FLAG_NONE, IID_PPV_ARGS(&fe))); OK(q->Signal(fe.Get(), 1));
    HANDLE ev = CreateEventW(nullptr, FALSE, FALSE, nullptr); OK(fe->SetEventOnCompletion(1, ev));
    if (WaitForSingleObject(ev, 20000) != WAIT_OBJECT_0) { printf("FALHA: GPU nao respondeu\n"); return 1; }
    OK(dev->GetDeviceRemovedReason());

    void* m; OK(rb->Map(0, nullptr, &m)); const UINT* r = (const UINT*)m;
    int fails = 0;
    for (UINT i = 0; i <= N; i++) {
        UINT want = i < N ? 0xA0000000u + i : 0, idx = i < N ? at[i] : NULL_AT;
        fails += r[i] != want;
        printf("vista %7u%s lido 0x%08X esperado 0x%08X %s\n", idx, i < N ? "       " : " (nula)", r[i], want, r[i] == want ? "OK" : "ERRO");
    }
    printf(fails ? "RESULTADO: falhou\n" : "RESULTADO: leitura acima de 1.000.000 funciona\n");
    return fails;
}
