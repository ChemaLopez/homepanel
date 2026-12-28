#pragma once
#include "appliance.h"
#ifdef __EMSCRIPTEN__
#include <set>
#endif

namespace hp {
// Índices estables de las tablas que genera el configurador. Un enlace no duplica
// ni la suscripción de la entidad ni los controles del detalle.
struct Face {
  int left, width, title_y, value_y, title_color, value_color;
  bool digits;
  int icon_x, icon_y;
  lv_image_dsc_t *(*picture)();
};
struct Component {
  int page, x, y, width, height;
  const char *title;
  int color, card, item, slot, destination, area;
  bool clock, tasks, brightness;
  int background, radius;
  Face face;
};
inline std::vector<Component> components;

inline void (*open_tasks_view)();
inline string panel_clock;

inline void activate_component(int index) {
  const auto &c = components[index];
  if (c.tasks)
    open_tasks_view();
  else if (c.area >= 0) {
    room = c.area;
    page[1] = 0;
    open_rooms();
  } else if (c.destination >= 0)
    editable_page = c.destination;
  else if (c.card >= 0) {
    open_card(c.card);
    if (c.item >= 0 && items[c.item].controllable())
      target_item = c.item;
  }
}

// Una celda puede cambiar de estilo al navegar. Reutiliza sus hijos y
// restablece también el centrado al regresar a un diseño clásico.
struct EditableTile : Tile {
  lv_obj_t *picture = nullptr, *reading = nullptr;
  PowerSwitch power;
  int previous = -1;
  void layout(const Component &c, int index) {
    if (previous == index)
      return;
    previous = index;
    const auto &f = c.face;
    lv_obj_set_pos(box, c.x, c.y);
    lv_obj_set_size(box, c.width, c.height);
    lv_obj_set_style_radius(box, c.radius, 0);
    if (f.picture) {
      if (!picture) {
        picture = lv_obj_create(box);
        lv_obj_remove_style_all(picture);
        lv_obj_set_clickable(picture, false);
        lv_obj_set_scrollable(picture, false);
      }
      auto *image = f.picture();
      lv_obj_set_size(picture, image->header.w, image->header.h);
      lv_obj_set_style_bg_image_src(picture, image, 0);
      lv_obj_set_pos(picture, f.icon_x, f.icon_y);
    }
    if (picture)
      show(picture, f.picture != nullptr);
    if (reading)
      show(reading, false);
    if (!f.width) {
      lv_obj_set_width(text, c.width - 10);
      lv_obj_set_style_max_height(text, c.height - 8, 0);
      lv_obj_set_style_text_font(text, ::hp_value->get_lv_font(), 0);
      lv_obj_set_style_text_color(text, lv_color_hex(c.color), 0);
      lv_obj_set_style_text_align(text, LV_TEXT_ALIGN_CENTER, 0);
      lv_obj_center(text);
      return;
    }
    lv_obj_set_width(text, f.width);
    lv_obj_set_style_max_height(text, 32, 0);
    lv_obj_set_style_text_font(text, ::body_font->get_lv_font(), 0);
    lv_obj_set_style_text_color(text, lv_color_hex(f.title_color), 0);
    lv_obj_set_style_text_align(text, LV_TEXT_ALIGN_LEFT, 0);
    lv_obj_align(text, LV_ALIGN_TOP_LEFT, f.left, f.title_y);
  }
  void paint(const Component &c, int index, const string &value) {
    bool changed = previous != index;
    layout(c, index);
    const auto &f = c.face;
    // El interruptor tiene su propia zona táctil. El resto de la tarjeta es
    // informativo, también cuando Home Assistant deja de responder.
    const bool simple =
        minimal_demo() && c.card >= 0 && cards[c.card].simple_switch();
    const bool narrow = c.width < 224;
    const int target = simple ? cards[c.card].quick : -1;
    const bool enabled = simple && power_available(items[target]);
    if (enabled && !power.button)
      power.init(box, 0, 0);
    if (power.button) {
      if (enabled)
        lv_obj_set_pos(power.button,
                       narrow ? (c.width - 100) / 2 : c.width - 116,
                       (c.height - 56) / 2);
      power.set(enabled, enabled && items[target].values[0] == "on",
                power_action, target);
    }
    show(text, !enabled || !narrow);
    if (enabled) {
      lv_obj_set_clickable(box, false);
      if (!narrow) {
        const int inset = c.width < 248 ? 10 : 16;
        lv_obj_set_width(text, c.width - 108 - 2 * inset);
        lv_obj_align(text, LV_ALIGN_LEFT_MID, inset, 0);
      }
      if (reading)
        show(reading, false);
      set(c.title, nullptr, 0, c.background);
      return;
    }
    if (simple && narrow) {
      lv_obj_set_width(text, c.width - 10);
      lv_obj_center(text);
    }
    if (simple && f.width) {
      lv_obj_set_width(text, f.width);
      lv_obj_align(text, LV_ALIGN_TOP_LEFT, f.left, f.title_y);
    }
    string label = c.title;
    if (!f.width && !value.empty())
      label += "\n" + value;
    const bool reading_only =
        simple || (minimal_demo() && c.card >= 0 &&
                   (c.item >= 0 ? !items[c.item].controllable()
                                : cards[c.card].first < 0));
    lv_obj_set_clickable(box, !reading_only);
    set(label, reading_only ? nullptr : activate_component, index,
        c.background);
    if (!f.width)
      return;
    if (value.empty()) {
      if (reading)
        show(reading, false);
      return;
    }
    if (!reading) {
      reading = lv_label_create(box);
      lv_label_set_long_mode(reading, LV_LABEL_LONG_DOT);
    }
    if (!changed && value == lv_label_get_text(reading)) {
      show(reading, true);
      return;
    }
    const bool small =
        f.width < 220 && (value == "Sin conexión" || value == "No disponible");
    const bool big = f.digits && value.find_first_not_of(
                                     "0123456789.,- °CF%") == string::npos;
    lv_obj_set_style_text_font(reading,
                               small ? ::body_font->get_lv_font()
                               : big ? ::hp_digits->get_lv_font()
                                     : ::hp_value->get_lv_font(),
                               0);
    lv_obj_set_style_text_color(reading, lv_color_hex(f.value_color), 0);
    lv_obj_set_width(reading, f.width);
    lv_obj_set_style_max_height(reading, big ? 68 : 42, 0);
    lv_obj_set_pos(reading, f.left, f.value_y);
    if (value != lv_label_get_text(reading))
      lv_label_set_text(reading, value.c_str());
    show(reading, true);
  }
};

#ifdef __EMSCRIPTEN__
inline std::set<int> react_home, react_rooms;
#endif

inline string item_value(const Component &c, float pending) {
  string value;
  if (c.clock)
    value = panel_clock;
  else if (c.tasks)
    value = connected && std::isfinite(pending) ? std::to_string(int(pending))
                                                : "--";
  else if (c.item >= 0) {
    const auto &d = items[c.item];
    if (!connected || !d.ready())
      value = connected ? "No disponible" : "Sin conexión";
    else if (c.face.width && d.is("cover.") && !d.values[1].empty() &&
             d.values[1].find_first_not_of("0123456789") == string::npos)
      value = d.values[1] + " %";
    else if (c.slot == 1)
      value = d.values[1].empty()
                  ? "--"
                  : std::to_string((atoi(d.values[1].c_str()) * 100 + 127) /
                                   255) +
                        " %";
    else if (!c.brightness && d.is("light."))
      value = d.values[0] == "on" ? "Encendido" : "Apagado";
    else
      value = Reading{c.item, c.slot, nullptr}.value();
  } else if (c.card >= 0)
    value = cards[c.card].summary();
  return value;
}

// Solo se crean los objetos visibles y sus direcciones se mantienen para LVGL.
inline void paint_editable_page(lv_obj_t *home, float pending) {
  static std::deque<EditableTile> tiles;
  static Pool<ApplianceTile> appliances;
  int used = 0;
  for (int i = 0; i < int(components.size()); i++) {
    auto &c = components[i];
    if (!pager.visible(c.page, c.x, c.width))
      continue;
    int x = c.x + pager.shift(c.page);
    if (c.item < 0 && c.card >= 0 && cards[c.card].appliance()) {
      appliances.next().paint(home, c.card, c.title, x, c.y, c.width, c.height);
      continue;
    }
    if (used == int(tiles.size()))
      tiles.emplace_back();
    auto &tile = tiles[used++];
    if (!tile.box)
      tile.init(home, c.x, c.y, c.width, c.height);
#ifdef __EMSCRIPTEN__
    lv_obj_set_style_opa(tile.box, react_home.count(i) ? LV_OPA_TRANSP : LV_OPA_COVER, 0);
#endif
    const auto value = item_value(c, pending);
    tile.paint(c, i, value);
    lv_obj_set_x(tile.box, x);
  }
  appliances.finish();
  for (; used < int(tiles.size()); used++)
    show(tiles[used].box, false);
}
} // namespace hp
