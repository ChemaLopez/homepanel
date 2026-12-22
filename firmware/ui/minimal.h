#pragma once
#include "card_detail.h"
#include "climate_detail.h"
#include "light_detail.h"
#include "panel_base.h"
#include "studio.h"

namespace hp {
struct CardTile {
  Tile face;
  lv_obj_t *value, *status, *icon, *art;
  PowerSwitch power;
  TravelButtons buttons;
  void init(lv_obj_t *parent) {
    face.init(parent, 0, 0, 504, 180);
    lv_obj_set_style_radius(face.box, 20, 0);
    lv_obj_set_style_max_height(face.text, 34, 0);
    lv_obj_set_style_text_align(face.text, LV_TEXT_ALIGN_LEFT, 0);
    icon = lv_label_create(face.box);
    lv_obj_set_style_text_font(icon, ::hp_value->get_lv_font(), 0);
    art = lv_obj_create(face.box);
    lv_obj_remove_style_all(art);
    lv_obj_set_clickable(art, false);
    lv_obj_set_scrollable(art, false);
    value = lv_label_create(face.box);
    status = lv_label_create(face.box);
    for (auto *label : {value, status})
      lv_label_set_long_mode(label, LV_LABEL_LONG_DOT);
    lv_obj_set_style_max_height(status, 34, 0);
    power.init(face.box, 0, 0);
    buttons.init(face.box, 20, 0, 468);
  }
  void paint(int index, int slot, bool favorite) {
    if (index < 0) {
      show(face.box, false);
      return;
    }
    const auto &c = cards[index];
    auto s = room_styles[index];
    if (favorite) {
      s.x = 4 + 512 * (slot % 2);
      s.y = 84 + 188 * (slot / 2);
      s.width = 504;
      s.height = 180;
    }
    const int target = c.quick;
    auto *d = target >= 0 ? &items[target] : nullptr;
    bool toggle = d && power_available(*d);
    bool travel = d && connected && d->ready() &&
                  (d->is("cover.") || d->is("valve.")) && (d->mask & 11);
    int middle = s.height / 2;
    int offset = travel ? middle - 30 : middle;
    lv_obj_set_pos(face.box, s.x, s.y);
    lv_obj_set_size(face.box, s.width, s.height);
    face.set(c.name, [](int n) { open_card(n); }, index, s.background);
    int right = s.illustrated ? 184 : toggle ? 144 : 32;
    int left = s.illustrated ? 28 : 72;
    lv_obj_set_width(face.text, s.width - left - right);
    lv_obj_set_style_text_color(face.text, lv_color_hex(s.ink), 0);
    lv_obj_align(face.text, LV_ALIGN_TOP_LEFT, left, offset - 53);
    show(art, s.picture != nullptr);
    show(icon, !s.picture);
    if (s.picture) {
      auto *image = s.picture();
      lv_obj_set_size(art, image->header.w, image->header.h);
      lv_obj_set_style_bg_image_src(art, image, 0);
      lv_obj_set_pos(art, s.illustrated ? s.width - 166 : 22,
                     s.illustrated ? middle - 72 : offset - 56);
    } else {
      lv_obj_set_pos(icon, 22, offset - 56);
      lv_obj_set_style_text_color(icon, lv_color_hex(s.accent), 0);
      if (strcmp(lv_label_get_text(icon), c.icon))
        lv_label_set_text(icon, c.icon);
    }
    auto text = c.summary();
    if (d && connected && d->ready() && d->is("cover.") &&
        !d->values[1].empty() &&
        d->values[1].find_first_not_of("0123456789") == string::npos)
      text = d->values[1] + " %";
    bool big = !travel && !text.empty() &&
               text.find_first_not_of("0123456789.,- °CF%") == string::npos;
    lv_obj_set_width(value, s.width - right - 28);
    lv_obj_set_style_text_font(
        value, big ? ::hp_digits->get_lv_font() : ::hp_value->get_lv_font(), 0);
    lv_obj_set_style_max_height(value, big ? 68 : 42, 0);
    lv_obj_set_style_text_color(value, lv_color_hex(s.accent), 0);
    lv_obj_set_pos(value, 28, offset - (big ? 12 : 6));
    if (text != lv_label_get_text(value))
      lv_label_set_text(value, text.c_str());
    show(status, !travel && s.height > 200);
    lv_obj_set_width(status, s.width - right - 28);
    lv_obj_set_pos(status, 28, s.height - 60);
    lv_obj_set_style_text_color(status, lv_color_hex(s.ink), 0);
    string caption = c.kind;
    if (d && d->is("climate.") && connected && d->ready() &&
        d->status() != text)
      caption = d->status();
    caption += "   ·   Detalle >";
    if (caption != lv_label_get_text(status))
      lv_label_set_text(status, caption.c_str());
    lv_obj_set_pos(power.button, s.width - (s.illustrated ? 144 : 124),
                   s.illustrated ? s.height - 78 : middle - 28);
    power.set(toggle, toggle && d->values[0] == "on", power_action, target);
    for (auto &button : buttons.buttons)
      lv_obj_set_y(button.box, s.height - 62);
    buttons.paint(target);
  }
};

struct Grid {
  CardTile tiles[4];
  Tile tabs[6], message;
  void init(lv_obj_t *root) {
    for (auto &tile : tiles)
      tile.init(root);
    for (auto &tab : tabs)
      tab.init(root, 0, 4, 248, 72);
    message.init(root, 4, 84, 1016, 368);
  }
  static void select(int n) {
    room = n;
    page[1] = 0;
    open_rooms();
  }
  void paint(int tab, bool error) {
    const int total = areas.size(), start = tab ? room / 4 * 4 : 0;
    int count = 0;
    for (const auto &c : cards)
      if (tab ? c.area == room : c.favorite)
        ++count;
    int pages = std::max(1, (count + 3) / 4);
    page[tab] = std::clamp(page[tab], 0, pages - 1);
    int visible = std::min(4, total - start);
    int slots = visible + (total > 4) + (pages > 1);
    int used = 0;
    auto add = [&](const string &name, void (*action)(int), int arg,
                   bool active = false) {
      auto &b = tabs[used];
      int x = 1024 * used / slots;
      int width = 1024 * (used + 1) / slots - x - 8;
      lv_obj_set_x(b.box, x + 4);
      lv_obj_set_width(b.box, width);
      lv_obj_set_width(b.text, width - 16);
      lv_obj_set_style_text_color(
          b.text, lv_color_hex(active ? 0x102B33 : 0xF1F6FF), 0);
      b.set(name, action, arg, active ? 0xB5EFE3 : 0x20334A);
      ++used;
    };
    for (int i = start; i < start + visible; i++)
      add(areas[i], select, i, tab && i == room);
    if (total > 4)
      add("Más >", select, (start + 4 >= total) ? 0 : start + 4);
    if (pages > 1)
      add(
          std::to_string(page[tab] + 1) + " / " + std::to_string(pages) + " >",
          [](int arg) {
            int t = arg % 2;
            page[t] = (page[t] + 1) % (arg / 2);
          },
          2 * pages + tab);
    for (; used < 6; ++used)
      tabs[used].set("");
    int slot = 0, skip = page[tab] * 4;
    for (int i = 0; i < int(cards.size()) && slot < 4; i++) {
      const auto &c = cards[i];
      if (!(tab ? c.area == room : c.favorite) || skip-- > 0)
        continue;
      tiles[slot].paint(i, slot, !tab);
      ++slot;
    }
    for (; slot < 4; ++slot)
      tiles[slot].paint(-1, slot, false);
    message.set(error   ? "Error de Home Assistant"
                : count ? ""
                : tab   ? "Sin dispositivos"
                        : "Sin favoritos");
  }
};

// La capa intercepta los toques exteriores durante la entrada. Solo se
// desplaza el contenedor del detalle, sin copiar el framebuffer.
struct Drawer {
  lv_obj_t *shade = nullptr, *sheet = nullptr;
  int width = 0;
  static void slide(void *obj, int32_t x) {
    lv_obj_set_x(static_cast<lv_obj_t *>(obj), x);
  }
  void hide() {
    if (!width)
      return;
    lv_anim_delete(sheet, slide);
    show(shade, false);
    width = 0;
  }
  void open(lv_obj_t *parent, int w) {
    if (!shade) {
      shade = box(parent, 0, 0, 1024, 456, 0x000000);
      lv_obj_set_style_bg_opa(shade, LV_OPA_50, 0);
      lv_obj_set_clickable(shade, true);
      lv_obj_add_event_cb(
          shade, [](lv_event_t *) { close_card(); }, LV_EVENT_CLICKED, nullptr);
      sheet = box(shade, 0, 0, w, 456);
      lv_obj_set_clickable(sheet, true);
    }
    if (lv_obj_get_parent(shade) != parent)
      lv_obj_set_parent(shade, parent);
    if (width == w)
      return;
    lv_obj_move_foreground(shade);
    show(shade, true);
    lv_obj_set_width(sheet, w);
    lv_anim_delete(sheet, slide);
    if (!width) {
      lv_anim_t a;
      lv_anim_init(&a);
      lv_anim_set_var(&a, sheet);
      lv_anim_set_exec_cb(&a, slide);
      lv_anim_set_values(&a, 1024, 1024 - w);
      lv_anim_set_duration(&a, drawer_duration);
      lv_anim_set_path_cb(&a, lv_anim_path_ease_out);
      lv_anim_start(&a);
    } else
      lv_obj_set_x(sheet, 1024 - w);
    width = w;
  }
};

inline void render(lv_obj_t *home, lv_obj_t *rooms, lv_obj_t *bar, int tab,
                   bool online, float pending) {
  static Grid grid;
  static Drawer drawer;
  static lv_obj_t *root = nullptr;
  static int current = -1, last_tab = -1, last_pending = -1;
  static bool last_error = false;
  auto *parent = tab ? rooms : home;
  if (!root) {
    root = box(parent, 0, 0, 1024, 456);
    grid.init(root);
  }
  int count = std::isfinite(pending) ? int(pending) : -1;
  bool error = error_until && int32_t(error_until - millis()) > 0;
  if (last_tab != tab || online != connected || error != last_error ||
      count != last_pending)
    dirty = true;
  connected = online;
  if (tab != last_tab) {
    close_card();
    if (tab <= 1)
      lv_obj_set_parent(root, parent);
    last_tab = tab;
  }
  last_error = error;
  last_pending = count;
  if (active_card < 0)
    drawer.hide();
  if (tab > 1) {
    current = -1;
    return;
  }
  if (!dirty && detail < 0)
    return;
  if (dirty) {
    bool studio = !tab && home_page >= 0;
    show(root, !studio);
    if (studio)
      paint_studio(home, pending);
    else
      grid.paint(tab, error);
    dirty = false;
  }
  if (active_card < 0) {
    current = -1;
    return;
  }
  bool overview = detail < 0;
  bool climate = !overview && items[detail].climate >= 0;
  bool compact = overview ? cards[active_card].row_count() == 0
                          : !climate && items[detail].mask == 1;
  drawer.open(parent, compact ? 478 : 856);
  if (overview && !card_view.root)
    card_view.init(drawer.sheet);
  if (card_view.root)
    show(card_view.root, overview);
  if (climate_view.root)
    show(climate_view.root, climate);
  if (light_view.root)
    show(light_view.root, !overview && !climate);
  if (current != detail) {
    current = detail;
    if (climate)
      climate_view.open(drawer.sheet, items[detail]);
    else if (!overview)
      light_view.open(drawer.sheet, bar, items[detail]);
  }
  if (overview)
    card_view.paint(error);
  else if (climate)
    climate_view.paint(error);
  else
    light_view.paint(error);
}
} // namespace hp
