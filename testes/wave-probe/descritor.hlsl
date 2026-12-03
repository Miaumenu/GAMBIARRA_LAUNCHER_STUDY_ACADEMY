// Le um descritor pelo indice, numa tabela sem limite (binding tier 3). Shader sintetico.
ByteAddressBuffer T[] : register(t0, space1);
RWByteAddressBuffer Out : register(u0);
cbuffer C : register(b0) { uint Index; uint Slot; };

[numthreads(1, 1, 1)]
void main()
{
    Out.Store(Slot * 4, T[Index].Load(0));
}
