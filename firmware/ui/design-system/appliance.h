#pragma once
#include "panel_base.h"
#include <deque>

namespace hp {
// Una sola cara para Inicio y Habitaciones. Los textos y las barras nacen
// cuando caben por primera vez y se conservan al reutilizar la tarjeta.
struct ApplianceTile {
  Tile face;
  lv_obj_t *art = nullptr, *lines[9]{}, *tracks[2]{}, *fills[2]{};
  int used = 0, previous = -1;
  void line(string text, int x, int y, int width, int color,
            bool large = false) {
    auto &label = lines[used++];
    if (!label) {
      label = lv_label_create(face.box);
      lv_label_set_long_mode(label, LV_LABEL_LONG_DOT);
    }
    lv_obj_set_style_text_font(
        label, large ? ::hp_value->get_lv_font() : ::body_font->get_lv_font(),
        0);
    lv_obj_set_style_text_color(label, lv_color_hex(color), 0);
    lv_obj_set_style_max_height(label, large ? 41 : 32, 0);
    lv_obj_set_pos(label, x, y);
    lv_obj_set_width(label, width);
    if (text != lv_label_get_text(label))
      lv_label_set_text(label, text.c_str());
    show(label, true);
  }
  void bar(int n, const Reading *r, int x, int y, int w, int color) {
    if (!tracks[n]) {
      tracks[n] = box(face.box, 0, 0, w, 10, 0x354F69);
      fills[n] = box(tracks[n], 0, 0, w, 10);
      for (auto *b : {tracks[n], fills[n]}) {
        lv_obj_set_clickable(b, false);
        lv_obj_set_style_radius(b, 5, 0);
      }
    }
    int level = r && connected && r->source().ready()
                    ? std::clamp(atoi(r->source().values[0].c_str()), 0, 100)
                    : 0;
    lv_obj_set_pos(tracks[n], x, y);
    lv_obj_set_width(tracks[n], w);
    lv_obj_set_style_bg_color(fills[n], lv_color_hex(color), 0);
    lv_obj_set_width(fills[n], w * level / 100);
    show(fills[n], level > 0);
    show(tracks[n], true);
  }
  void paint(lv_obj_t *parent, int index, const char *name, int x, int y, int w,
             int h) {
    if (!face.box) {
      face.init(parent, 0, 0, w, h);
      lv_obj_set_style_radius(face.box, 20, 0);
      lv_obj_set_style_text_align(face.text, LV_TEXT_ALIGN_LEFT, 0);
      lv_obj_set_style_max_height(face.text, 32, 0);
      art = lv_obj_create(face.box);
      lv_obj_remove_style_all(art);
      lv_obj_set_clickable(art, false);
      lv_obj_set_scrollable(art, false);
    }
    if (pager.dragging() && previous == index && face.box &&
        !lv_obj_has_flag(face.box, LV_OBJ_FLAG_HIDDEN) &&
        lv_obj_get_y(face.box) == y && lv_obj_get_width(face.box) == w &&
        lv_obj_get_height(face.box) == h &&
        !strcmp(name, lv_label_get_text(face.text))) {
      lv_obj_set_x(face.box, x);
      return;
    }
    previous = index;
    const auto &s = room_styles[index];
    const auto &c = cards[index];
    bool printer = !strcmp(c.profile, "printer"),
         router = !strcmp(c.profile, "router");
    lv_obj_set_pos(face.box, x, y);
    lv_obj_set_size(face.box, w, h);
    face.set(name, open_card, index, s.background);
    used = 0;
    for (auto *track : tracks)
      if (track)
        show(track, false);
    bool mini = w < 220, wide = w >= 460, hero = wide && h >= 180,
         extended = hero && h >= 360;
    int pad = mini ? 8 : hero ? 24 : 14;
    auto *img = (hero ? s.hero : s.picture)();
    lv_obj_set_size(art, img->header.w, img->header.h);
    lv_obj_set_style_bg_image_src(art, img, 0);
    lv_obj_set_pos(art,
                   mini   ? (w - 36) / 2
                   : hero ? w - 164
                          : pad,
                   hero   ? 18
                   : mini ? 9
                          : 10);
    int body = w - pad * 2 - (hero ? 154 : 0);
    int title_x = pad + (hero ? 0 : 46);
    show(face.text, !mini);
    lv_obj_set_width(face.text, body - (hero ? 0 : 46));
    lv_obj_align(face.text, LV_ALIGN_TOP_LEFT, title_x, hero ? 22 : 12);
    auto value = [&](const char *role) {
      auto *r = c.find(role);
      return r ? r->value() : string("--");
    };
    auto alert = [&](const char *role) {
      auto *r = c.find(role);
      if (!r || !connected || !r->source().ready())
        return false;
      auto &v = r->source().values[0];
      return v != "off" && v != "0" && v != "none" && v != "ok" &&
             v != "normal";
    };
    string status = c.summary();
    if (connected && !printer && !router && alert("error"))
      status = "Error";
    if (connected && printer) {
      if (c.find("online") && value("online") == "Sin red")
        status = "Sin red";
      else if (alert("error"))
        status = "Error";
      else if (alert("paper"))
        status = "Papel";
      else if (alert("supplies"))
        status = "Consumibles";
      else
        for (const char *role : {"black", "color"}) {
          const auto *r = c.find(role);
          if (r && r->source().ready() && r->source().unit == "%" &&
              atoi(r->source().values[0].c_str()) < 10)
            status = "Tinta baja";
        }
    }
    if (mini) {
      if (!connected || status == "No disponible")
        status = "--";
      else if (router)
        status = status == "Conectado" ? "WAN" : "Sin red";
      else if (!printer && c.find("battery") && status != "Error")
        status = value("battery");
      else if (status == "Imprimiendo")
        status = "Activa";
      line(status, pad, 52, body, s.accent);
      lv_obj_set_style_text_align(lines[0], LV_TEXT_ALIGN_CENTER, 0);
    } else {
      const bool horizontal = wide && !hero;
      const int half = body / 2;
      if (horizontal)
        lv_obj_set_width(face.text, half - 50);
      line(status, pad, hero ? 60 : 49, horizontal ? half - 4 : body, s.accent,
           hero);
      lv_obj_set_style_text_align(lines[0], LV_TEXT_ALIGN_LEFT, 0);
      if (horizontal || h >= 174) {
        const char *roles[] = {printer  ? "black"
                               : router ? "down"
                                        : "battery",
                               printer  ? "color"
                               : router ? "up"
                                        : "area"};
        const char *titles[] = {printer  ? "Negro"
                                : router ? "Baja"
                                         : "Bat.",
                                printer  ? "Color"
                                : router ? "Sube"
                                         : "Área"};
        bool pair = hero && body >= 370;
        for (int i = 0; i < 2; ++i) {
          int left = pad + (horizontal ? half : pair ? i * half : 0);
          int top = horizontal ? 5 + 40 * i
                    : pair     ? 117
                    : hero     ? 100 + i * (h >= 205 ? 48 : 35)
                               : 91 + i * 43;
          int width = horizontal || pair ? half - 6 : body;
          auto text = value(roles[i]);
          if (router && (status == "Sin red" || status == "No disponible"))
            text = "--";
          line(string(titles[i]) + "  " + text, left, top, width,
               router ? (i ? 0x61E5CB : 0x95D3FF) : s.ink);
          if ((printer || (!router && i == 0)) && (!hero || pair || h >= 205))
            bar(i, c.find(roles[i]), left, top + 31, width,
                printer ? (i ? 0x61E5CB : 0x0B1422) : s.accent);
        }
      }
      if (extended) {
        int pos = 0;
        for (const auto &r : c.readings) {
          const auto &k = items[r.index].metric;
          if (&r == &c.readings[c.primary] ||
              (printer && (k == "black" || k == "color")) ||
              (router && (k == "up" || k == "down")) ||
              (!printer && !router && (k == "battery" || k == "area")))
            continue;
          int cols = w >= 800 ? 2 : 1, step = (w - pad * 2) / cols;
          int top = 198 + pos / cols * 40;
          if (top + 32 > h - 8 || used >= 9)
            break;
          line(r.name() + "   " + r.value(), pad + pos % cols * step, top,
               step - 8, s.ink);
          ++pos;
        }
      }
    }
    for (int i = used; i < 9 && lines[i]; ++i)
      show(lines[i], false);
  }
};

// Las referencias que guarda LVGL permanecen estables al crecer la cola.
template <class T> struct Pool {
  std::deque<T> slots;
  size_t used = 0;
  T &next() {
    if (used == slots.size())
      slots.emplace_back();
    return slots[used++];
  }
  void finish() {
    for (; used < slots.size(); ++used)
      show(slots[used].face.box, false);
    used = 0;
  }
};
} // namespace hp
