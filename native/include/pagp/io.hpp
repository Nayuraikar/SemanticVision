// Binary files (little-endian; format in native/README.md). Readers reject short, long or implausible files.
#pragma once

#include <string>
#include <vector>

#include "pagp/kernel.hpp"

namespace pagp {

Workload read_workload(const std::string& path);
/// "PAGPD001", u32 B, M, P, 0, then B*M*P doubles.
void write_result(const std::string& path, const Result& r);
/// Raw doubles with no header (perceived Lab dumps and the de00 command).
void write_doubles(const std::string& path, const std::vector<double>& v);
std::vector<double> read_doubles(const std::string& path);

}  // namespace pagp
