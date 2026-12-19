#pragma once
#include <array>
#include <algorithm>
#include <cstdint>
#include <string>
#include <utility>

// Código independiente de ESPHome para poder probarlo en un ordenador.
namespace hp {
struct Task {
  std::string uid, title;
};

struct TaskPage {
  static constexpr int size = 6;
  std::array<Task, size> rows{};
  // Bloquear pulsaciones si la respuesta cambió desde el último dibujado.
  bool painted = false;
  int page = 0, total = 0;
  bool completed = false, busy = false, valid = false;
  std::string notice = "Esperando conexión";
  uint32_t started = 0;

  bool begin(uint32_t now) {
    if (busy) return false;
    busy = true;
    started = now;
    notice = "Sincronizando...";
    return true;
  }
  void fail(const char *reason) {
    busy = valid = false;
    notice = reason;
  }
  void disconnected() { fail("Sin conexión"); }
  void tick(uint32_t now) {
    if (busy && now - started > 20000U) fail("Tiempo agotado");
  }
  int pages() const { return total > 0 ? (total - 1) / size + 1 : 1; }
  bool move(int delta) {
    if (busy || page + delta < 0 || page + delta >= pages()) return false;
    page += delta;
    clear_rows();
    return true;
  }
  void clear_rows() {
    painted = false;
    rows = {};
    valid = false;
  }
  void select(bool done) {
    completed = done;
    page = total = 0;
    clear_rows();
  }
  bool can_finish(int i) const {
    return painted && valid && !busy && !completed && i >= 0 && i < size && !rows[i].uid.empty();
  }
  // Si se eliminó la última fila de la última página se necesita otra lectura.
  bool accept(int count, std::array<Task, size> items) {
    busy = false;
    total = count;
    if (page >= pages()) {
      page = pages() - 1;
      clear_rows();
      return false;
    }
    painted = false;
    rows = std::move(items);
    valid = true;
    notice = count ? "" : "Sin tareas";
    return true;
  }

  // Home Assistant ejecuta Jinja. Solo viajan seis pares UID/título por consulta.
  std::string query(const std::string &entity) const {
    const auto offset = std::to_string(page * size);
    const auto end = std::to_string((page + 1) * size);
    return "{% set a = response['" + entity + "']['items'] %}"
           "{% set b = a[" + offset + ":" + end + "] %}"
           "{{ dict(total=a|length, ids=b|map(attribute='uid')|list, "
           "titles=b|map(attribute='summary')|list) }}";
  }
};

// ESPHome declara globals antes de incluir las cabeceras de usuario.
inline TaskPage tasks;

inline std::string trimmed(std::string s) {
  auto first = s.find_first_not_of(" \t\r\n");
  if (first == std::string::npos) return {};
  return s.substr(first, s.find_last_not_of(" \t\r\n") - first + 1);
}
}  // namespace hp
