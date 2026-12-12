// Pruebas de la lógica del prototipo. Uso: node tests/logic.test.mjs
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const code = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const ctx = {}; vm.createContext(ctx); vm.runInContext(code, ctx);
const { logic } = ctx.RentalApp;
const T = "2026-03-10";
const st = logic.seed(T);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log("ok -", name); };

ok("los intervalos que solo se tocan no chocan", () => {
  assert.equal(logic.overlaps("2026-03-01", "2026-03-05", "2026-03-05", "2026-03-08"), false);
  assert.equal(logic.overlaps("2026-03-01", "2026-03-06", "2026-03-05", "2026-03-08"), true);
});
ok("un auto reservado no se puede volver a reservar en esas fechas", () => {
  assert.equal(logic.isFree(st, "V3", logic.addDays(T, 3), logic.addDays(T, 4)), false);
  assert.equal(logic.isFree(st, "V3", logic.addDays(T, 5), logic.addDays(T, 7)), true);
});
ok("un auto en mantenimiento no aparece disponible", () => {
  assert.equal(logic.isFree(st, "V2", T, logic.addDays(T, 1)), false);
  assert.equal(logic.statusToday(st, "V2", T), "mantenimiento");
});
ok("la búsqueda filtra por categoría y disponibilidad", () => {
  const r = logic.search(st, T, logic.addDays(T, 2), "SUV", "");
  assert.deepEqual(Array.from(r, v => v.id), ["V6"]);
});
ok("la cotización aplica promo e IVA 13%", () => {
  const q = logic.quote(st, "V3", T, logic.addDays(T, 3), "verano10", ["A2"]);
  assert.equal(q.days, 3); assert.equal(q.base, 3 * 360 + 3 * 25);
  assert.equal(q.discount, Math.round(q.base * 0.10));
  assert.equal(q.tax, Math.round((q.base - q.discount) * 0.13));
  assert.equal(q.total, q.base - q.discount + q.tax);
  assert.equal(q.deposit, 1500);
});
ok("una promo inactiva no descuenta", () => {
  assert.equal(logic.quote(st, "V5", T, logic.addDays(T, 1), "FERIA20").discount, 0);
});
ok("licencia vencida bloquea el contrato", () => {
  assert.equal(logic.licenseOk(st.clients.find(c => c.id === "C2"), T), false);
  assert.equal(logic.licenseOk(st.clients.find(c => c.id === "C1"), T), true);
});
ok("el stock de accesorios se descuenta por reservas", () => {
  assert.equal(logic.accessoryFree(st, "A2", T, logic.addDays(T, 1)), 2);
});
console.log(`\n${n} pruebas pasaron`);
