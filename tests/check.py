"""Pruebas locales. La validación del esquema corresponde a esphome config."""
from pathlib import Path
from tempfile import TemporaryDirectory
import re
import subprocess
import yaml
from jinja2.nativetypes import NativeEnvironment

ROOT = Path(__file__).resolve().parents[1]


class Loader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        keys = [key.value for key, _ in node.value]
        assert len(set(keys)) == len(keys), (node.start_mark, keys)
        return super().construct_mapping(node, deep)


def include(loader, node):
    ref = loader.construct_mapping(node)["file"] if isinstance(node, yaml.MappingNode) else node.value
    path = Path(loader.name).parent / ref
    if path.name == "settings.yaml" and path.parent.resolve() == ROOT / "firmware":
        path = path.with_name("settings.example.yaml")
    assert path.is_file(), path
    return ref


Loader.add_constructor("!include", include)
for tag in ("!secret", "!lambda", "!extend"):
    Loader.add_constructor(tag, Loader.construct_scalar)

files = [p for d in ("firmware", "examples", ".github") for p in (ROOT / d).rglob("*.y*ml")
         if ".esphome" not in p.parts and p.name != "secrets.yaml" and p != ROOT / "firmware/settings.yaml"]
configs = {}
for path in files:
    with path.open(encoding="utf-8") as f:
        configs[path.relative_to(ROOT).as_posix()] = yaml.load(f, Loader=Loader)

# Evitar que una actualización vuelva al pinout o a la resolución de la variante 7.
profile = "hardware/waveshare-7b/"
for target in ("demo", "homepanel"):
    assert configs[f"firmware/{target}.yaml"]["packages"]["board"] == profile + "board.yaml"
rgb = configs["firmware/" + profile + "display.yaml"]["display"][0]
assert rgb["dimensions"] == {"width": 1024, "height": 600}
assert rgb["enable_pin"] == {"waveshare_io_ch32v003": "expander", "number": 6}
assert configs["firmware/" + profile + "i2c.yaml"]["waveshare_io_ch32v003"][0]["address"] == 0x24
widgets = configs["firmware/ui/pages/display_test.yaml"]["widgets"]
objects = {w["obj"]["id"]: w["obj"] for w in widgets if "obj" in w}
for dimension in ("width", "height"):
    assert objects["test_cover"][dimension] == rgb["dimensions"][dimension]
for i, (x, y) in enumerate([(48, 48), (976, 48), (512, 300), (48, 552), (976, 552)]):
    dot = objects[f"dot_{i}"]
    assert dot["x"] + dot["width"] // 2 == x
    assert dot["y"] + dot["height"] // 2 == y

docs = [*ROOT.glob("*.md"), *ROOT.glob("docs/*.md"), *ROOT.glob("home-assistant/**/*.md"),
        *ROOT.glob("tests/*.md"), *ROOT.glob(".github/*.md"),
        ROOT / "configurator/AGENTS.md", ROOT / "firmware/AGENTS.md"]
for path in docs:
    for link in re.findall(r'\]\(([^)#]+)', path.read_text(encoding="utf-8")):
        if "://" not in link:
            assert (path.parent / link).exists(), (path, link)

with TemporaryDirectory() as temp:
    exe = Path(temp) / "tasks"
    subprocess.run(["g++", "-std=c++17", "-Wall", "-Wextra", "-Werror",
                    ROOT / "tests/tasks.cpp", "-o", exe], check=True)
    demo = Path(temp) / "demo"
    subprocess.run(["g++", "-std=c++17", "-Wall", "-Wextra", "-Werror",
                    "-I", ROOT / "firmware/features/todo", "-I", ROOT / "firmware/demo",
                    ROOT / "tests/demo.cpp", "-o", demo], check=True)
    subprocess.run([demo], check=True)
    query = subprocess.check_output([exe], text=True)
    render = NativeEnvironment().from_string(query).render
    sample = [{"uid": str(i), "summary": "Café"} for i in range(8)]
    page = render(response={"todo.prueba": {"items": sample}})
    assert page == dict(total=8, ids=["6", "7"], titles=["Café", "Café"]), page
print(f"OK: {len(files)} YAML, perfil 7B, inclusiones, enlaces, lógica C++ real y simulada y paginación Jinja")
