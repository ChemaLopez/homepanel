#pragma once
#include "climate_detail.h"
#include "light_detail.h"
#include "panel_base.h"

namespace hp {
struct Grid {
  Tile names[4], sidebar[4], prev, next, title;
  PowerSwitch toggles[4];
  void init(lv_obj_t *root) {
    for (int i = 0; i < 4; i++) {
      int x = 246 + 384 * (i % 2), y = 86 + 181 * (i / 2);
      names[i].init(root, x, y, 370, 164);
      toggles[i].init(root, x + 258, y + 54);
      sidebar[i].init(root, 12, 12 + i * 108, 218, 98);
    }
    prev.init(root, 246, 12, 70, 62);
    title.init(root, 324, 12, 596, 62);
    next.init(root, 928, 12, 72, 62);
  }
  void paint(int tab, float pending, bool error) {
    int count = 0;
    for (const auto &d : items)
      if (tab ? d.area == room : d.favorite)
        ++count;
    int pages = std::max(1, (count + 3) / 4);
    page[tab] = std::clamp(page[tab], 0, pages - 1);
    prev.set(page[tab] ? "<" : "", [](int t) { --page[t]; }, tab);
    next.set(page[tab] + 1 < pages ? ">" : "", [](int t) { ++page[t]; }, tab);
    string caption = !tab            ? "Favoritos"
                     : areas.empty() ? "Sin habitaciones"
                                     : areas[room];
    title.set(error ? "Error de Home Assistant"
                    : caption + "   " + std::to_string(page[tab] + 1) + " / " +
                          std::to_string(pages));
    if (tab) {
      sidebar[0].set(room ? "Anterior" : "", [](int) {
        if (room > 0)
          --room;
        page[1] = 0;
      });
      sidebar[1].set(areas.empty() ? "" : areas[room], nullptr, 0, 0x116A68);
      sidebar[2].set(room + 1 < int(areas.size()) ? "Siguiente" : "", [](int) {
        if (room + 1 < int(areas.size()))
          ++room;
        page[1] = 0;
      });
      sidebar[3].set(areas.empty() ? ""
                                   : std::to_string(room + 1) + " / " +
                                         std::to_string(areas.size()));
    } else {
      sidebar[0].set("Pendientes\n" + (connected && std::isfinite(pending)
                                           ? std::to_string(int(pending))
                                           : string("--")));
      for (int i = 0; i < 3; i++)
        sidebar[i + 1].set(
            i < int(areas.size()) ? areas[i] : "",
            [](int n) {
              room = n;
              page[1] = 0;
              choose(-1);
              open_rooms();
            },
            i);
    }
    int slot = 0, skip = page[tab] * 4;
    for (int i = 0; i < int(items.size()) && slot < 4; i++) {
      auto &d = items[i];
      if (!(tab ? d.area == room : d.favorite) || skip-- > 0)
        continue;
      bool ok = connected && d.ready();
      bool control = ok && (d.is("light.") || d.is("switch."));
      auto *label = names[slot].text;
      lv_obj_set_width(label, control ? 240 : 356);
      lv_obj_align(label, LV_ALIGN_CENTER, control ? -56 : 0, 0);
      names[slot].set(
          d.name + "\n" + (ok ? d.status() : "No disponible") +
              (ok && d.mask ? "\nAjustar >" : ""),
          [](int n) {
            if (connected && items[n].ready() && items[n].mask) {
              choose(n);
              open_rooms();
            }
          },
          i);
      bool on = d.values[0] == "on";
      toggles[slot].set(control, on, [](int n) { command(n, "toggle"); }, i);
      ++slot;
    }
    if (!count) {
      names[0].set(tab ? "Sin dispositivos" : "Sin favoritos");
      lv_obj_center(names[0].text);
      show(toggles[0].button, false);
      slot = 1;
    }
    for (; slot < 4; slot++) {
      names[slot].set("");
      show(toggles[slot].button, false);
    }
  }
};

inline void render(lv_obj_t *home, lv_obj_t *rooms, lv_obj_t *bar, int tab,
                   bool online, float pending) {
  static Grid grids[2];
  static bool init = false;
  static int current = -1;
  if (!init) {
    grids[0].init(home);
    grids[1].init(rooms);
    init = true;
  }
  connected = online;
  if (tab != 1)
    choose(-1);
  if (current != detail) {
    if (climate_view.root)
      show(climate_view.root, false);
    if (light_view.root)
      show(light_view.root, false);
    current = detail;
    if (detail >= 0) {
      auto &item = items[detail];
      if (item.climate >= 0)
        climate_view.open(rooms, item);
      else
        light_view.open(rooms, bar, item);
    }
  }
  if (tab > 1)
    return;
  const bool error = error_until && int32_t(error_until - millis()) > 0;
  if (detail < 0)
    grids[tab].paint(tab, pending, error);
  else if (items[detail].climate >= 0)
    climate_view.paint(error);
  else
    light_view.paint(error);
}
} // namespace hp
