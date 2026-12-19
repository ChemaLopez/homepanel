// Ejecutar con Node.js y jsdom. No abre conexiones ni necesita navegador.
const {JSDOM} = require("jsdom");
const assert = require("node:assert/strict");
const html = require("node:fs").readFileSync(__dirname + "/../preview/index.html", "utf8");
const {window} = new JSDOM(html, {runScripts: "dangerously"});
try {
  const one = selector => window.document.querySelector(selector);
  const all = selector => [...window.document.querySelectorAll(selector)];
  const click = text => {
    const button = all("button").find(b => b.textContent === text);
    assert.ok(button && !button.disabled, text);
    button.click();
  };
  assert.equal(all("article em")[2].textContent, "7");
  one("button.card").click();
  click("Dispositivos");
  assert.equal(one(".card em").textContent, "Apagado");
  click("Tareas");
  click("Siguiente >");
  one(".task").click();
  assert.equal(all(".task").length, 6);
  click("+ Añadir");
  one("input").value = "  ";
  click("Guardar");
  assert.ok(one("input"));
  one("input").value = "Café y piñones";
  click("Guardar");
  click("Siguiente >");
  assert.ok(one(".task").textContent.includes("Café y piñones"));
  click("Ver hechas");
  assert.equal(all(".task:disabled").length, 2);
  click("Ajustes");
  click("Probar pantalla");
  const test = one("#test");
  const colors = new Set();
  for (let i=0; i<5; i++) {
    colors.add(test.style.background);
    test.click();
  }
  assert.equal(colors.size, 5);
  test.getBoundingClientRect = () => ({left:10, top:15, width:512, height:300});
  for (const [x,y] of [[48,48],[976,48],[512,300],[48,552],[976,552],[48,48]])
    test.dispatchEvent(new window.MouseEvent("click", {clientX:10+x/2, clientY:15+y/2}));
  assert.match(one("#score").textContent, /5 \/ 5/);
  click("Volver");
  assert.ok(test.hidden);
  console.log("OK: navegación, dispositivos, tareas, teclado, colores y cinco dianas");
} finally {
  window.close();
}
