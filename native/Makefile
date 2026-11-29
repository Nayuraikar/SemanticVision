# Sequential C++20 reference + OpenMP and NEON backends. Apple clang is named explicitly: the `clang` on PATH may be
# another toolchain.
#   make              -> build/pagp_kernel            (all backends)
#   make OPENMP=0     -> build/pagp_kernel_noomp      (no OpenMP backend, no libomp needed)
#   make NEON=0       -> build/pagp_kernel_noneon
#   make METAL=0      -> build/pagp_kernel_nometal    (no Metal or hybrid backend)
#                    Metal shaders are compiled AT RUN TIME from source embedded in the binary, so the `metal`
#                    command-line compiler is not needed; safe math is set in src/metal_backend.mm and is required.
#   make NOVEC=1      -> build/pagp_kernel_novec      (compiler auto-vectorisation off; to check the baseline)
#   make SAN=1        -> build/pagp_kernel_san        (undefined-behaviour sanitiser + libc++ debug bounds checks)
# AddressSanitizer and ThreadSanitizer are left out: with Apple clang 17 on macOS 26.5 they hang or crash even on
# trivial programs.
# No -ffast-math; FMA contraction off so results do not depend on how expressions are fused. Every file gets the same
# flags; only src/kernel_omp.cpp is additionally compiled with OpenMP, so the reference is compiled identically in
# every variant.
CXX      := $(if $(filter default,$(origin CXX)),/usr/bin/clang++,$(CXX))
LIBOMP   ?= /opt/homebrew/opt/libomp
OPENMP   ?= 1
NEON     ?= 1
METAL    ?= 1
CXXFLAGS := -std=c++20 -O2 -ffp-contract=off -fno-fast-math -Wall -Wextra -Wpedantic -Werror -Iinclude -Isrc
LDFLAGS  :=
SRC      := src/kernel.cpp src/io.cpp src/main.cpp src/missing_backends.cpp
SUFFIX   :=

ifeq ($(OPENMP),1)
SRC      += src/kernel_omp.cpp
DEFINES  += -DPAGP_HAS_OPENMP
LDFLAGS  += -L$(LIBOMP)/lib -lomp
else
SUFFIX   := $(SUFFIX)_noomp
endif
ifeq ($(NEON),1)
SRC      += src/kernel_neon.cpp
DEFINES  += -DPAGP_HAS_NEON
else
SUFFIX   := $(SUFFIX)_noneon
endif
ifeq ($(METAL),1)
SRC      += src/kernel_hybrid.cpp
MMSRC    := src/metal_backend.mm
DEFINES  += -DPAGP_HAS_METAL
LDFLAGS  += -framework Metal -framework Foundation
else
SUFFIX   := $(SUFFIX)_nometal
endif
ifdef NOVEC
CXXFLAGS += -fno-vectorize -fno-slp-vectorize
SUFFIX   := $(SUFFIX)_novec
endif
ifdef SAN
CXXFLAGS += -g -fsanitize=undefined -fno-sanitize-recover=all -D_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_DEBUG
LDFLAGS  += -fsanitize=undefined
SUFFIX   := $(SUFFIX)_san
endif

BIN  := build/pagp_kernel$(SUFFIX)
OBJ  := $(SRC:src/%.cpp=build/obj$(SUFFIX)/%.o) $(MMSRC:src/%.mm=build/obj$(SUFFIX)/%.o)
HDR  := include/pagp/kernel.hpp include/pagp/io.hpp include/pagp/backends.hpp include/pagp/gpu.hpp src/detail.hpp
GEN  := build/gen/metal_source.inc

all: $(BIN)

$(GEN): metal/shared_types.h metal/kernel.metal Makefile
	@mkdir -p $(@D)
	@{ printf 'R"PAGPMSL(\n#include <metal_stdlib>\n'; cat metal/shared_types.h metal/kernel.metal; printf ')PAGPMSL"\n'; } > $@

build/obj$(SUFFIX)/metal_backend.o: src/metal_backend.mm $(GEN) metal/shared_types.h $(HDR) Makefile
	@mkdir -p $(@D)
	$(CXX) $(CXXFLAGS) $(DEFINES) -fobjc-arc -Ibuild/gen -c $< -o $@

build/obj$(SUFFIX)/kernel_omp.o: EXTRA := -Xpreprocessor -fopenmp -I$(LIBOMP)/include

build/obj$(SUFFIX)/%.o: src/%.cpp $(HDR) Makefile
	@mkdir -p $(@D)
	$(CXX) $(CXXFLAGS) $(DEFINES) $(EXTRA) -c $< -o $@

$(BIN): $(OBJ)
	$(CXX) $(CXXFLAGS) $(OBJ) $(LDFLAGS) -o $@

clean:
	rm -rf build

.PHONY: all clean
