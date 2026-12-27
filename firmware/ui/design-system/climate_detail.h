#pragma once
#include "panel_base.h"

namespace hp {
struct ClimateSpec {
  double low, high, step;
  std::vector<string> modes, fans;
  string last_mode{};
  bool can_off = false;
};
inline std::vector<ClimateSpec> climates;
inline void add_climate(ClimateSpec spec) {
  items.back().climate = climates.size();
  auto off = std::find(spec.modes.begin(), spec.modes.end(), "off");
  if (off != spec.modes.end()) {
    spec.can_off = true;
    spec.modes.erase(off);
  }
  if (!spec.modes.empty())
    spec.last_mode = spec.modes.front();
  climates.push_back(std::move(spec));
}

struct ClimateLayout {
  DetailRect back, name, action, power, dial, caption, target, ambient, minus,
      plus, options;
};
inline ClimateLayout climate_layout;
struct ClimateView {
  lv_obj_t *root = nullptr, *dial, *options;
  PowerSwitch power;
  Tile back, name, action, caption, temp, room_temp, minus, plus;
  struct Row {
    lv_obj_t *container;
    Tile label;
    std::vector<Tile> buttons;
    bool with_icons;
    void init(lv_obj_t *parent, int y, const char *text, bool icons) {
      with_icons = icons;
      label.init(parent, 22, y, minimal_demo() ? 386 : 540, 40);
      lv_obj_set_style_text_align(label.text, LV_TEXT_ALIGN_LEFT, 0);
      label.set(text, nullptr, 0, 0x17273C);
      container = box(parent, 20, y + 47, minimal_demo() ? 398 : 566,
                      icons ? 113 : 75, 0x17273C);
      lv_obj_set_scrollable(container, true);
      lv_obj_set_scroll_dir(container, LV_DIR_HOR);
    }
    void build(const std::vector<string> &choices, void (*fn)(int)) {
      lv_obj_clean(container);
      buttons.clear();
      buttons.resize(choices.size());
      show(label.box, !choices.empty());
      show(container, !choices.empty());
      lv_obj_scroll_to_x(container, 0, LV_ANIM_OFF);
      int width = (minimal_demo() ? 398 : 566) /
                  std::clamp(int(choices.size()), 1, minimal_demo() ? 3 : 5);
      for (int i = 0; i < int(buttons.size()); i++) {
        auto &button = buttons[i];
        const auto &key = choices[i];
        button.init(container, i * width, 0, width - 8, with_icons ? 104 : 66);
        button.set(climate_label(key), fn, i);
        lv_obj_set_style_border_width(button.box, 2, 0);
        if (with_icons) {
          auto *image = key == "heat"       ? ::hp_heat
                        : key == "cool"     ? ::hp_cool
                        : key == "dry"      ? ::hp_dry
                        : key == "fan_only" ? ::hp_fan_only
                                            : ::hp_auto;
          auto *icon = box(button.box, 0, 0, 38, 38);
          lv_obj_set_style_bg_opa(icon, LV_OPA_TRANSP, 0);
          lv_obj_set_style_bg_image_src(icon, image->get_lv_image_dsc(), 0);
          lv_obj_set_clickable(icon, false);
          lv_obj_align(icon, LV_ALIGN_TOP_MID, 0, 12);
          lv_obj_align(button.text, LV_ALIGN_BOTTOM_MID, 0, -11);
        }
      }
    }
    void paint(const std::vector<string> &choices, const string &value,
               int accent) {
      for (size_t i = 0; i < buttons.size(); i++) {
        auto &b = buttons[i];
        bool selected = value == choices[i];
        auto tint = lv_color_hex(accent);
        lv_obj_set_style_border_color(
            b.box, selected ? tint : lv_color_hex(0x243a53), 0);
        lv_obj_set_style_text_color(
            b.text, selected ? tint : lv_color_hex(0xf1f6ff), 0);
        lv_obj_set_style_bg_color(
            b.box,
            selected ? lv_color_mix(tint, lv_color_hex(0x142338), 38)
                     : lv_color_hex(0x243a53),
            0);
      }
    }
  } modes, fans;
  double target = 0;
  int degrees = 0, accent = 0;
  uint32_t edited = 0;

