#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

namespace hp {
using std::string;
inline string climate_label(const string &key) {
  static const char *names[][2] = {
      {"off", "Apagado"},       {"auto", "Auto"},
      {"cool", "Frío"},         {"heat", "Calor"},
      {"fan_only", "Ventilar"}, {"dry", "Secar"},
      {"heat_cool", "Mixto"},   {"low", "Baja"},
      {"medium", "Media"},      {"middle", "Media"},
      {"high", "Alta"},         {"heating", "Calentando"},
      {"cooling", "Enfriando"}, {"idle", "En espera"},
      {"fan", "Ventilando"},    {"drying", "Secando"}};
  for (auto &pair : names)
    if (key == pair[0])
      return pair[1];
  return key;
}
struct Item {
  string entity, name, unit, kind;
  int mask, low, high;
  std::vector<string> effects;
  bool sensitive;
  double step;
  int ambient;
  string metric;
  std::array<string, 6> values{};
  int climate = -1;
  bool is(const char *domain) const { return entity.rfind(domain, 0) == 0; }
  bool ready() const {
    const auto &s = values[0];
    return !s.empty() && s != "unavailable" && s != "unknown";
  }
  bool controllable() const { return !is("sensor.") && !is("binary_sensor."); }
  string status() const {
    const bool on = values[0] == "on";
    if (is("vacuum.")) {
      const char *names[][2] = {
          {"cleaning", "Limpiando"}, {"returning", "Volviendo"},
          {"paused", "En pausa"},    {"idle", "En espera"},
          {"docked", "En base"},     {"error", "Error"}};
      for (auto &pair : names)
        if (values[0] == pair[0])
          return pair[1];
      return values[0];
    }
    if (metric == "down" || metric == "up") {
      char *end;
      double speed = strtod(values[0].c_str(), &end);
      if (end == values[0].c_str() || *end || !std::isfinite(speed) ||
          speed < 0)
        return "No disponible";
      if (!unit.empty()) {
        double base = unit.find('i') == 1 ? 1024 : 1000;
        if (unit.find('B') != string::npos)
          speed *= 8;
        if (unit[0] == 'K' || unit[0] == 'k')
          speed *= base;
        if (unit[0] == 'M')
          speed *= base * base;
        if (unit[0] == 'G')
          speed *= base * base * base;
      }
      const char *units[] = {"bit/s", "kb/s", "Mb/s", "Gb/s", "Tb/s"};
      int n = 0;
      while (speed >= 1000 && n < 4) {
        speed /= 1000;
        ++n;
      }
      char out[40];
      snprintf(out, sizeof(out),
               speed < 10 && speed != floor(speed)    ? "%.2f %s"
               : speed < 100 && speed != floor(speed) ? "%.1f %s"
                                                      : "%.0f %s",
               speed, units[n]);
      return out;
    }
    if (metric == "charging" && is("binary_sensor."))
      return on ? "Sí" : "No";
    if (metric == "online" || metric == "wan")
      return on || values[0] == "connected" || values[0] == "online"
                 ? "Conectado"
                 : "Sin red";
    if (metric == "printing") {
      if (values[0] == "printing" || values[0] == "processing")
        return "Imprimiendo";
      if (values[0] == "idle" || values[0] == "ready")
        return "Lista";
      if (values[0] == "stopped")
        return "Detenida";
    }
    if (metric == "error" && values[0] == "none")
      return "Sin errores";
    if (is("climate."))
      return climate_label(
          values[4].empty() || values[4] == "None" ? values[0] : values[4]);
    if (is("valve.") || is("cover.")) {
      if (values[0] == "open")
        return "Abierta";
      if (values[0] == "closed")
        return "Cerrada";
      if (values[0] == "opening")
        return "Abriendo";
      if (values[0] == "closing")
        return "Cerrando";
      return values[0];
    }
    if (is("sensor."))
      return values[0] + " " + unit;
    if (is("binary_sensor.")) {
      if (kind == "battery")
        return on ? "Sí" : "No";
      if (kind == "door" || kind == "window" || kind == "opening" ||
          kind == "garage_door")
        return on ? "Abierta" : "Cerrada";
      if (kind == "occupancy" || kind == "presence")
        return on ? "Presencia" : "Sin presencia";
      if (kind == "motion")
        return on ? "Movimiento" : "Sin movimiento";
      return on ? "Activo" : "Inactivo";
    }
    if (is("light.") && on && atoi(values[1].c_str()) > 0)
      return std::to_string((atoi(values[1].c_str()) * 100 + 127) / 255) + " %";
    return on ? "Encendido" : "Apagado";
  }
};
inline std::vector<Item> items;
inline std::vector<string> areas;
inline void (*send)(string, string, string);
inline void (*open_rooms)();
inline uint32_t error_until = 0;
inline int room = 0, page[2]{}, detail = -1;
inline bool connected = false, dirty = true;
inline int active_card = -1, reading_page = 0, target_item = -1;
struct Reading {
  int index, slot;
  const char *label;
  int battery_alert = -1, fallback = -1;
  const Item &source() const {
    return fallback >= 0 && !items[index].ready() ? items[fallback]
                                                  : items[index];
  }
  string name() const { return label ? string(label) : items[index].name; }
  string value() const {
    const auto &d = source();
    if (!connected)
      return "Sin conexión";
    if (battery_alert >= 0) {
      const auto &alert = items[battery_alert].values[0];
      if (d.ready())
        return d.status() + (alert == "on" ? " · Baja" : "");
      if (alert == "on")
        return "Baja";
      if (alert == "off")
        return "Normal";
    }
    if (!d.ready())
      return "No disponible";
    if (!slot)
      return d.status();
    const auto &v = d.values[slot];
    return v.empty() || v == "None" || v == "unknown" || v == "unavailable"
               ? "No disponible"
               : v + " " + (slot == 5 ? "%" : d.unit);
  }
};
struct RoomFace {
  bool compact;
  int title_x, title_y, reading_x, reading_y, icon_x, icon_y,
      status_y, power_x, power_y, right;
};
struct RoomStyle {
  int x, y, width, height, background, accent, ink;
  bool illustrated;
  lv_image_dsc_t *(*picture)();
  int ambient_start = -1, page = 0;
  lv_image_dsc_t *(*hero)();
  RoomFace face{};
};
// El generador del configurador y el visor activan Minimal con las mismas tablas.
inline std::vector<RoomStyle> room_styles;
inline bool minimal_enabled = false;
inline bool minimal_demo() { return minimal_enabled; }
struct Card {
  int area;
  bool favorite;
  const char *name, *kind, *icon;
  bool strip;
  int primary, quick, first;
  std::vector<Reading> readings;
  const char *profile;
  bool appliance() const { return profile && *profile; }
  const Reading *find(const char *role) const {
    for (const auto &r : readings)
      if (items[r.index].metric == role)
        return &r;
    return nullptr;
  }

