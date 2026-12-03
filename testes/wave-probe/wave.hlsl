// Shader sintetico (nada vem do jogo). Simula um programa escrito para onda de 32:
// cada bloco de 32 elementos espera ser "uma onda".
//   THREADS=64 PAIRED=0  -> ingenuo: roda como esta numa onda de 64
//   THREADS=32 PAIRED=0  -> meia onda: 32 lanes vivas, 32 mortas
//   THREADS=64 PAIRED=1  -> pareado: duas ondas logicas de 32 numa de 64
StructuredBuffer<uint> In : register(t0);
RWStructuredBuffer<uint> Out : register(u0); // 10 uints por elemento
cbuffer C : register(b0) { uint Iter; };

#if PAIRED
#define HALF (WaveGetLaneIndex() >> 5)
#define SEL(a, b) (HALF == 0 ? (a) : (b))
uint LSum(uint v)    { uint a = WaveActiveSum(HALF == 0 ? v : 0); uint b = WaveActiveSum(HALF == 1 ? v : 0); return SEL(a, b); }
uint LMax(uint v)    { uint a = WaveActiveMax(HALF == 0 ? v : 0); uint b = WaveActiveMax(HALF == 1 ? v : 0); return SEL(a, b); }
uint LCount(bool c)  { uint a = WaveActiveCountBits(c && HALF == 0); uint b = WaveActiveCountBits(c && HALF == 1); return SEL(a, b); }
// so vale fora de desvio: todas as lanes precisam estar ativas
uint LPrefix(uint v) { uint a = WaveActiveSum(HALF == 0 ? v : 0); return WavePrefixSum(v) - SEL(0, a); }
uint LReadAt(uint v, uint i) { uint a = WaveReadLaneAt(v, i); uint b = WaveReadLaneAt(v, i + 32); return SEL(a, b); }
uint LLane()         { return WaveGetLaneIndex() & 31; }
#else
uint LSum(uint v)    { return WaveActiveSum(v); }
uint LMax(uint v)    { return WaveActiveMax(v); }
uint LCount(bool c)  { return WaveActiveCountBits(c); }
uint LPrefix(uint v) { return WavePrefixSum(v); }
uint LReadAt(uint v, uint i) { return WaveReadLaneAt(v, i); }
uint LLane()         { return WaveGetLaneIndex(); }
#endif

[numthreads(THREADS, 1, 1)]
void main(uint3 gid : SV_GroupID, uint gi : SV_GroupIndex)
{
    uint e = gid.x * THREADS + gi;
    uint v = In[e];

    // carga de ALU (ou de intrinsecos de onda) para medir tempo
    uint x = v;
    [loop] for (uint k = 0; k < Iter; k++) {
        x = x * 1664525u + 1013904223u;
#if WAVEHEAVY
        x ^= LSum(x & 255u);
#endif
    }

    uint o = e * 10;
    Out[o + 0] = LSum(v);
    Out[o + 1] = LPrefix(v);
    Out[o + 2] = LCount((v & 1) != 0);
    Out[o + 3] = LMax(v);
    Out[o + 4] = LReadAt(v, 5);
    uint d = 0;
    [branch] if ((v & 1) != 0) d = LSum(v); // soma dentro de desvio divergente
    Out[o + 5] = d;
    Out[o + 6] = LLane();
    Out[o + 7] = x;
    Out[o + 8] = WaveGetLaneCount();
    Out[o + 9] = WaveGetLaneIndex() == gi ? 1 : 0;
}
