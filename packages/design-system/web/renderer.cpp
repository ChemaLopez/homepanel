#include "lvgl.h"
#include <cmath>
#include <deque>
#include <emscripten/bind.h>

using namespace emscripten;
using std::string;
using Picture = lv_image_dsc_t *(*)();
static uint32_t millis() { return lv_tick_get(); }

struct Image {
  lv_image_dsc_t image{};
  Image(int w, int h, const uint8_t *data) {
    image.header.magic = LV_IMAGE_HEADER_MAGIC;
    image.header.cf = LV_COLOR_FORMAT_ARGB8888;
    image.header.w = w;
    image.header.h = h;
    image.header.stride = w * 4;
    image.data_size = w * h * 4;
    image.data = data;
  }
  lv_image_dsc_t *get_lv_image_dsc() { return &image; }
};
struct Font {
  lv_font_fmt_txt_cmap_t map{};
  lv_font_fmt_txt_dsc_t desc{};
  lv_font_t font{};
  Font(const uint16_t *codes, uint16_t count, const uint8_t *data,
       const lv_font_fmt_txt_glyph_dsc_t *glyphs, int height, int baseline) {
    map.range_length = 65535;
    map.glyph_id_start = 1;
    map.unicode_list = codes;
    map.list_length = count;
    map.type = LV_FONT_FMT_TXT_CMAP_SPARSE_TINY;
    desc.glyph_bitmap = data;
    desc.glyph_dsc = glyphs;
    desc.cmaps = &map;
    desc.cmap_num = 1;
    desc.bpp = 4;
    font.dsc = &desc;
    font.line_height = height;
    font.base_line = baseline;
    font.get_glyph_dsc = lv_font_get_glyph_dsc_fmt_txt;
    font.get_glyph_bitmap = lv_font_get_bitmap_fmt_txt;
  }
  lv_font_t *get_lv_font() { return &font; }
};
#include "assets.h"
#include "minimal.h"

// Se conserva la vida de las cadenas igual que en los literales del firmware.
static std::deque<string> labels;
struct Row {
  val fields;
  int i(int n) { return fields[n].as<int>(); }
  double number(int n) { return fields[n].as<double>(); }
  bool b(int n) { return fields[n].as<bool>(); }
  string text(int n) { return fields[n].as<string>(); }
  const char *label(int n) {
    if (fields[n].isNull())
      return nullptr;
    labels.push_back(text(n));
    return labels.back().c_str();
  }
  Picture art(int n) {
    return fields[n].isNull() ? nullptr
                              : picture(fields[n]["image"].as<string>());
  }
  std::vector<string> list(int n) { return vecFromJSArray<string>(fields[n]); }
  hp::Face face() {
    if (!fields["length"].as<int>())
      return {};
    return {i(0), i(1), i(2), i(3), i(4), i(5), b(6), i(7), i(8), art(9)};
  }
  void append(string table) {
    if (table == "tracks")
      hp::tracks.push_back({i(0), i(1), i(2)});
    else if (table == "areas")
      hp::areas.push_back(text(0));
    else if (table == "items")
      hp::items.push_back({text(0), text(1), text(2), text(3), i(4), i(5), i(6),
                           list(7), b(8), number(9), i(10), text(11)});
    else if (table == "add_climate")
      hp::add_climate({number(0), number(1), number(2), list(3), list(4)});
    else if (table == "room_styles")
      hp::room_styles.push_back({i(0), i(1), i(2), i(3), i(4), i(5), i(6), b(7),
                                 art(8), i(9), i(10), art(11)});
    else if (table == "cards") {
      hp::Card card{i(0), b(1), label(2), label(3), label(4), b(5),
                    i(6), i(7), i(8),     {},       label(10)};
      for (auto value : vecFromJSArray<val>(fields[9])) {
        Row r{value};
        card.readings.push_back({r.i(0), r.i(1), r.label(2), r.i(3), r.i(4)});
      }
      hp::cards.push_back(card);
    } else {
      auto &target =
          table == "components" ? hp::components : hp::ambient_panels;
      target.push_back({i(0), i(1), i(2), i(3), i(4), label(5), i(6), i(7),
                        i(8), i(9), i(10), i(11), b(12), b(13), b(14), i(15),
                        i(16), Row{fields[17]}.face()});
    }
  }
};

// Las acciones de LVGL solo alteran la copia de las lecturas en memoria.
static void simulate(string key, string id, string value) {
  for (auto &item : hp::items) {
    if (item.entity != id)
      continue;
    auto &v = item.values;
    if (item.is("vacuum.")) {
      if (key == "set_fan_speed")
        v[1] = value;
      else
        v[0] = key == "start"   ? "cleaning"
               : key == "pause" ? "paused"
               : key == "stop"  ? "idle"
                                : "returning";
    } else if (key == "toggle")
      v[0] = v[0] == "on" ? "off" : "on";
    else if (key == "turn_on")
      v[0] = "on";
    else if (key == "turn_off")
      v[0] = "off";
    else if (key == "hvac_mode") {
      v[0] = value;
      v[4] = "";
    } else if (key == "temperature")
      v[1] = value;
    else if (key == "fan_mode")
      v[3] = value;
    else if (item.is("light.") || item.is("fan.")) {
      int slot = key == "brightness" || key == "set_percentage"     ? 1
                 : key == "color_temp_kelvin" || key == "oscillate" ? 2
                 : key == "rgb_color" || key == "set_direction"     ? 3
                                                                    : 4;
      v[slot] = value;
      v[0] = key == "set_percentage" && value == "0" ? "off" : "on";
    } else if (key.rfind("stop_", 0) != 0) {
      bool tilt = key.find("tilt") != string::npos;
      string pos = key.rfind("set_", 0) == 0    ? value
                   : key.rfind("open_", 0) == 0 ? "100"
                                                : "0";
      v[tilt ? 2 : 1] = pos;
      if (!tilt)
        v[0] = pos == "0" ? "closed" : "open";
    }
    hp::dirty = true;
  }
}

