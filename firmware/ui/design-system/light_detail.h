#pragma once
#include "panel_base.h"
#include <esp_heap_caps.h>
namespace hp {
struct LightView {
  lv_obj_t *root = nullptr, *wheel, *cursor, *sample, *white, *tracks,
           *sliders[5]{};
  PowerSwitch power;
  Tile back, title, modes[3], presets[8], whites[3], effect, labels[5],
      values[5];
  int mode = 0;
  bool dragging = false;
  uint32_t edited = 0;
  static constexpr int radius = 138;
  static constexpr int palette[] = {0xff3046, 0xff8e24, 0xffe130, 0x24e27a,
                                    0x19c8ff, 0x4363ff, 0xb455ff, 0xff4eb0};
  static lv_color_t color_at(int x, int y) {
    float angle = atan2f(float(x), float(-y)) * 57.29578f;
    if (angle < 0)
      angle += 360;
    int sat =
        std::min(100, int(100 * sqrtf(float(x * x + y * y)) / radius + 0.5f));
    return lv_color_hsv_to_rgb(int(angle) % 360, sat, 100);
  }
  static int value(lv_obj_t *slider) { return lv_slider_get_value(slider); }
  static void put(lv_obj_t *slider, int v) {
    if (value(slider) != v)
      lv_slider_set_value(slider, v, LV_ANIM_OFF);
  }
  void set_rgb(int r, int g, int b) {
    put(sliders[0], r);
    put(sliders[1], g);
    put(sliders[2], b);
  }
  // Rasterize once into external memory. The RGB sliders also work without the
  // bitmap.
  void init_wheel() {
    static lv_image_dsc_t image{};
    constexpr int size = 2 * radius;
    auto *pixels = static_cast<uint16_t *>(
        heap_caps_malloc(size * size * 2, MALLOC_CAP_SPIRAM | MALLOC_CAP_8BIT));
    if (!pixels)
      return;
    for (int y = -radius; y < radius; y++)
      for (int x = -radius; x < radius; x++) {
        auto color = x * x + y * y > radius * radius ? lv_color_hex(0x0b1422)
                                                     : color_at(x, y);
        pixels[(y + radius) * size + x + radius] = lv_color_to_u16(color);
      }
    image.header.magic = LV_IMAGE_HEADER_MAGIC;
    image.header.cf = LV_COLOR_FORMAT_RGB565;
    image.header.w = image.header.h = size;
    image.header.stride = size * 2;
    image.data_size = size * size * 2;
    image.data = reinterpret_cast<uint8_t *>(pixels);
    wheel = box(root, 60, 94, size, size);
    lv_obj_set_style_bg_image_src(wheel, &image, 0);
    lv_obj_set_press_lock(wheel, true);
    lv_obj_set_clickable(wheel, true);
    cursor = box(root, 0, 0, 34, 34);
    lv_obj_set_clickable(cursor, false);
    lv_obj_set_style_radius(cursor, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_border_width(cursor, 5, 0);
    lv_obj_set_style_border_color(cursor, lv_color_hex(0xffffff), 0);
    for (auto code : {LV_EVENT_PRESSED, LV_EVENT_PRESSING, LV_EVENT_RELEASED})
      lv_obj_add_event_cb(
          wheel,
          [](lv_event_t *event) {
            auto &self =
                *static_cast<LightView *>(lv_event_get_user_data(event));
            if (lv_event_get_code(event) == LV_EVENT_RELEASED) {
              if (self.dragging)
                self.commit(0);
              self.dragging = false;
              return;
            }
            lv_area_t bounds;
            lv_obj_get_coords(self.wheel, &bounds);
            lv_point_t p;
            lv_indev_get_point(lv_event_get_indev(event), &p);
            int x = p.x - bounds.x1 - radius, y = p.y - bounds.y1 - radius;
            if (!self.dragging && x * x + y * y > radius * radius)
              return;
            self.dragging = true;
            auto color = color_at(x, y);
            self.set_rgb(color.red, color.green, color.blue);
            self.paint_values();
          },
          code, this);
  }
  void commit(int i) {
    if (detail < 0 || !items[detail].is("light."))
      return;
    edited = millis();
    if (i == 4)
      command(detail, "brightness", std::to_string(value(sliders[i])));
    else if (i == 3)
      command(detail, "color_temp_kelvin", std::to_string(value(sliders[i])));
    else
      command(detail, "rgb_color",
              "[" + std::to_string(value(sliders[0])) + "," +
                  std::to_string(value(sliders[1])) + "," +
                  std::to_string(value(sliders[2])) + "]");
    paint_values();
  }
  void init(lv_obj_t *parent, lv_obj_t *bar);
  void open(lv_obj_t *parent, lv_obj_t *bar, Item &item);
  void paint(bool error);
  void paint_values();
};
inline LightView light_view;
inline void LightView::init(lv_obj_t *parent, lv_obj_t *bar) {
  const int width = minimal_demo() ? 856 : 1024;
  root = box(parent, 0, 0, width, 456);
  back.init(root, 20, 12, 65, 58);
  back.set("<", [](int) { choose(-1); }, 0, 0x254362);
  sample = box(root, 98, 22, 38, 38);
  lv_obj_set_style_radius(sample, LV_RADIUS_CIRCLE, 0);
  title.init(root, 146, 12, 322, 58);
  power.init(root, width - 120, 13);
  for (int i = 0; i < 3; i++)
    modes[i].init(root, 477 + i * 132, 12, 125, 58);
  white = box(root, 98, 157, 200, 200);
  lv_obj_set_style_radius(white, LV_RADIUS_CIRCLE, 0);
  for (int i = 0; i < 8; i++) {
    presets[i].init(root, 22 + 45 * i, 393, 37, 37);
    lv_obj_set_style_radius(presets[i].box, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_outline_color(presets[i].box, lv_color_hex(0xffffff), 0);
    lv_obj_set_style_outline_pad(presets[i].box, 2, 0);
    lv_obj_set_ext_click_area(presets[i].box, 3);
  }
  tracks = box(root, 396, 87, width - 418, 350, 0x17273c);
  for (int i = 0; i < 3; i++)
    whites[i].init(root, minimal_demo() ? 402 + i * 144 : 421 + i * 188, 233,
                   minimal_demo() ? 140 : 178, 65);
  effect.init(root, minimal_demo() ? 412 : 425, 159, minimal_demo() ? 400 : 545,
              80);
  const int colors[] = {0xff4959, 0x24e28a, 0x528bff, 0xafd6ff, 0xffe6c6};
  const int ys[] = {134, 216, 298, 165, 386};
  for (int i = 0; i < 5; i++) {
    int y = ys[i];
    labels[i].init(root, 399, y - 30, 111, 60);
    values[i].init(root, minimal_demo() ? 724 : 883, y - 30,
                   minimal_demo() ? 110 : 118, 60);
    if (i == 4)
      lv_obj_set_parent(bar, root);
    auto *s = sliders[i] = i == 4 ? bar : lv_slider_create(root);
    lv_obj_set_pos(s, minimal_demo() ? 524 : 537, y - 17);
    lv_obj_set_size(s, minimal_demo() ? 187 : 326, 34);
    lv_slider_set_range(s, i == 4 ? 1 : 0, 255);
    lv_obj_set_ext_click_area(s, 14);
    lv_obj_set_style_bg_opa(s, LV_OPA_COVER, LV_PART_MAIN);
    lv_obj_set_style_bg_color(s, lv_color_hex(i == 3 ? 0xff9c54 : 0x27374c),
                              LV_PART_MAIN);
    lv_obj_set_style_bg_grad_color(s, lv_color_hex(colors[i]), LV_PART_MAIN);
    lv_obj_set_style_bg_grad_dir(s, LV_GRAD_DIR_HOR, LV_PART_MAIN);
    lv_obj_set_style_bg_opa(s, LV_OPA_TRANSP, LV_PART_INDICATOR);
    lv_obj_set_style_bg_color(s, lv_color_hex(0xffffff), LV_PART_KNOB);
    lv_obj_set_style_pad_all(s, 5, LV_PART_KNOB);
    lv_obj_set_style_radius(s, LV_RADIUS_CIRCLE, LV_PART_KNOB);
    lv_obj_set_style_radius(s, LV_RADIUS_CIRCLE, LV_PART_MAIN);
    lv_obj_add_event_cb(
        s, [](lv_event_t *) { light_view.paint_values(); },
        LV_EVENT_VALUE_CHANGED, nullptr);
    lv_obj_add_event_cb(
        s,
        [](lv_event_t *e) {
          for (int k = 0; k < 5; k++)
            if (lv_event_get_target(e) == light_view.sliders[k])
              light_view.commit(k);
        },
        LV_EVENT_RELEASED, nullptr);
  }
}
inline void LightView::open(lv_obj_t *parent, lv_obj_t *bar, Item &item) {
  if (!root)
    init(parent, bar);
  if (!wheel && (item.mask & 4))
    init_wheel();
  show(root, true);
  // Una luminaria regulable sin color solo necesita un deslizador.
  if (minimal_demo()) {
    bool compact = item.mask == 1;
    lv_obj_set_width(root, compact ? 478 : 856);
    lv_obj_set_x(power.button, compact ? 358 : 736);
    lv_obj_set_pos(white, compact ? 139 : 98, compact ? 98 : 157);
    show(tracks, !compact);
    lv_obj_set_pos(labels[4].box, compact ? 12 : 399, 356);
    lv_obj_set_pos(values[4].box, compact ? 356 : 724, 356);
    lv_obj_set_x(sliders[4], compact ? 128 : 524);
    lv_obj_set_width(sliders[4], compact ? 214 : 187);
  }
  edited = 0;
  dragging = false;
  mode = (item.mask & 4) ? 0 : (item.mask & 2) ? 1 : (item.mask & 8) ? 2 : 3;
  lv_slider_set_range(sliders[3], item.low, item.high);
  set_rgb(255, 145, 54);
  put(sliders[3], std::clamp(3200, item.low, item.high));
  put(sliders[4], 204);
}
inline void LightView::paint_values() {
  int r = value(sliders[0]), g = value(sliders[1]), b = value(sliders[2]);
  lv_color_t color = lv_color_make(r, g, b);
  if (mode == 0 && cursor) {
    auto hsv = lv_color_to_hsv(color);
    float rad = hsv.h * 0.017453293f;
    int distance = hsv.s * radius / 100;
    lv_obj_set_pos(cursor, 181 + int(distance * sinf(rad)),
                   215 - int(distance * cosf(rad)));
    lv_obj_set_style_bg_color(cursor, color, 0);
    for (int i = 0; i < 8; ++i)
      lv_obj_set_style_outline_width(
          presets[i].box, palette[i] == ((r << 16) | (g << 8) | b) ? 2 : 0, 0);
  } else if (mode != 0) {
    float fraction =
        float(value(sliders[3]) - lv_slider_get_min_value(sliders[3])) /
        std::max(1, int(lv_slider_get_max_value(sliders[3]) -
                        lv_slider_get_min_value(sliders[3])));
    float warm = std::max(0.f, 1 - 2 * fraction),
          cool = std::max(0.f, 2 * fraction - 1);
    color = lv_color_make(255 - 80 * cool, 255 - 99 * warm - 41 * cool,
                          255 - 171 * warm);
  }
  lv_obj_set_style_bg_color(white, color, 0);
  lv_obj_set_style_bg_color(sample, color, 0);
  lv_obj_set_style_bg_grad_color(sliders[4], color, 0);
  for (int i = 0; i < 5; i++) {
    if (lv_obj_is_hidden(sliders[i]))
      continue;
    int v = value(sliders[i]);
    string text = i == 4 ? std::to_string((v * 100 + 127) / 255) + " %"
                         : std::to_string(v) + (i == 3 ? " K" : "");
    values[i].set(text, nullptr, 0, 0x17273c);
  }
}
inline void LightView::paint(bool error) {
  auto &item = items[detail];
  bool ready = connected && item.ready();
  bool on = item.values[0] == "on";
  title.set(!ready  ? "No disponible"
            : error ? "Error de HA"
                    : item.name,
            nullptr, 0, 0x0b1422);
  power.set(ready, on, [](int) { command(detail, "toggle"); });
  const char *names[] = {"Color", "Blancos", "Efectos"};
  const int bits[] = {4, 2, 8};
  int tabs = !!(item.mask & 4) + !!(item.mask & 2) + !!(item.mask & 8);
  int x = (minimal_demo() ? 724 : 888) - 132 * tabs;
  if (minimal_demo()) {
    int width = (tabs > 1 ? x : (item.mask == 1 ? 358 : 724)) - 152;
    lv_obj_set_width(title.box, width);
    lv_obj_set_width(title.text, width - 10);
  }
  for (int i = 0; i < 3; i++) {
    bool visible = ready && tabs > 1 && (item.mask & bits[i]);
    if (visible) {
      lv_obj_set_x(modes[i].box, x);
      x += 132;
    }
    modes[i].set(
        visible ? names[i] : "", [](int n) { light_view.mode = n; }, i,
        mode == i ? 0x34516e : 0x192a40);
  }
  bool color = ready && mode == 0;
  if (wheel) {
    show(wheel, color);
    show(cursor, color);
  }
  show(white, ready && (!color || !wheel));
  show(sample, ready);
  lv_obj_set_style_bg_opa(sample, on ? std::max(38, value(sliders[4])) : 15, 0);
  for (int i = 0; i < 8; i++)
    presets[i].set(
        color ? " " : "",
        [](int n) {
          int rgb = LightView::palette[n];
          light_view.set_rgb(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
          light_view.commit(0);
        },
        i, palette[i]);
  const char *white_names[] = {"Cálido", "Neutro", "Frío"};
  for (int i = 0; i < 3; i++)
    whites[i].set(
        ready && mode == 1 ? white_names[i] : "",
        [](int n) {
          if (detail < 0)
            return;
          auto &d = items[detail];
          LightView::put(light_view.sliders[3],
                         d.low + (d.high - d.low) * n / 2);
          light_view.commit(3);
        },
        i, 0x254362);
  effect.set(ready && mode == 2 && !item.effects.empty()
                 ? "Efecto: " + item.values[4] + "   >"
                 : "",
             [](int) {
               if (detail < 0)
                 return;
               auto &d = items[detail];
               auto it =
                   std::find(d.effects.begin(), d.effects.end(), d.values[4]);
               if (it == d.effects.end() || ++it == d.effects.end())
                 it = d.effects.begin();
               if (it != d.effects.end())
                 command(detail, "effect", *it);
             });
  const char *keys[] = {"Rojo", "Verde", "Azul", "Blanco", "Brillo"};
  bool moving = dragging;
  for (int i = 0; i < 5; i++) {
    bool visible = ready && (i == 4   ? bool(item.mask & 1)
                             : i == 3 ? mode == 1
                                      : mode == 0);
    labels[i].set(visible ? keys[i] : "", nullptr, 0, 0x17273c);
    show(sliders[i], visible);
    show(values[i].box, visible);
    moving |= lv_slider_is_dragged(sliders[i]);
  }
  if (!moving && (!edited || millis() - edited > 1200)) {
    int r, g, b;
    auto &s = item.values[3];
    if (!s.empty() && sscanf(s.c_str() + 1, "%d, %d, %d", &r, &g, &b) == 3)
      set_rgb(r, g, b);
    int level = atoi(item.values[1].c_str()), k = atoi(item.values[2].c_str());
    if (level > 0)
      put(sliders[4], level);
    if (k > 0)
      put(sliders[3], k);
  }
  paint_values();
}
} // namespace hp
