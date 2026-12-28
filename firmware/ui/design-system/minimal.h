#pragma once
#include "card_detail.h"
#include "climate_detail.h"
#include "light_detail.h"
#include "panel_base.h"
#include "editable_pages.h"
#include <esp_heap_caps.h>

namespace hp {
inline std::vector<Component> ambient_panels;

struct CardTile {
  Tile face;
  EditableTile sensors[2];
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
  }
  void paint(int index, int shift) {
    const int start = index < 0 ? -1 : room_styles[index].ambient_start;
#ifdef __EMSCRIPTEN__
    const auto opacity = react_rooms.count(index) ? LV_OPA_TRANSP : LV_OPA_COVER;
    lv_obj_set_style_opa(face.box, opacity, 0);
#endif
    if (start >= 0) {
      show(face.box, false);
      for (int i = 0; i < 2; ++i) {
        const auto &panel = ambient_panels[start + i];
        auto &tile = sensors[i];
        if (!tile.box)
          tile.init(lv_obj_get_parent(face.box), panel.x, panel.y, panel.width,
                    panel.height);
#ifdef __EMSCRIPTEN__
        lv_obj_set_style_opa(tile.box, opacity, 0);
#endif
        tile.paint(panel, start + i, Reading{panel.item, 0, nullptr}.value());
        lv_obj_set_x(tile.box, panel.x + shift);
      }
      return;
    }
    for (auto &tile : sensors)
      if (tile.box)
        show(tile.box, false);
    if (index < 0) {
      show(face.box, false);
      return;
    }
    const auto &c = cards[index];
    auto s = room_styles[index];
    const auto &layout = s.face;
    const bool generated = layout.right > 0;
    s.x += shift;
    const int target = c.quick;
    auto *d = target >= 0 ? &items[target] : nullptr;
    bool toggle =
        d && power_available(*d) && (c.simple_switch() || s.width >= 472);
    if (toggle && !power.button)
      power.init(face.box, 0, 0);
    bool travel = s.width >= 472 && s.height >= 180 && d && connected &&
                  d->ready() && (d->is("cover.") || d->is("valve.")) &&
                  (d->mask & 11);
    if (generated ? layout.compact : s.width < 472 || s.height < 180) {
      show(art, false);
      show(icon, false);
      show(status, false);
      if (power.button) {
        lv_obj_set_pos(power.button,
                       generated ? layout.power_x : s.width >= 220 ? s.width - 112 : (s.width - 100) / 2,
                       generated ? layout.power_y : (s.height - 56) / 2);
        power.set(toggle, toggle && d->values[0] == "on", power_action, target);
      }
      if (buttons.buttons[0].box)
        buttons.paint(-1);
      lv_obj_set_pos(face.box, s.x, s.y);
      lv_obj_set_size(face.box, s.width, s.height);
      face.set(c.name, [](int n) { open_card(n); }, index, s.background);
      lv_obj_set_clickable(face.box, c.has_detail());
      show(face.text, !toggle || s.width >= 220);
      show(value, !toggle);
      lv_obj_set_width(face.text, s.width - (toggle ? 128 : 20));
      lv_obj_set_style_text_color(face.text, lv_color_hex(s.ink), 0);
      lv_obj_align(face.text, LV_ALIGN_TOP_LEFT, generated ? layout.title_x : 10,
                   toggle ? (s.height - 32) / 2 : generated ? layout.title_y : 10);
      lv_obj_set_width(value, s.width - 20);
      lv_obj_set_style_text_font(value, ::body_font->get_lv_font(), 0);
      lv_obj_set_style_text_color(value, lv_color_hex(s.accent), 0);
      lv_obj_set_style_max_height(value, s.height - 50, 0);
      lv_obj_set_pos(value, generated ? layout.reading_x : 10,
                     generated ? layout.reading_y : 46);
      auto summary = c.summary();
      if (summary != lv_label_get_text(value))
        lv_label_set_text(value, summary.c_str());
      return;
    }
    show(face.text, true);
    show(value, true);
    int middle = s.height / 2;
    int offset = travel ? middle - 30 : middle;
    lv_obj_set_pos(face.box, s.x, s.y);
    lv_obj_set_size(face.box, s.width, s.height);
    face.set(c.name, [](int n) { open_card(n); }, index, s.background);
    lv_obj_set_clickable(face.box, c.has_detail());
    int right = toggle && !s.illustrated ? 144 : generated ? layout.right : s.illustrated ? 184 : 32;
    int left = generated ? layout.title_x : s.illustrated ? 28 : 72;
    lv_obj_set_width(face.text, s.width - left - right);
    lv_obj_set_style_text_color(face.text, lv_color_hex(s.ink), 0);
    lv_obj_align(face.text, LV_ALIGN_TOP_LEFT, left, generated ? layout.title_y : offset - 53);
    show(art, s.picture != nullptr);
    show(icon, !s.picture);
    if (s.picture) {
      auto *image = s.picture();
      lv_obj_set_size(art, image->header.w, image->header.h);
      lv_obj_set_style_bg_image_src(art, image, 0);
      lv_obj_set_pos(art, generated ? layout.icon_x : s.illustrated ? s.width - 166 : 22,
                     generated ? layout.icon_y : s.illustrated ? middle - 72 : offset - 56);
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
    lv_obj_set_pos(value, generated ? layout.reading_x : 28,
                   generated ? layout.reading_y - (big ? 6 : 0) : offset - (big ? 12 : 6));
    if (text != lv_label_get_text(value))
      lv_label_set_text(value, text.c_str());
    show(status, c.has_detail() && !travel && s.height > 200);
    lv_obj_set_width(status, s.width - right - 28);
    lv_obj_set_pos(status, generated ? layout.reading_x : 28, generated ? layout.status_y : s.height - 60);
    lv_obj_set_style_text_color(status, lv_color_hex(s.ink), 0);
    string caption = c.kind;
    if (d && d->is("climate.") && connected && d->ready() &&
        d->status() != text)
      caption = d->status();
    caption += "   ·   Detalle >";
    if (caption != lv_label_get_text(status))
      lv_label_set_text(status, caption.c_str());
    if (power.button) {
      lv_obj_set_pos(power.button, generated ? layout.power_x : s.width - (s.illustrated ? 144 : 124),
                     generated ? layout.power_y : s.illustrated ? s.height - 78 : middle - 28);
      power.set(toggle, toggle && d->values[0] == "on", power_action, target);
    }
    if (travel && !buttons.buttons[0].box)
      buttons.init(face.box, 20, 0, 468);
    if (!buttons.buttons[0].box)
      return;
    for (int i = 0; i < 3; i++) {
      auto &b = buttons.buttons[i];
      int step = (s.width - 36) / 3;
      lv_obj_set_pos(b.box, 20 + i * step, s.height - 62);
      lv_obj_set_width(b.box, step - 6);
      lv_obj_set_width(b.text, step - 16);
    }
    buttons.paint(target);
  }
};

struct Grid {
  Pool<CardTile> tiles;
  Pool<ApplianceTile> appliances;
  lv_obj_t *parent;
  Tile tabs[6], message;
  void init(lv_obj_t *root) {
    parent = root;
    pager.listen(root);
    for (auto &tab : tabs)
      tab.init(root, 0, 4, 248, 72);
    message.init(root, 4, 84, 1016, 368);
  }
  static void select(int n) {
    room = n;
    page[1] = 0;
    open_rooms();
  }
  void paint(bool error) {
    const int total = areas.size(), start = room / 4 * 4;
    int count = 0;
    for (const auto &c : cards)
      if (c.area == room)
        ++count;

    int visible = std::min(4, total - start);
    int slots = visible + (total > 4);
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
      add(areas[i], select, i, i == room);
    if (total > 4)
      add("Más >", select, (start + 4 >= total) ? 0 : start + 4);
    for (; used < 6; ++used)
      tabs[used].set("");

    for (int i = 0; i < int(cards.size()); ++i) {
      const auto &c = cards[i];
      const auto &s = room_styles[i];
      if (c.area != room || !pager.visible(s.page, s.x, s.width))
        continue;
      int shift = pager.shift(s.page);
      if (c.appliance()) {
        appliances.next().paint(parent, i, c.name, s.x + shift, s.y, s.width,
                                s.height);
      } else {
        auto &tile = tiles.next();
        if (!tile.face.box)
          tile.init(parent);
        tile.paint(i, shift);
      }
    }
    for (size_t i = tiles.used; i < tiles.slots.size(); ++i)
      tiles.slots[i].paint(-1, 0);
    tiles.finish();
    appliances.finish();
    message.set(error   ? "Error de Home Assistant"
                : count ? ""
                        : "Sin dispositivos");
  }
};

// Los toques se atienden en el siguiente ciclo corto. Sin cambios, se mantiene
// el refresco periódico del reloj y de los controles de detalle.
inline bool render_due() {
  static uint32_t previous = 0;
  const uint32_t now = millis();
  if (!pager.settling && !dirty && now - previous < 250)
    return false;
  previous = now;
  return true;
}

// Dibujar en franjas de 16 líneas en RAM interna evita competir con la
// lectura continua del LCD en PSRAM. Si falta margen para WiFi y la API,
// conservar el búfer que ESPHome ya preparó para la pantalla.
inline void prepare_draw_buffer() {
  constexpr auto caps = MALLOC_CAP_INTERNAL | MALLOC_CAP_8BIT;
  constexpr size_t bytes = 1024 * 16 * sizeof(uint16_t);
  if (heap_caps_get_free_size(caps) < bytes + 96 * 1024)
    return;
  auto *buffer = heap_caps_aligned_alloc(LV_DRAW_BUF_ALIGN, bytes, caps);
  if (buffer)
    lv_display_set_buffers(lv_display_get_default(), buffer, nullptr, bytes,
                           LV_DISPLAY_RENDER_MODE_PARTIAL);
}

// La capa exterior solo recoge toques. Mostrarla u ocultarla como un fondo
// semitransparente obligaría a repintar también la parte libre de la pantalla.
struct Drawer {
  lv_obj_t *outside = nullptr, *sheet = nullptr;
  int width = 0;
  int prepared_climate = -1;
  // Las opciones del termostato no cambian entre aperturas del mismo equipo.
  void prepare_climate(int index) {
    if (prepared_climate != index) {
      climate_view.open(sheet, items[index]);
      prepared_climate = index;
    } else {
      climate_view.edited = 0;
      lv_obj_scroll_to_x(climate_view.modes.container, 0, LV_ANIM_OFF);
      lv_obj_scroll_to_x(climate_view.fans.container, 0, LV_ANIM_OFF);
    }
  }
  void attach(lv_obj_t *parent) {
    if (!outside) {
      outside = lv_obj_create(parent);
      lv_obj_remove_style_all(outside);
      lv_obj_set_size(outside, 1024, 456);
      lv_obj_set_scrollable(outside, false);
      lv_obj_set_clickable(outside, false);
      lv_obj_add_event_cb(
          outside, [](lv_event_t *) { close_card(); }, LV_EVENT_CLICKED,
          nullptr);
      sheet = box(outside, 546, 0, 478, 456);
      show(sheet, false);
      lv_obj_set_style_radius(sheet, 0, 0);
      lv_obj_set_style_bg_opa(sheet, LV_OPA_COVER, 0);
      lv_obj_set_clickable(sheet, true);
      // Preparar los controles una sola vez, antes del primer toque.
      card_view.init(sheet);
      for (int i = 0; i < int(items.size()); ++i)
        if (items[i].climate >= 0) {
          prepare_climate(i);
          show(climate_view.root, false);
          break;
        }
    } else if (lv_obj_get_parent(outside) != parent)
      lv_obj_set_parent(outside, parent);
    lv_obj_move_foreground(outside);
  }
  void hide() {
    if (!width)
      return;
    lv_obj_set_clickable(outside, false);
    show(sheet, false);
    width = 0;
  }
  void open(int w) {
    if (width == w)
      return;
    if (lv_obj_get_width(sheet) != w) {
      lv_obj_set_width(sheet, w);
      lv_obj_set_x(sheet, 1024 - w);
      // Con el panel oculto, calcular los límites antes de invalidar el área.
      lv_obj_update_layout(sheet);
    }
    lv_obj_set_clickable(outside, true);
    show(sheet, true);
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
    prepare_draw_buffer();
    pager.listen(home);
    root = box(parent, 0, 0, 1024, 456);
    grid.init(root);
  }
  pager.tick();
  int count = std::isfinite(pending) ? int(pending) : -1;
  bool error = error_until && int32_t(error_until - millis()) > 0;
  if (last_tab != tab || online != connected || error != last_error ||
      count != last_pending)
    dirty = true;
  connected = online;
  const bool changed_tab = tab != last_tab;
  if (changed_tab) {
    pager.reset();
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
  if (!dirty) {
    if (detail < 0)
      return;
    if (items[detail].climate >= 0) {
      // Tras ajustar la consigna, recuperar el valor de HA una sola vez
      // al terminar el plazo que reserva el termostato para la edición.
      if (!climate_view.edited || millis() - climate_view.edited <= 1500)
        return;
      climate_view.edited = 0;
    }
  }
  // El cierre marca la vista como pendiente y recupera los últimos estados.
  // Evitar recalcular las tarjetas de fondo mientras el detalle está abierto.
  if (dirty && active_card < 0) {
    bool editable_home = !tab && home_page >= 0;
    pager.select(editable_home ? -1 : room, editable_home ? editable_page : page[tab]);
    show(root, !editable_home);
    if (editable_home)
      paint_editable_page(home, pending);
    else
      grid.paint(error);
    if (changed_tab)
      drawer.attach(parent);
    else
      lv_obj_move_foreground(drawer.outside);
  }
  dirty = false;
  if (active_card < 0) {
    current = -1;
    return;
  }
  bool overview = detail < 0;
  bool climate = !overview && items[detail].climate >= 0;
  bool compact = overview ? cards[active_card].row_count() == 0
                          : !climate && items[detail].mask == 1;
  drawer.open(compact ? 478 : 856);
  show(card_view.root, overview);
  if (climate_view.root)
    show(climate_view.root, climate);
  if (light_view.root)
    show(light_view.root, !overview && !climate);
  if (current != detail) {
    current = detail;
    if (climate)
      drawer.prepare_climate(detail);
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
