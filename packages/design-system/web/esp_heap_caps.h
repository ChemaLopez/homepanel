#pragma once
#include <cstdlib>

// En WebAssembly la memoria de dibujo pertenece a la instancia del visor.
constexpr int MALLOC_CAP_INTERNAL = 0, MALLOC_CAP_8BIT = 0,
              MALLOC_CAP_SPIRAM = 0;
inline void *heap_caps_malloc(size_t size, int) { return malloc(size); }
inline size_t heap_caps_get_free_size(int) { return 0; }
inline void *heap_caps_aligned_alloc(size_t, size_t, int) { return nullptr; }
