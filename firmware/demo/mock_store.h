#pragma once
#include "task_page.h"

namespace hp {
// Mantiene los datos solo hasta reiniciar. La posición da un UID estable.
struct DemoStore {
  struct Entry {
    std::string title;
    bool done = false;
  };
  std::array<Entry, 32> items{{
    {"Comprar café"}, {"Regar las plantas"}, {"Llamar a Marta"},
    {"Probar la pantalla táctil"}, {"Leer un capítulo"}, {"Comprar café"},
    {"Revisar el correo"}, {"Conectar la antena", true}
  }};
  int used = 8;

  int pending() const {
    int count = 0;
    for (int i = 0; i < used; ++i) count += !items[i].done;
    return count;
  }

  bool add(std::string text) {
    auto title = trimmed(std::move(text));
    if (title.empty() || used == static_cast<int>(items.size())) return false;
    items[used++] = {std::move(title), false};
    return true;
  }

  bool finish(const TaskPage &view, int row) {
    if (!view.can_finish(row)) return false;
    for (int i = 0; i < used; ++i) {
      if (!items[i].done && view.rows[row].uid == std::to_string(i)) {
        items[i].done = true;
        return true;
      }
    }
    return false;
  }

  void read(TaskPage &view) const {
    // Si desaparece la última página, accept ajusta el índice y se relee.
    for (;;) {
      std::array<Task, TaskPage::size> page{};
      int count = 0;
      for (int i = 0; i < used; ++i) {
        if (items[i].done != view.completed) continue;
        int offset = count++ - view.page * TaskPage::size;
        if (offset >= 0 && offset < TaskPage::size)
          page[offset] = {std::to_string(i), items[i].title};
      }
      if (view.accept(count, std::move(page))) return;
    }
  }
};
inline DemoStore demo;
}  // namespace hp