static lv_obj_t *home, *rooms, *bar;
static lv_indev_t *touch;
static lv_point_t point{};
static bool down, changed;
static int tab;
static uint32_t pixels[1024 * 456];
static void init(val records, int page) {
  lv_init();
  auto *display = lv_display_create(1024, 456);
  lv_display_set_color_format(display, LV_COLOR_FORMAT_RGB565);
  static uint16_t buffer[1024 * 32];
  lv_display_set_buffers(display, buffer, nullptr, sizeof(buffer),
                         LV_DISPLAY_RENDER_MODE_PARTIAL);
  lv_display_set_flush_cb(
      display, [](lv_display_t *d, const lv_area_t *area, uint8_t *bytes) {
        auto src = reinterpret_cast<uint16_t *>(bytes);
        for (int y = area->y1; y <= area->y2; y++)
          for (int x = area->x1; x <= area->x2; x++) {
            auto c = *src++;
            pixels[y * 1024 + x] = 0xff000000 | ((c & 31) * 255 / 31 << 16) |
                                   (((c >> 5) & 63) * 255 / 63 << 8) |
                                   ((c >> 11) * 255 / 31);
          }
        changed = true;
        lv_display_flush_ready(d);
      });
  auto *screen = lv_screen_active();
  lv_obj_set_style_text_font(screen, body_font->get_lv_font(), 0);
  lv_obj_set_style_text_color(screen, lv_color_hex(0xf1f6ff), 0);
  home = hp::box(screen, 0, 0, 1024, 456);
  rooms = hp::box(screen, 0, 0, 1024, 456);
  for (auto *root : {home, rooms})
    lv_obj_set_style_radius(root, 0, 0);
  bar = lv_slider_create(rooms);
  hp::show(bar, false);
  touch = lv_indev_create();
  lv_indev_set_type(touch, LV_INDEV_TYPE_POINTER);
  lv_indev_set_read_cb(touch, [](lv_indev_t *, lv_indev_data_t *data) {
    data->point = point;
    data->state = down ? LV_INDEV_STATE_PRESSED : LV_INDEV_STATE_RELEASED;
  });
  hp::minimal_enabled = true;
  hp::home_page = hp::studio_page = page;
  hp::send = simulate;
  hp::open_rooms = []() { tab = 1; };
  hp::open_tasks_view = []() { tab = 2; };
  for (auto record : vecFromJSArray<val>(records))
    Row{record["fields"]}.append(record["table"].as<string>());
}
static void navigate(int next) {
  tab = next;
  hp::close_card();
  if (!tab)
    hp::go_home();
}
static void pointer(int x, int y, bool pressed) {
  point = {x, y};
  down = pressed;
  lv_indev_read(touch);
}
static void update(int item, int slot, string value) {
  hp::items.at(item).values.at(slot) = value;
  hp::dirty = true;
}
static int frame(int delta, bool online, int pending, string clock,
                 int detail) {
  lv_tick_inc(delta);
  lv_timer_handler();
  if (hp::studio_clock != clock) {
    hp::studio_clock = clock;
    hp::dirty = true;
  }
  hp::show(home, !tab);
  hp::show(rooms, tab == 1);
  auto paint = [&]() { hp::render(home, rooms, bar, tab, online, pending); };
  paint();
  if (detail >= 0 && detail < int(hp::components.size())) {
    hp::activate_component(detail);
    paint();
  }
  lv_refr_now(nullptr);
  return tab;
}
static val bitmap() {
  if (!changed)
    return val::null();
  changed = false;
  return val(
      typed_memory_view(sizeof(pixels), reinterpret_cast<uint8_t *>(pixels)));
}
EMSCRIPTEN_BINDINGS(panel) {
  function("init", &init);
  function("navigate", &navigate);
  function("page", +[]() { return tab ? hp::page[1] : hp::studio_page; });
  function(
      "selectPage", +[](int n) {
        hp::studio_page = n;
        hp::dirty = true;
      });
  function("status", +[](int i) { return hp::items.at(i).status(); });
  function(
      "value",
      +[](int i, int slot) { return hp::items.at(i).values.at(slot); });
  function("pointer", &pointer);
  function(
      "cancelPointer", +[]() {
        down = false;
        lv_indev_reset(touch, nullptr);
        hp::pager.reset();
      });
  function("update", &update);
  function("frame", &frame);
  function("bitmap", &bitmap);
  function("detailOpen", +[]() { return hp::active_card >= 0; });
  function("close", &hp::close_card);
}
