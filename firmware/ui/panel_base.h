#pragma once
#include <array>
#include <string>
#include <vector>

namespace hp {
using std::string;
inline string climate_label(const string &key) {
  static const char *names[][2] = {
      {"off", "Apagado"},       {"auto", "Auto"},
      {"cool", "Frío"},         {"heat", "Calor"},
      {"fan_only", "Ventilar"}, {"dry", "Secar"},
      {"heat_cool", "Mixto"},   {"low", "Baja"},
      {"medium", "Media"},      {"middle", "Media"},
      {"high", "Alta"},         {"heating", "Calentando"},
      {"cooling", "Enfriando"}, {"idle", "En espera"},
      {"fan", "Ventilando"},    {"drying", "Secando"}};
  for (auto &pair : names)
    if (key == pair[0])
      return pair[1];
  return key;
}
struct Item {
  int area;
  bool favorite;
  string entity, name, unit, kind;
  int mask, low, high;
  std::vector<string> effects;
  std::array<string, 5> values{}; // State and four domain-specific attributes
  int climate = -1;
  bool is(const char *domain) const { return entity.rfind(domain, 0) == 0; }
  bool ready() const {
    const auto &s = values[0];
    return !s.empty() && s != "unavailable" && s != "unknown";
  }
  string status() const {
    const bool on = values[0] == "on";
    if (is("climate.")) {
      auto &temp = values[2];
      return climate_label(values[0]) +
             (temp.empty() || temp == "None" ? "" : " · " + temp + unit);
    }
    if (is("sensor."))
      return values[0] + " " + unit;
    if (is("binary_sensor.")) {
      if (kind == "door" || kind == "window" || kind == "opening")
        return on ? "Abierta" : "Cerrada";
      if (kind == "motion")
        return on ? "Movimiento" : "Sin movimiento";
      return on ? "Activo" : "Inactivo";
    }
    if (on && atoi(values[1].c_str()) > 0)
      return std::to_string((atoi(values[1].c_str()) * 100 + 127) / 255) + " %";
    return on ? "Encendido" : "Apagado";
  }
};
inline std::vector<Item> items;
inline std::vector<string> areas;
inline void (*send)(string, string, string);
inline void (*open_rooms)();
inline uint32_t error_until = 0;
inline int room = 0, page[2]{}, detail = -1;
inline bool connected = false;
inline void show(lv_obj_t *obj, bool visible) {
  lv_obj_set_hidden(obj, !visible);
}
inline void command(int index, string key, string value = "") {
  if (connected && index >= 0 && items[index].ready())
    send(key, items[index].entity, value);
}
inline void choose(int index) { detail = index; }

inline lv_obj_t *box(lv_obj_t *parent, int x, int y, int w, int h,
                     int color = 0x0B1422) {
  auto *obj = lv_obj_create(parent);
  lv_obj_set_size(obj, w, h);
  lv_obj_set_pos(obj, x, y);
  lv_obj_set_scrollable(obj, false);
  lv_obj_set_style_pad_all(obj, 0, 0);
  lv_obj_set_style_bg_color(obj, lv_color_hex(color), 0);
  lv_obj_set_style_border_width(obj, 0, 0);
  return obj;
}

// Fixed widget count regardless of the number of registered devices.
struct Tile {
  lv_obj_t *box = nullptr, *text = nullptr;
  void (*action)(int) = nullptr;
  int arg = 0;
  void init(lv_obj_t *parent, int x, int y, int w, int h) {
    box = lv_button_create(parent);
    lv_obj_set_size(box, w, h);
    lv_obj_set_pos(box, x, y);
    lv_obj_set_style_shadow_width(box, 0, 0);
    lv_obj_set_style_pad_all(box, 0, 0);
    lv_obj_set_style_radius(box, 12, 0);
    text = lv_label_create(box);
    lv_obj_set_width(text, w - 10);
    lv_obj_set_style_max_height(text, h - 8, 0);
    lv_label_set_long_mode(text, LV_LABEL_LONG_DOT);
    lv_obj_set_style_text_align(text, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_center(text);
    lv_obj_add_event_cb(
        box,
        [](lv_event_t *ev) {
          auto *self = static_cast<Tile *>(lv_event_get_user_data(ev));
          if (self->action)
            self->action(self->arg);
        },
        LV_EVENT_CLICKED, this);
    show(box, false);
  }
  int color = -1;
  void set(const string &s, void (*fn)(int) = nullptr, int value = 0,
           int bg = 0x192A40) {
    action = fn;
    arg = value;
    if (color != bg) {
      color = bg;
      lv_obj_set_style_bg_color(box, lv_color_hex(bg), 0);
    }
    if (s != lv_label_get_text(text))
      lv_label_set_text(text, s.c_str());
    show(box, !s.empty());
  }
};

// El estado visible procede de Home Assistant, incluso tras un toque.
struct PowerSwitch {
  lv_obj_t *button = nullptr;
  void (*action)(int) = nullptr;
  int arg = 0;
  int state = -1;
  void init(lv_obj_t *parent, int x, int y) {
    button = lv_button_create(parent);
    lv_obj_set_size(button, 100, 56);
    lv_obj_set_pos(button, x, y);
    lv_obj_set_style_bg_opa(button, LV_OPA_TRANSP, 0);
    lv_obj_set_style_shadow_width(button, 0, 0);
    lv_obj_set_style_border_width(button, 0, 0);
    lv_obj_set_style_radius(button, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_ext_click_area(button, 8);
    lv_obj_add_event_cb(
        button,
        [](lv_event_t *event) {
          auto &self =
              *static_cast<PowerSwitch *>(lv_event_get_user_data(event));
          if (self.action)
            self.action(self.arg);
        },
        LV_EVENT_CLICKED, this);
    show(button, false);
  }
  void set(bool enabled, bool on, void (*fn)(int), int value = 0) {
    action = enabled ? fn : nullptr;
    arg = value;
    if (enabled && state != int(on)) {
      state = on;
      auto *image = on ? ::hp_power_on : ::hp_power_off;
      lv_obj_set_style_bg_image_src(button, image->get_lv_image_dsc(), 0);
    }
    show(button, enabled);
  }
};

} // namespace hp
