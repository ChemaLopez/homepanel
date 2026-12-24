#pragma once
#include "card_state.h"

namespace hp {
struct Track {
  int area, count, stride;
};
inline std::vector<Track> tracks;
inline int home_page = -1, studio_page = -1;

// Cada tarjeta conserva las coordenadas de su página en reposo. Durante el
// gesto solo cambia la traslación del conjunto, incluidos los dos recortes.
struct Pager {
  int area = -2, current = 0, count = 1, stride = 0;
  int offset = 0, from = 0, to = 0, start_x = 0, start_y = 0;
  uint32_t started = 0;
  bool tracking = false, moving = false, settling = false, suppress = false;

  void reset() {
    tracking = moving = settling = suppress = false;
    offset = 0;
    area = -2;
    dirty = true;
  }
  void select(int group, int index) {
    if (area == group && current == index)
      return;
    reset();
    area = group;
    current = index;
    count = 1;
    for (const auto &t : tracks)
      if (t.area == group) {
        count = t.count;
        stride = t.stride;
        break;
      }
  }
  int shift(int index) const { return (index - current) * stride + offset; }
  bool visible(int index, int x, int w) const {
    if (abs(index - current) > 1 && !offset)
      return false;
    x += shift(index);
    return x < 1024 && x + w > 0;
  }
  bool dragging() const { return (tracking && moving) || settling; }
  void tick() {
    if (!settling)
      return;
    int left = 180 - std::min<uint32_t>(180, uint32_t(millis() - started));
    offset = to + (from - to) * left * left / 32400;
    if (!left) {
      current += to < 0 ? 1 : to > 0 ? -1 : 0;
      (area < 0 ? studio_page : page[1]) = current;
      offset = 0;
      settling = false;
    }
    dirty = true;
  }
  void touch(lv_event_t *ev) {
    auto code = lv_event_get_code(ev);
    if (code != LV_EVENT_PRESSED && code != LV_EVENT_PRESSING &&
        code != LV_EVENT_RELEASED)
      return;
    lv_point_t p;
    auto *input = lv_indev_active();
    if (!input)
      return;
    lv_indev_get_point(input, &p);
    if (code == LV_EVENT_PRESSED) {
      // Un fragmento lateral sirve de pista y de superficie para deslizar.
      const int edge = (1024 - stride) / 2;
      suppress = settling || (active_card < 0 && count > 1 &&
                              ((current > 0 && p.x < edge) ||
                               (current + 1 < count && p.x >= 1024 - edge)));
      tracking = !settling;
      moving = false;
      if (!tracking)
        return;
      start_x = p.x;
      start_y = p.y;
      started = millis();
    }
    if (!tracking)
      return;
    int dx = p.x - start_x, dy = p.y - start_y;
    if (abs(dx) > 10 || abs(dy) > 10)
      suppress = true;
    if (abs(dx) > 10 && abs(dx) > abs(dy))
      moving = true;
    if (moving && active_card < 0 && count > 1) {
      offset = std::clamp(dx, current + 1 < count ? -stride : 0,
                          current ? stride : 0);
      dirty = true;
    }
    if (code != LV_EVENT_RELEASED)
      return;
    tracking = false;
    if (!offset)
      return;
    const auto now = millis();
    bool advance =
        abs(offset) >= 205 ||
        (abs(offset) >= 48 && abs(offset) * 5u >= (now - started) * 4u);
    from = offset;
    to = advance ? (offset > 0 ? stride : -stride) : 0;
    settling = true;
    started = now;
  }
  void listen(lv_obj_t *obj) {
    lv_obj_set_press_lock(obj, true);
    lv_obj_add_event_cb(
        obj,
        [](lv_event_t *ev) {
          static_cast<Pager *>(lv_event_get_user_data(ev))->touch(ev);
        },
        LV_EVENT_ALL, this);
  }
};
inline Pager pager;
inline void go_home() {
  pager.reset();
  close_card();
  studio_page = home_page;
}
} // namespace hp
