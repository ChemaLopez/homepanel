#pragma once
#include "card_detail.h"
#include "climate_detail.h"
#include "light_detail.h"
#include "panel_base.h"
#include "editable_pages.h"

namespace hp {
struct CardTile {
  Tile face;
  lv_obj_t *value, *status, *icon;
  PowerSwitch power;
  TravelButtons buttons;
  void init(lv_obj_t *parent, int x, int y, int width, int height) {
    face.init(parent, x, y, width, height);
    lv_obj_set_style_max_height(face.text, 34, 0);
    lv_obj_set_width(face.text, width - 58);
    lv_obj_align(face.text, LV_ALIGN_TOP_MID, 12, 9);
    icon = lv_label_create(face.box);
    lv_obj_set_style_text_font(icon, ::hp_value->get_lv_font(), 0);
    lv_obj_set_style_text_color(icon, lv_color_hex(0x61E5CB), 0);
    lv_obj_align(icon, LV_ALIGN_TOP_LEFT, 11, 4);
    value = lv_label_create(face.box);
    lv_obj_set_style_text_font(value, ::hp_value->get_lv_font(), 0);
    lv_obj_set_style_text_color(value, lv_color_hex(0x61E5CB), 0);
    lv_obj_set_style_max_height(value, 42, 0);
    lv_label_set_long_mode(value, LV_LABEL_LONG_DOT);
    lv_obj_set_style_text_align(value, LV_TEXT_ALIGN_CENTER, 0);
    status = lv_label_create(face.box);
    lv_obj_set_width(status, width - 12);
    lv_label_set_long_mode(status, LV_LABEL_LONG_DOT);
    lv_obj_set_style_max_height(status, 34, 0);
    lv_obj_set_style_text_align(status, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_align(status, LV_ALIGN_BOTTOM_MID, 0, -12);
    power.init(parent, x + width - 112, y + height / 2 - 28);
    buttons.init(parent, x + 9, y + height - 58, width - 12);
  }
  void paint(int index, const char *empty = "") {
    auto *c = index >= 0 ? &cards[index] : nullptr;
    int target = c ? c->quick : -1;
    auto *d = target >= 0 ? &items[target] : nullptr;
    bool toggle = d && power_available(*d);
    bool travel = d && connected && d->ready() &&
                  (d->is("cover.") || d->is("valve.")) && (d->mask & 11);
    face.set(
        c ? c->name : empty,
        [](int n) {
          if (n >= 0)
            open_card(n);
        },
        index);
    power.set(toggle, toggle && d->values[0] == "on", power_action, target);
    buttons.paint(target);
    show(icon, c != nullptr);
    if (c && strcmp(c->icon, lv_label_get_text(icon)) != 0)
      lv_label_set_text(icon, c->icon);
    if (!c) {
      show(value, false);
      show(status, false);
      return;
    }
    show(value, true);
    show(status, !travel);
    lv_obj_set_width(value, lv_obj_get_style_width(face.box, LV_PART_MAIN) -
                                (toggle ? 120 : 12));
    lv_obj_align(value, LV_ALIGN_CENTER, toggle ? -54 : 0, travel ? -10 : 0);
    auto text = c->summary();
    if (text != lv_label_get_text(value))
      lv_label_set_text(value, text.c_str());
    string caption = c->kind;
    if (d && d->is("climate.") && connected && d->ready() &&
        d->status() != text)
      caption = d->status();
    caption += "   ·   Detalle >";
    if (caption != lv_label_get_text(status))
      lv_label_set_text(status, caption.c_str());
  }
};
struct Grid {
  CardTile tiles[4];
  Tile sidebar[4], prev, next, title;

  void init(lv_obj_t *root) {
    for (int i = 0; i < 4; i++) {
      int x = 246 + 384 * (i % 2), y = 86 + 181 * (i / 2);
      tiles[i].init(root, x, y, 370, 164);

      sidebar[i].init(root, 12, 12 + i * 108, 218, 98);
    }
    prev.init(root, 246, 12, 70, 62);
    title.init(root, 324, 12, 596, 62);
    next.init(root, 928, 12, 72, 62);
  }
  void paint(int tab, float pending, bool error) {
    int count = 0;
    for (const auto &d : cards)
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
    for (int i = 0; i < int(cards.size()) && slot < 4; i++) {
      auto &d = cards[i];
      if (!(tab ? d.area == room : d.favorite) || skip-- > 0)
        continue;
      tiles[slot++].paint(i);
    }
    if (!count)
      tiles[slot++].paint(-1, tab ? "Sin dispositivos" : "Sin favoritos");
    for (; slot < 4; ++slot)
      tiles[slot].paint(-1);
  }
};

inline void render(lv_obj_t *home, lv_obj_t *rooms, lv_obj_t *bar, int tab,
                   bool online, float pending) {
  static Grid grid;
  static lv_obj_t *root = nullptr;
  static int current = -1, last_tab = -1;
  static bool last_error = false;
  static int last_pending = -1;
  if (!root) {
    root = box(home, 0, 0, 1024, 456);
    grid.init(root);
  }
  int count = std::isfinite(pending) ? int(pending) : -1;
  bool error = error_until && int32_t(error_until - millis()) > 0;
  if (last_tab != tab || online != connected || error != last_error ||
      count != last_pending)
    dirty = true;
  connected = online;
  if (tab != last_tab) {
    if (tab != 1)
      close_card();
    if (tab <= 1)
      lv_obj_set_parent(root, tab ? rooms : home);
    last_tab = tab;
  }
  last_error = error;
  last_pending = count;
  if (current != detail) {
    if (climate_view.root)
      show(climate_view.root, false);
    if (light_view.root)
      show(light_view.root, false);
    current = detail;
    if (detail >= 0) {
      auto &d = items[detail];
      if (d.climate >= 0)
        climate_view.open(rooms, d);
      else
        light_view.open(rooms, bar, d);
    }
    dirty = true;
  }
  if (tab > 1)
    return;
  if (detail < 0 && !dirty)
    return;
  dirty = false;
  if (!tab && home_page >= 0) {
    show(root, false);
    paint_editable_page(home, pending);
    return;
  }
  show(root, active_card < 0);
  bool overview = active_card >= 0 && detail < 0;
  if (overview && !card_view.root)
    card_view.init(rooms);
  if (card_view.root)
    show(card_view.root, overview);
  if (overview)
    card_view.paint(error);
  else if (detail < 0)
    grid.paint(tab, pending, error);
  else if (items[detail].climate >= 0)
    climate_view.paint(error);
  else
    light_view.paint(error);
}
} // namespace hp
