#include "mock_store.h"
#include <cassert>

int main() {
  hp::DemoStore store;
  hp::TaskPage view;
  store.read(view);
  assert(store.pending() == 7 && view.pages() == 2);
  assert(!store.finish(view, 0));  // Aún sin pintar
  assert(view.move(1));
  store.read(view);
  view.painted = true;
  assert(store.finish(view, 0) && !store.finish(view, 0));
  store.read(view);
  assert(view.page == 0 && view.pages() == 1);
  view.painted = true;
  assert(view.rows[0].title == view.rows[5].title);
  assert(store.finish(view, 5));
  assert(store.items[5].done && !store.items[0].done);
  view.select(true);
  store.read(view);
  assert(view.total == 3 && !store.finish(view, 0));
  assert(!store.add("    "));
  assert(store.add("  Ñandú  ") && store.items[8].title == "Ñandú");
  while (store.used < 32) assert(store.add("Nueva"));
  assert(!store.add("Sin espacio"));
  assert(hp::DemoStore{}.pending() == 7);
}
