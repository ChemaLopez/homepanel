#pragma once
#include "panel_base.h"

namespace hp {
struct TravelButtons {
  Tile buttons[3];
  void init(lv_obj_t *root, int x, int y, int width) {
    for (int i = 0; i < 3; ++i)
      buttons[i].init(root, x + i * (width / 3), y, width / 3 - 6, 50);
  }
  void paint(int index, bool tilt = false) {
    const char *names[] = {"Abrir", "Parar", "Cerrar"};
    const int bits[] = {1, 8, 2, 16, 64, 32};
    int mask = 0;
    if (index >= 0) {
      const auto &d = items[index];
      if (connected && d.ready() && (d.is("cover.") || d.is("valve.")))
        mask = d.mask;
    }
    for (int i = 0; i < 3; ++i) {
      int action = i + (tilt ? 3 : 0);
      buttons[i].set(
          mask & bits[action] ? names[i] : "",
          [](int arg) {
            int index = arg / 6, action = arg % 6;
            if (items[index].sensitive && action % 3 != 1 && active_card < 0) {
              for (int i = 0; i < int(cards.size()); ++i)
                if (cards[i].quick == index) {
                  open_card(i);
                  break;
                }
            }
            travel(index, action);
          },
          index * 6 + action, i == 1 ? 0x805124 : 0x254362);
    }
  }
};

struct Percent {
  Tile label;
  lv_obj_t *slider;
  int value = 0;
  void init(lv_obj_t *root, int y);
  void paint(bool visible, string name, const string &raw) {
    show(slider, visible);
    if (!visible) {
      label.set("");
      return;
    }
    bool moving = lv_slider_is_dragged(slider);
    bool known = !raw.empty() && raw[0] >= '0' && raw[0] <= '9';
    if (!moving) {
      value = known ? std::clamp(atoi(raw.c_str()), 0, 100) : 0;
      if (lv_slider_get_value(slider) != value)
        lv_slider_set_value(slider, value, LV_ANIM_OFF);
    }
    label.set(name + "   " +
              (known || moving ? std::to_string(value) + " %" : "--"));
  }
};

struct CardView {
  lv_obj_t *root = nullptr, *confirmation, *controls;
  Tile back, name, prev, next, pager, rows[5], selected, adjust, mode,
      oscillate, direction, tilt;
  Tile vacuum[4];
  Tile question, accept, cancel, stop;
  TravelButtons main, slats;
  Percent position, angle;
  PowerSwitch power;
  void init(lv_obj_t *parent);
  void paint(bool error);
};
inline CardView card_view;

inline void Percent::init(lv_obj_t *root, int y) {
  label.init(root, 20, y, 438, 40);
  slider = lv_slider_create(root);
  lv_obj_set_size(slider, 390, 24);
  lv_obj_set_pos(slider, 44, y + 52);
  lv_slider_set_range(slider, 0, 100);
  lv_obj_set_ext_click_area(slider, 10);
  lv_obj_add_event_cb(
      slider,
      [](lv_event_t *event) {
        if (lv_event_get_code(event) != LV_EVENT_VALUE_CHANGED &&
            lv_event_get_code(event) != LV_EVENT_RELEASED)
          return;
        auto &p = *static_cast<Percent *>(lv_event_get_user_data(event));
        p.value = lv_slider_get_value(p.slider);
        dirty = true;
        if (lv_event_get_code(event) != LV_EVENT_RELEASED || target_item < 0)
          return;
        auto &d = items[target_item];
        if (d.is("fan.")) {
          int speed =
              std::clamp(int(round(round(p.value / d.step) * d.step)), 0, 100);
          command(target_item, "set_percentage", std::to_string(speed));
          return;
        }
        bool tilt = &p == &card_view.angle;
        string key = tilt             ? "set_cover_tilt_position"
                     : d.is("cover.") ? "set_cover_position"
                                      : "set_valve_position";
        string value = std::to_string(p.value);
        movement(target_item, key,
                 string(tilt ? "Inclinación " : "Posición ") + value + " %",
                 value);
      },
      LV_EVENT_ALL, this);
}

inline void CardView::init(lv_obj_t *parent) {
  const int width = minimal_demo() ? 856 : 1024;
  root = box(parent, 0, 0, width, 456);
  controls = box(root, 0, 0, 478, 456);
  back.init(root, 16, 10, 70, 58);
  back.set("<", [](int) { close_card(); });
  name.init(root, 94, 10, width - 374, 58);
  prev.init(root, width - 270, 10, 68, 58);
  pager.init(root, width - 194, 10, 100, 58);
  next.init(root, width - 86, 10, 68, 58);
  for (int i = 0; i < 5; ++i)
    rows[i].init(root, 478, 80 + i * 74, width - 498, 68);
  selected.init(controls, 20, 80, 438, 72);
  power.init(controls, 188, 162);
  adjust.init(controls, 20, 240, 438, 74);
  main.init(controls, 20, 162, 444);
  position.init(controls, 230);
  angle.init(controls, 370);
  tilt.init(controls, 20, 320, 154, 50);
  slats.init(controls, 180, 320, 284);
  for (int i = 0; i < 4; i++)
    vacuum[i].init(controls, 20 + (i % 2) * 222, 165 + (i / 2) * 68, 216, 60);
  mode.init(controls, 20, 320, 438, 56);
  oscillate.init(controls, 20, 385, 216, 56);
  direction.init(controls, 242, 385, 216, 56);
  if (minimal_demo()) {
    confirmation = box(root, 0, 0, 478, 456);
    question.init(confirmation, 20, 64, 438, 124);
    accept.init(confirmation, 244, 208, 214, 75);
    cancel.init(confirmation, 20, 208, 214, 75);
    stop.init(confirmation, 89, 316, 300, 72);
  } else {
    confirmation = box(root, 0, 0, 1024, 456);
    question.init(confirmation, 90, 64, 844, 124);
    accept.init(confirmation, 524, 208, 300, 75);
    cancel.init(confirmation, 200, 208, 300, 75);
    stop.init(confirmation, 362, 316, 300, 72);
  }
}

inline void CardView::paint(bool error) {
  auto &c = cards[active_card];
  int focus = c.focus_index(target_item);
  int pages = c.detail_pages();
  if (minimal_demo()) {
    int width = c.row_count() ? 856 : 478;
    lv_obj_set_width(root, width);
    lv_obj_set_x(confirmation, (width - 478) / 2);
    int title_width = pages > 1 ? 482 : width - 110;
    lv_obj_set_width(name.box, title_width);
    lv_obj_set_width(name.text, title_width - 10);
    lv_obj_set_style_text_color(selected.text,
                                lv_color_hex(room_styles[active_card].ink), 0);
  } else
    lv_obj_set_x(controls, c.row_count() ? 0 : 273);
  name.set(error ? "Error de Home Assistant" : c.name);
  prev.set(reading_page ? "<" : "", [](int) {
    if (reading_page)
      --reading_page;
  });
  next.set(reading_page + 1 < pages ? ">" : "", [](int) {
    if (active_card >= 0 &&
        reading_page + 1 < cards[active_card].detail_pages())
      ++reading_page;
  });
  pager.set(pages > 1 ? std::to_string(reading_page + 1) + " / " +
                            std::to_string(pages)
                      : "");
  int visible = std::min(5, c.row_count() - reading_page * 5);
  for (int i = 0; i < 5; ++i) {
    int pos = reading_page * 5 + i;
    if (i >= visible) {
      rows[i].set("");
      continue;
    }
    lv_obj_set_y(rows[i].box, 80 + (5 - visible) * 37 + i * 74);
    const auto &r = c.detail_row(pos, focus);
    bool control = !r.slot && items[r.index].controllable();
    rows[i].set(
        r.name() + "\n" + r.value() + (control ? "   >" : ""),
        [](int n) {
          if (n >= 0)
            target_item = n;
        },
        control ? r.index : -1);
  }
  int index = target_item;
  const auto &featured = c.readings[focus];
  auto &d = items[featured.index];
  bool ready = index >= 0 && connected && d.ready();
  bool sensor = index < 0;
  lv_obj_set_y(selected.box, sensor && !minimal_demo() ? 191 : 80);
  lv_obj_set_height(selected.box, sensor ? (minimal_demo() ? 356 : 142) : 72);
  lv_obj_set_style_max_height(selected.text,
                              sensor ? (minimal_demo() ? 340 : 132) : 64, 0);
  lv_obj_set_style_text_font(
      selected.text,
      sensor ? ::hp_value->get_lv_font() : ::body_font->get_lv_font(), 0);
  selected.set(featured.name() + (sensor && minimal_demo() ? "\n\n" : "\n") +
                   featured.value(),
               nullptr, 0,
               minimal_demo() ? room_styles[active_card].background : 0x192A40);
  power.set(ready && power_available(d), d.values[0] == "on", power_action,
            index);
  adjust.set(
      ready && (d.climate >= 0 || (d.is("light.") && d.mask)) ? "Ajustar >"
                                                              : "",
      [](int n) { choose(n); }, index);
  main.paint(index);
  slats.paint(index, true);
  bool robot = ready && d.is("vacuum.");
  const int bits[] = {8192, 4, 8, 16};
  const char *names[] = {"Iniciar", "Pausar", "Detener", "Volver a la base"};
  for (int i = 0; i < 4; i++)
    vacuum[i].set(
        robot && (d.mask & bits[i]) ? names[i] : "",
        [](int n) {
          const char *keys[] = {"start", "pause", "stop", "return_to_base"};
          command(n / 4, keys[n % 4]);
        },
        index * 4 + i, i == 2 ? 0x805124 : 0x254362);
  bool fan = ready && d.is("fan.");
  bool travel_device = ready && (d.is("cover.") || d.is("valve."));
  tilt.set(travel_device && (d.mask & 112) ? "Láminas" : "");
  position.paint(fan ? (d.mask & 1) : (travel_device && (d.mask & 4)),
                 fan ? "Velocidad" : "Posición", d.values[1]);
  angle.paint(travel_device && (d.mask & 128), "Inclinación", d.values[2]);
  if (travel_device && !(d.mask & 4) && !d.values[1].empty() &&
      std::isdigit(d.values[1][0]))
    position.label.set("Posición   " + d.values[1] + " %");
  if (travel_device && !(d.mask & 128) && !d.values[2].empty() &&
      std::isdigit(d.values[2][0]))
    angle.label.set("Inclinación   " + d.values[2] + " %");
  mode.set(
      fan && (d.mask & 8) && !d.effects.empty() ? "Modo   " + d.values[4] + " >"
                                                : "",
      [](int n) {
        auto &d = items[n];
        auto it = std::find(d.effects.begin(), d.effects.end(), d.values[4]);
        if (it == d.effects.end() || ++it == d.effects.end())
          it = d.effects.begin();
        if (it != d.effects.end())
          command(n, "set_preset_mode", *it);
      },
      index);
  if (robot && (d.mask & 32) && !d.effects.empty())
    mode.set(
        "Potencia   " + d.values[1] + " >",
        [](int n) {
          const auto &v = items[n];
          auto it = std::find(v.effects.begin(), v.effects.end(), v.values[1]);
          if (it == v.effects.end() || ++it == v.effects.end())
            it = v.effects.begin();
          command(n, "set_fan_speed", *it);
        },
        index);
  bool oscillating =
      d.values[2] == "True" || d.values[2] == "true" || d.values[2] == "on";
  oscillate.set(
      fan && (d.mask & 2) ? (oscillating ? "Oscilar: sí" : "Oscilar: no") : "",
      [](int n) {
        auto &s = items[n].values[2];
        command(n, "oscillate",
                s == "True" || s == "true" || s == "on" ? "false" : "true");
      },
      index);
  direction.set(
      fan && (d.mask & 4) ? (d.values[3] == "reverse" ? "Inverso" : "Directo")
                          : "",
      [](int n) {
        command(n, "set_direction",
                items[n].values[3] == "reverse" ? "forward" : "reverse");
      },
      index);
  auto &p = pending_action;
  if (!ready || p.index != index)
    p = {};
  show(confirmation, p.index >= 0);
  if (p.index < 0)
    return;
  question.set(d.name + "\n¿Confirmar " + p.caption + "?");
  accept.set("Confirmar", [](int) { accept_action(); }, 0, 0x116A68);
  cancel.set("Cancelar", [](int) { pending_action = {}; });
  bool slat = p.key.find("tilt") != string::npos;
  stop.set(
      d.mask & (slat ? 64 : 8) ? "Parar" : "",
      [](int action) {
        if (pending_action.index >= 0)
          travel(pending_action.index, action);
      },
      slat ? 4 : 1, 0x805124);
}
} // namespace hp
