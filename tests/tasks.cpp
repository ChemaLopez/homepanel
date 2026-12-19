#include "../firmware/features/todo/task_page.h"
#include <cassert>
#include <iostream>

int main() {
  using namespace hp;
  TaskPage t;
  assert(trimmed("  café con leche  ") == "café con leche");
  assert(trimmed("  \t\n").empty());
  assert(t.begin(1) && !t.begin(2));
  assert(t.accept(0, {}));
  assert(t.pages() == 1 && !t.move(1));
  assert(!t.can_finish(0));
  std::array<Task, 6> rows{};
  rows[0] = {"a", "Pan"};
  rows[1] = {"b", "Pan"};
  t.accept(7, rows);
  assert(!t.can_finish(1));
  t.painted = true;
  assert(t.pages() == 2 && t.can_finish(1) && t.rows[1].uid == "b");
  assert(!t.can_finish(-1) && !t.can_finish(6));
  assert(t.move(1) && !t.can_finish(1) && !t.move(1));
  std::cout << t.query("todo.prueba") << "\n";
  assert(!t.accept(6, {}) && t.page == 0);
  t.select(true);
  t.accept(2, rows);
  t.painted = true;
  assert(!t.can_finish(0));
  t.disconnected();
  assert(t.rows[0].title == "Pan" && !t.valid);
  assert(t.begin(UINT32_MAX - 100));
  t.tick(21000);
  assert(!t.busy && !t.valid);
}
