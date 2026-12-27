#pragma once
#include "navigation.h"

namespace hp {
inline void show(lv_obj_t *obj, bool visible) {
  lv_obj_set_hidden(obj, !visible);
}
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

// El objeto conserva su dirección aunque se reutilice para otra tarjeta.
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
    pager.listen(box);
    lv_obj_add_event_cb(
        box,
        [](lv_event_t *ev) {
          auto *self = static_cast<Tile *>(lv_event_get_user_data(ev));
          dirty = true;
          if (!pager.suppress && self->action)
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
    pager.listen(button);
    lv_obj_add_event_cb(
        button,
        [](lv_event_t *event) {
          auto &self =
              *static_cast<PowerSwitch *>(lv_event_get_user_data(event));
          dirty = true;
          if (!pager.suppress && self.action)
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

// Los proyectos generados inicializan estas posiciones al arrancar.
struct DetailRect {
  int x = 0, y = 0, width = 0, height = 0;
  DetailRect or_default(DetailRect fallback) const {
    return width ? *this : fallback;
  }
  void place(lv_obj_t *obj) const {
    lv_obj_set_pos(obj, x, y);
    lv_obj_set_size(obj, width, height);
  }
  lv_obj_t *make_box(lv_obj_t *parent, int color = 0x0B1422) const {
    return box(parent, x, y, width, height, color);
  }
  void init(Tile &tile, lv_obj_t *parent) const {
    tile.init(parent, x, y, width, height);
  }
  void init(PowerSwitch &power, lv_obj_t *parent) const {
    power.init(parent, x, y);
  }
};

} // namespace hp