  static void arc(lv_event_t *event) {
    auto &view = *static_cast<ClimateView *>(lv_event_get_user_data(event));
    lv_area_t rect;
    lv_obj_get_coords(view.dial, &rect);
    lv_draw_arc_dsc_t d;
    lv_draw_arc_dsc_init(&d);
    d.center = {rect.x1 + 150, rect.y1 + 150};
    d.radius = 149;
    d.width = 16;
    d.rounded = 1;
    d.start_angle = 135;
    d.end_angle = 405;
    d.color = lv_color_hex(0x243A53);
    lv_draw_arc(lv_event_get_layer(event), &d);
    if (view.degrees > 0) {
      d.end_angle = 135 + view.degrees;
      d.color = lv_color_hex(view.accent);
      lv_draw_arc(lv_event_get_layer(event), &d);
    }
  }
  static string number(double v) {
    char buf[24];
    snprintf(buf, sizeof(buf), "%.2f", v);
    string text(buf);
    while (text.back() == '0')
      text.pop_back();
    if (text.back() == '.')
      text.pop_back();
    return text;
  }
  static bool adjustable(const Item &item) {
    auto &mode = item.values[0];
    return (item.mask & 1) && mode != "off" && mode != "fan_only" &&
           mode != "dry";
  }
  void init(lv_obj_t *parent) {
    const int width = minimal_demo() ? 856 : 1024;
    root = box(parent, 0, 0, width, 456);
    climate_layout.back.or_default({20, 12, 70, 60}).init(back, root);
    back.set("<", [](int) { choose(-1); }, 0, 0x254362);
    climate_layout.name.or_default({96, 12, minimal_demo() ? 378 : 505, 60}).init(name, root);
    climate_layout.action.or_default({minimal_demo() ? 482 : 604, 12, minimal_demo() ? 242 : 264, 60}).init(action, root);
    climate_layout.power.or_default({width - 120, 13, 100, 56}).init(power, root);
    lv_obj_set_style_bg_opa(action.box, LV_OPA_TRANSP, 0);
    dial = climate_layout.dial.or_default({48, 90, 300, 300}).make_box(root);
    lv_obj_add_event_cb(dial, arc, LV_EVENT_DRAW_MAIN, this);
    climate_layout.caption.or_default({50, 62, 200, 40}).init(caption, dial);
    climate_layout.target.or_default({31, 106, 238, 70}).init(temp, dial);
    lv_obj_set_style_text_font(temp.text, ::hp_digits->get_lv_font(), 0);
    climate_layout.ambient.or_default({38, 180, 224, 45}).init(room_temp, dial);
    climate_layout.minus.or_default({98, 365, 92, 68}).init(minus, root);
    climate_layout.plus.or_default({204, 365, 92, 68}).init(plus, root);
    options = climate_layout.options.or_default({396, 88, width - 418, 348}).make_box(root, 0x17273C);
    modes.init(options, 21, "Modo", true);
    fans.init(options, 202, "Ventilador", false);
  }
  void open(lv_obj_t *parent, Item &item);
  void paint(bool error);
  void adjust(int delta);
};
inline ClimateView climate_view;
inline ClimateSpec *current_climate() {
  if (detail < 0 || items[detail].climate < 0 || !connected ||
      !items[detail].ready())
    return nullptr;
  return &climates[items[detail].climate];
}
inline void ClimateView::open(lv_obj_t *parent, Item &item) {
  if (!root)
    init(parent);
  show(root, true);
  edited = 0;
  auto &spec = climates[item.climate];
  modes.build(spec.modes, [](int i) {
    if (auto *s = current_climate())
      command(detail, "hvac_mode", s->modes[i]);
  });
  fans.build(spec.fans, [](int i) {
    if (auto *s = current_climate(); s && items[detail].values[0] != "off")
      command(detail, "fan_mode", s->fans[i]);
  });
}
inline void ClimateView::adjust(int delta) {
  auto *s = current_climate();
  if (!s || !adjustable(items[detail]))
    return;
  auto next = std::clamp(
      s->low + (std::round((target - s->low) / s->step) + delta) * s->step,
      s->low, s->high);
  if (next == target)
    return;
  target = next;
  edited = millis();
  command(detail, "temperature", number(target));
  paint(false);
}
inline void ClimateView::paint(bool error) {
  auto &item = items[detail];
  auto &s = climates[item.climate];
  auto &v =
      item.values; // mode, target, room temperature, fan mode, current action
  const bool ready = connected && item.ready();
  const bool on = v[0] != "off";
  if (on && ready)
    s.last_mode = v[0];
  name.set(error ? "Error de Home Assistant" : item.name);
  action.set(!ready
                 ? "No disponible"
                 : climate_label(v[4].empty() || v[4] == "None" ? v[0] : v[4]));
  bool power_control = ready && !s.last_mode.empty() && s.can_off;
  power.set(power_control, on, [](int) {
    if (auto *spec = current_climate())
      command(detail, "hvac_mode",
              items[detail].values[0] == "off" ? spec->last_mode : "off");
  });
  show(options, ready);
  int color = !on              ? 0x91a5bd
              : v[0] == "heat" ? 0xffac68
              : v[0] == "cool" ? 0x61caff
                               : 0x61e5cb;
  modes.paint(s.modes, v[0], color);
  fans.paint(s.fans, on ? v[3] : "", color);
  lv_obj_set_style_opa(fans.container, on ? LV_OPA_COVER : LV_OPA_40, 0);
  lv_obj_set_style_text_color(action.text, lv_color_hex(color), 0);
  lv_obj_set_style_text_color(room_temp.text, lv_color_hex(color), 0);
  bool adjust = ready && adjustable(item);
  if (!edited || millis() - edited > 1500) {
    char *end = nullptr;
    auto value = strtod(v[1].c_str(), &end);
    adjust =
        adjust && end != v[1].c_str() && *end == '\0' && std::isfinite(value);
    if (adjust)
      target = std::clamp(value, s.low, s.high);
  }
  int angle = adjust ? int(270 * (target - s.low) / (s.high - s.low)) : 0;
  if (degrees != angle || color != accent) {
    degrees = angle;
    accent = color;
    lv_obj_invalidate(dial);
  }
  string ambient =
      (!ready || v[2].empty() || v[2] == "None" || v[2] == "unavailable")
          ? "--"
          : v[2] + item.unit;
  if (item.ambient >= 0) {
    const auto &sensor = items[item.ambient];
    ambient =
        connected && sensor.ready() ? sensor.values[0] + sensor.unit : "--";
  }
  caption.set(adjust ? "Objetivo" : "Ambiente", nullptr, 0, 0x0B1422);
  temp.set(adjust ? number(target) + item.unit : ambient, nullptr, 0, 0x0B1422);
  room_temp.set(adjust ? "Ambiente " + ambient : "", nullptr, 0, 0x0B1422);
  auto change = [](int delta) { climate_view.adjust(delta); };
  minus.set(adjust ? "-" : "", change, -1, 0x254362);
  plus.set(adjust ? "+" : "", change, 1, 0x254362);
}
} // namespace hp
