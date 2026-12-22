#pragma once
#include "panel_base.h"

namespace hp {
// Índices estables de las tablas que genera Studio. Un enlace no duplica
// ni la suscripción de la entidad ni los controles del detalle.
struct Component {
  int page, x, y, width, height;
  const char *title;
  int color, card, item, slot, destination, area;
  bool clock, tasks, brightness;
};
inline std::vector<Component> components;
inline int home_page = -1, studio_page = -1;
inline void (*open_tasks_view)();
inline string studio_clock;

inline void activate_component(int index) {
  const auto &c = components[index];
  if (c.tasks)
    open_tasks_view();
  else if (c.area >= 0) {
    room = c.area;
    page[1] = 0;
    open_rooms();
  } else if (c.destination >= 0)
    studio_page = c.destination;
  else if (c.card >= 0) {
    open_card(c.card);
    if (c.item >= 0 && items[c.item].controllable())
      target_item = c.item;
  }
}

// Solo se crean los objetos visibles y sus direcciones se mantienen para LVGL.
inline void paint_studio(lv_obj_t *home, float pending) {
  static Tile tiles[32];
  int used = 0;
  for (int i = 0; i < int(components.size()); i++) {
    auto &c = components[i];
    if (c.page != studio_page)
      continue;
    auto &tile = tiles[used++];
    if (!tile.box) {
      tile.init(home, c.x, c.y, c.width, c.height);
      lv_obj_set_style_text_font(tile.text, ::hp_value->get_lv_font(), 0);
    }
    lv_obj_set_pos(tile.box, c.x, c.y);
    lv_obj_set_size(tile.box, c.width, c.height);
    lv_obj_set_width(tile.text, c.width - 10);
    lv_obj_set_style_max_height(tile.text, c.height - 8, 0);
    lv_obj_set_style_text_color(tile.text, lv_color_hex(c.color), 0);
    string label = c.title, value;
    if (c.clock)
      value = studio_clock;
    else if (c.tasks)
      value = connected && std::isfinite(pending) ? std::to_string(int(pending)) : "--";
    else if (c.item >= 0) {
      const auto &d = items[c.item];
      if (!connected || !d.ready())
        value = connected ? "No disponible" : "Sin conexión";
      else if (c.slot == 1)
        value = d.values[1].empty() ? "--" : std::to_string((atoi(d.values[1].c_str()) * 100 + 127) / 255) + " %";
      else if (!c.brightness && d.is("light."))
        value = d.values[0] == "on" ? "Encendido" : "Apagado";
      else
        value = Reading{c.item, c.slot, nullptr}.value();
    } else if (c.card >= 0)
      value = cards[c.card].summary();
    if (!value.empty())
      label += "\n" + value;
    tile.set(label, activate_component, i);
  }
  for (; used < 32 && tiles[used].box; used++)
    show(tiles[used].box, false);
}
} // namespace hp
