"""Empaqueta los mismos glifos y recursos de ESPHome para el visor LVGL."""
from io import BytesIO
from pathlib import Path
import re
import yaml
import resvg_py
from PIL import Image
from esphome.components.font import Face, glyph_to_glyphinfo, glyphsets, pt_to_px

root = Path("firmware")
fonts = yaml.safe_load((root / "ui/theme/fonts.yaml").read_text())
panel = (root / "ui/panel.yaml").read_text().split("esphome:")[0]
panel = yaml.safe_load(panel)
sizes = fonts["substitutions"]


def array(kind, name, data):
  print(f"static const {kind} {name}[]={{" + ",".join(map(str, data)) + "};")


for spec in fonts["font"] + panel["font"]:
  font = Face(str(root / spec["file"]))
  name = spec["id"]
  size = int(sizes[spec["size"][2:-1]])
  points = set(map(ord, spec.get("glyphs", "")))
  for group in spec.get("glyphsets", []):
    points.update(glyphsets.unicodes_per_glyphset(group))
  codes = sorted(p for p in points if font.get_char_index(p))
  pixels = []
  descriptors = ["{}"]
  for code in codes:
    g = glyph_to_glyphinfo(chr(code), font, size, spec["bpp"])
    ascent = pt_to_px(font.size.ascender)
    fields = [len(pixels), g.advance * 16, g.width, g.height,
              g.offset_x, ascent - g.height - g.offset_y]
    descriptors.append("{" + ",".join(map(str, fields)) + "}")
    pixels.extend(g.bitmap_data)
  height = pt_to_px(font.size.height)
  array("uint16_t", name + "_codes", codes)
  array("uint8_t", name + "_data", pixels)
  array("lv_font_fmt_txt_glyph_dsc_t", name + "_glyphs", descriptors)
  print(f"""static Font {name}_font({name}_codes, {len(codes)}, {name}_data,
    {name}_glyphs, {height}, {height - ascent});
static auto *{name} = &{name}_font;""")

pictures = {s["id"]: root / s["file"] for s in panel["image"]}
for path in sorted((root / "assets/icons/studio").glob("*.svg")):
  pictures["art_" + path.stem] = path
  if path.stem in ("hero_printer", "hero_router", "hero_vacuum"):
    pictures["art_" + path.stem + "_36"] = path
  if path.stem in ("hero_sun", "hero_drop"):
    pictures["art_" + path.stem + "_64"] = path
for name, path in pictures.items():
  assert re.fullmatch(r"\w+", name)
  options = {"width": 64, "height": 64} if name.endswith("_64") else {"width": 36,"height": 36} if name.endswith("_36") else {}
  png = resvg_py.svg_to_bytes(svg_path=str(path), **options)
  image = Image.open(BytesIO(png)).convert("RGBA")
  array("uint8_t", name + "_data", image.tobytes("raw", "BGRA"))
  print(f"""static Image {name}_image({image.width},{image.height},{name}_data);
static auto *{name} = &{name}_image;""")
print("static Picture picture(const std::string &key) {")
for name in pictures:
  if name.startswith("art_"):
    print(f'if (key == "{name[4:]}") return []{{return {name}->get_lv_image_dsc();}};')
print("return nullptr; }")