  bool simple_switch() const {
    return quick >= 0 && readings.size() == 1 && items[quick].is("switch.");
  }
  bool router() const { return appliance() && !strcmp(profile, "router"); }
  bool has_detail() const {
    if (router()) return false;
    return appliance() || (first >= 0 && !simple_switch());
  }

  // El termostato ya presenta su propia lectura de temperatura ambiente.
  bool direct() const {
    if (readings.size() == 1)
      return true;
    return minimal_demo() && quick >= 0 && items[quick].climate >= 0 &&
           std::all_of(
               readings.begin(), readings.end(), [this](const Reading &r) {
                 return (r.index == quick && (r.slot == 0 || r.slot == 2)) ||
                        (r.index == items[quick].ambient && r.slot == 0);
               });
  }
  int focus_index(int target) const {
    if (target >= 0)
      for (int i = 0; i < int(readings.size()); ++i)
        if (readings[i].index == target && !readings[i].slot)
          return i;
    return primary;
  }
  // Excluir el bloque destacado antes de dividir la lista en páginas.
  int row_count() const { return int(readings.size()) - 1; }
  int detail_pages() const { return std::max(1, (row_count() + 4) / 5); }
  const Reading &detail_row(int position, int focus) const {
    return readings[position < focus ? position : position + 1];
  }
  string summary() const {
    if (appliance())
      return readings[primary].value();
    if (minimal_demo() && first < 0 && connected && readings.size() > 1) {
      string text = readings[primary].value();
      for (int i = 0; i < int(readings.size()); ++i)
        if (i != primary)
          text += " · " + readings[i].value();
      return text;
    }
    if (!strip)
      return readings[primary].value();
    int total = 0, on = 0;
    for (const auto &r : readings) {
      const auto &d = items[r.index];
      if (!d.is("switch.") || !d.ready())
        continue;
      ++total;
      if (d.values[0] == "on")
        ++on;
    }
    if (!connected)
      return "Sin conexión";
    return total ? std::to_string(on) + " de " + std::to_string(total) +
                       " activos"
                 : "No disponible";
  }
};
inline std::vector<Card> cards;
struct Confirmation {
  int index = -1;
  string key, value, caption;
};
inline Confirmation pending_action;
inline void close_card() {
  pending_action = {};
  active_card = detail = target_item = -1;
  dirty = true;
}
inline void open_card(int index) {
  if (cards[index].router() || (minimal_demo() && !cards[index].has_detail()))
    return;
  close_card();
  active_card = index;
  reading_page = 0;
  auto &card = cards[index];
  target_item = card.first;
  if (card.direct() && card.quick >= 0 && (!minimal_demo() || connected) &&
      items[card.quick].ready() &&
      (items[card.quick].climate >= 0 ||
       (items[card.quick].is("light.") && items[card.quick].mask)))
    detail = card.quick;
  if (!minimal_demo())
    open_rooms();
}
inline void command(int index, string key, string value = "") {
  if (connected && index >= 0 && items[index].ready())
    send(key, items[index].entity, value);
}
inline void choose(int index) {
  detail = index;
  if (index < 0 && active_card >= 0 && cards[active_card].direct())
    close_card();
  dirty = true;
}

// Conservamos la entidad y el valor exactos hasta confirmar. Parar cancela
// cualquier orden pendiente y nunca pasa por la confirmación.
inline void movement(int index, string key, string caption, string value = "") {
  auto &d = items[index];
  if (!connected || !d.ready())
    return;
  if (d.sensitive && key.rfind("stop_", 0) != 0) {
    pending_action = {index, key, value, caption};
    return;
  }
  pending_action = {};
  command(index, key, value);
}

inline void travel(int index, int action) {
  auto &d = items[index];
  const char *keys[] = {"open_", "stop_", "close_"};
  const char *names[] = {"Abrir", "Parar", "Cerrar"};
  bool tilt = action >= 3;
  int n = action % 3;
  if (tilt && !d.is("cover."))
    return;
  string key = string(keys[n]) + (d.is("cover.") ? "cover" : "valve") +
               (tilt ? "_tilt" : "");
  movement(index, key, string(names[n]) + (tilt ? " láminas" : ""));
}

inline bool power_available(const Item &d) {
  if (!connected || !d.ready())
    return false;
  return d.is("switch.") || d.is("light.") ||
         (d.is("fan.") && (d.mask & (d.values[0] == "on" ? 16 : 32)));
}
inline void power_action(int index) {
  auto &d = items[index];
  if (power_available(d))
    command(index, d.is("fan.") ? (d.values[0] == "on" ? "turn_off" : "turn_on")
                                : "toggle");
}

inline void accept_action() {
  auto &p = pending_action;
  if (p.index >= 0 && p.index == target_item)
    command(p.index, p.key, p.value);
  p = {};
}
} // namespace hp
