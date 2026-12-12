/*
 Prototipo interactivo del sistema de alquiler de vehículos (tesis de Ingeniería de Sistemas).
 Interactive prototype of the vehicle rental system (systems engineering thesis).
 Todo corre en el navegador con datos de ejemplo guardados en localStorage.
 Everything runs in the browser with sample data kept in localStorage.
*/
(function (root) {
  "use strict";

  /* ---------- fechas / dates ---------- */
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const todayISO = () => iso(new Date());

  /* ---------- lógica pura / pure logic ---------- */
  const IVA = 0.13;
  const ACTIVE = ["reservada", "activo"];

  function overlaps(aFrom, aTo, bFrom, bTo) { return aFrom < bTo && bFrom < aTo; }

  function blocksFor(st, vehicleId, excludeId) {
    const out = [];
    for (const b of st.bookings) {
      if (b.vehicleId === vehicleId && ACTIVE.includes(b.estado) && b.id !== excludeId) out.push(b);
    }
    for (const m of st.maint) {
      if (m.vehicleId === vehicleId && m.estado === "programado" && m.id !== excludeId) out.push(m);
    }
    return out;
  }

  function isFree(st, vehicleId, from, to, excludeId) {
    return !blocksFor(st, vehicleId, excludeId).some(b => overlaps(from, to, b.from, b.to));
  }

  function accessoryFree(st, accId, from, to, excludeId) {
    const acc = st.accessories.find(a => a.id === accId);
    const used = st.bookings.filter(b => b.id !== excludeId && ACTIVE.includes(b.estado) &&
      (b.acc || []).includes(accId) && overlaps(from, to, b.from, b.to)).length;
    return acc ? acc.stock - used : 0;
  }

  function quote(st, vehicleId, from, to, promoCode, accIds) {
    const v = st.vehicles.find(x => x.id === vehicleId);
    const days = Math.max(1, diffDays(from, to));
    const rate = st.rates[v.cat];
    const accDay = (accIds || []).reduce((s, id) => s + (st.accessories.find(a => a.id === id) || { price: 0 }).price, 0);
    const base = days * rate + days * accDay;
    const promo = st.promos.find(p => p.active && p.code === String(promoCode || "").trim().toUpperCase());
    const discount = promo ? Math.round(base * promo.pct / 100) : 0;
    const subtotal = base - discount;
    const tax = Math.round(subtotal * IVA);
    return { days, rate, accDay, base, discount, promo: promo ? promo.code : null, tax, total: subtotal + tax,
      deposit: ["SUV", "Camioneta"].includes(v.cat) ? 2000 : 1500 };
  }

  function search(st, from, to, cat, trans) {
    return st.vehicles.filter(v => (!cat || v.cat === cat) && (!trans || v.trans === trans) && isFree(st, v.id, from, to));
  }

  function statusToday(st, vehicleId, day) {
    const t = day || todayISO(), t1 = addDays(t, 1);
    for (const m of st.maint) if (m.vehicleId === vehicleId && m.estado === "programado" && overlaps(t, t1, m.from, m.to)) return "mantenimiento";
    for (const b of st.bookings) if (b.vehicleId === vehicleId && b.estado === "activo" && overlaps(t, t1, b.from, b.to)) return "uso";
    for (const b of st.bookings) if (b.vehicleId === vehicleId && b.estado === "reservada" && overlaps(t, t1, b.from, b.to)) return "reservado";
    return "disponible";
  }

  function licenseOk(client, day) { return client.licVence >= (day || todayISO()); }

  function seed(t) {
    t = t || todayISO();
    const D = n => addDays(t, n);
    return {
      v: 1, seq: 7,
      rates: { "Económico": 280, "Sedán": 360, "SUV": 600, "Camioneta": 760 },
      promos: [{ code: "VERANO10", pct: 10, active: true }, { code: "EMPRESA15", pct: 15, active: true }, { code: "FERIA20", pct: 20, active: false }],
      accessories: [{ id: "A1", es: "Silla de bebé", en: "Baby seat", price: 30, stock: 2 }, { id: "A2", es: "GPS", en: "GPS", price: 25, stock: 3 },
        { id: "A3", es: "Conductor adicional", en: "Additional driver", price: 40, stock: 9 }],
      vehicles: [
        { id: "V1", name: "Suzuki Swift", plate: "4521-KTP", cat: "Económico", trans: "Manual", seats: 5, km: 42150 },
        { id: "V2", name: "Toyota Yaris", plate: "3987-LSB", cat: "Económico", trans: "Automática", seats: 5, km: 38020 },
        { id: "V3", name: "Kia Rio", plate: "5120-MCR", cat: "Sedán", trans: "Automática", seats: 5, km: 27400 },
        { id: "V4", name: "Hyundai Accent", plate: "4875-KZD", cat: "Sedán", trans: "Manual", seats: 5, km: 51300 },
        { id: "V5", name: "Toyota RAV4", plate: "5302-NBT", cat: "SUV", trans: "Automática", seats: 5, km: 19870 },
        { id: "V6", name: "Hyundai Tucson", plate: "5011-MHK", cat: "SUV", trans: "Automática", seats: 5, km: 33410 },
        { id: "V7", name: "Toyota Hilux 4x4", plate: "4690-LPX", cat: "Camioneta", trans: "Manual", seats: 5, km: 61200 },
        { id: "V8", name: "Nissan Frontier 4x4", plate: "5233-NFR", cat: "Camioneta", trans: "Automática", seats: 5, km: 24750 }
      ],
      clients: [
        { id: "C1", name: "María Gutiérrez", doc: "7812345", phone: "+591 70012345", licVence: D(520) },
        { id: "C2", name: "Jorge Rojas", doc: "6543210", phone: "+591 71155667", licVence: D(-40) },
        { id: "C3", name: "Lucía Fernández", doc: "8899001", phone: "+591 76543210", licVence: D(300) },
        { id: "C4", name: "Carlos Méndez", doc: "5566778", phone: "+591 72233445", licVence: D(800) },
        { id: "C5", name: "Ana Suárez", doc: "9001122", phone: "+591 73344556", licVence: D(150) }
      ],
      bookings: [
        { id: "RES-0001", vehicleId: "V5", clientId: "C3", from: D(-2), to: D(3), estado: "activo", total: 3390, acc: ["A2"], km0: 19870 },
        { id: "RES-0002", vehicleId: "V3", clientId: "C1", from: D(2), to: D(5), estado: "reservada", total: 1220, acc: [] },
        { id: "RES-0003", vehicleId: "V7", clientId: "C4", from: D(6), to: D(10), estado: "reservada", total: 3435, acc: [] },
        { id: "RES-0004", vehicleId: "V1", clientId: "C5", from: D(-12), to: D(-8), estado: "cerrado", total: 1266, acc: [] },
        { id: "RES-0005", vehicleId: "V6", clientId: "C1", from: D(-20), to: D(-13), estado: "cerrado", total: 4746, acc: ["A1"] },
        { id: "RES-0006", vehicleId: "V4", clientId: "C2", from: D(-6), to: D(-3), estado: "cancelada", total: 0, acc: [], motivo: "Cambio de viaje" },
        { id: "RES-0007", vehicleId: "V8", clientId: "C4", from: D(0), to: D(4), estado: "activo", total: 3435, acc: [], km0: 24750 }
      ],
      maint: [{ id: "MAN-0001", vehicleId: "V2", from: D(-1), to: D(2), estado: "programado", tipo: "preventivo", desc: "Cambio de aceite y frenos" }],
      log: []
    };
  }

  const logic = { overlaps, isFree, accessoryFree, quote, search, statusToday, licenseOk, seed, addDays, diffDays, todayISO };

  /* ---------- textos / strings ---------- */
  const T = {
    es: {
      app: "Sistema de alquiler de vehículos", sample: "Datos de ejemplo", reset: "Reiniciar demo", role: "Rol",
      roles: { recepcion: "Recepción", mantenimiento: "Mantenimiento", gerencia: "Administrador", cliente: "Cliente (web)" },
      views: { calendario: "Calendario de flota", disponibilidad: "Buscar y cotizar", reservas: "Reservas", contratos: "Contratos", clientes: "Clientes", flota: "Flota y mantenimiento", tarifas: "Tarifas y promociones", reportes: "Reportes", mis: "Mis reservas" },
      cats: { "Económico": "Económico", "Sedán": "Sedán", "SUV": "SUV", "Camioneta": "Camioneta 4x4" },
      trans: { Manual: "Manual", "Automática": "Automática" },
      st: { disponible: "Disponible", reservado: "Reservado", uso: "En uso", mantenimiento: "En mantenimiento", reservada: "Reservada", activo: "Contrato activo", cerrado: "Cerrado", cancelada: "Cancelada", programado: "Programado", finalizado: "Finalizado" },
      from: "Retiro", to: "Devolución", cat: "Categoría", anyCat: "Todas", tr: "Transmisión", any: "Cualquiera", promo: "Código promocional", acc: "Adicionales",
      search: "Buscar disponibilidad", results: "vehículos disponibles", none: "No hay vehículos libres con esos filtros.", alt: "Alternativas libres en otras categorías:",
      badDates: "La devolución debe ser después del retiro.", perDay: "/día", days: "días", subtotal: "Subtotal", discount: "Descuento", tax: "IVA 13%", total: "Total", deposit: "Garantía referencial",
      client: "Cliente", reserve: "Reservar", reserved: "Reserva creada", code: "Código", vehicle: "Vehículo", dates: "Fechas", state: "Estado", actions: "Acciones",
      contract: "Emitir contrato", cancel: "Cancelar", motive: "Motivo de cancelación", confirm: "Confirmar", back: "Volver", edit: "Cambiar fechas", save: "Guardar",
      licBad: "Licencia vencida: no se puede emitir el contrato.", licOk: "Licencia vigente", licExp: "Licencia vencida",
      checklist: "Checklist de entrega", fuel: "Combustible", kmStart: "Km inicial", kmEnd: "Km final", damage: "Daños o falta de limpieza", notes: "Observaciones",
      ret: "Registrar devolución", extend: "Prorrogar", extDays: "Días extra", extNo: "El vehículo no está libre para esos días.", extOk: "Contrato prorrogado",
      retDone: "Devolución registrada", toMaint: "pasa a mantenimiento", free: "queda disponible", noActive: "No hay contratos activos.", noRes: "No hay reservas pendientes.",
      newClient: "Registrar cliente", name: "Nombre completo", doc: "Documento", phone: "Teléfono", licDate: "Licencia vence", dup: "Ya existe un cliente con ese documento.", added: "Cliente registrado",
      schedule: "Programar mantenimiento", type: "Tipo", prev: "Preventivo", corr: "Correctivo", desc: "Descripción", conflict: "Choca con una reserva o contrato en esas fechas.", finish: "Finalizar", scheduled: "Mantenimiento programado",
      rate: "Tarifa diaria (Bs)", active: "Activa", saved: "Cambios guardados",
      occ: "Ocupación hoy", rev: "Ingresos últimos 30 días", resAct: "Reservas pendientes", canc: "Cancelaciones", util: "Uso de la flota en los próximos 14 días por categoría", copy: "Copiar CSV", copied: "CSV copiado",
      activity: "Actividad reciente", today: "Hoy", legRes: "Reserva", legCon: "Contrato", legMan: "Mantenimiento", tip: "Prueba: busca un auto, resérvalo, emite el contrato y registra la devolución.",
      mine: "Reservas de María Gutiérrez", asClient: "Reservando como María Gutiérrez", noMine: "Aún no tienes reservas.",
      perm: "Este rol no tiene acceso a esa sección.", bs: "Bs"
    },
    en: {
      app: "Vehicle rental system", sample: "Sample data", reset: "Reset demo", role: "Role",
      roles: { recepcion: "Front desk", mantenimiento: "Maintenance", gerencia: "Admin", cliente: "Customer (web)" },
      views: { calendario: "Fleet calendar", disponibilidad: "Search and quote", reservas: "Bookings", contratos: "Contracts", clientes: "Customers", flota: "Fleet and maintenance", tarifas: "Rates and promos", reportes: "Reports", mis: "My bookings" },
      cats: { "Económico": "Economy", "Sedán": "Sedan", "SUV": "SUV", "Camioneta": "4x4 pickup" },
      trans: { Manual: "Manual", "Automática": "Automatic" },
      st: { disponible: "Available", reservado: "Booked", uso: "In use", mantenimiento: "In maintenance", reservada: "Booked", activo: "Active contract", cerrado: "Closed", cancelada: "Cancelled", programado: "Scheduled", finalizado: "Done" },
      from: "Pick-up", to: "Return", cat: "Category", anyCat: "All", tr: "Transmission", any: "Any", promo: "Promo code", acc: "Extras",
      search: "Check availability", results: "vehicles available", none: "No free vehicles with those filters.", alt: "Free alternatives in other categories:",
      badDates: "Return must be after pick-up.", perDay: "/day", days: "days", subtotal: "Subtotal", discount: "Discount", tax: "VAT 13%", total: "Total", deposit: "Reference deposit",
      client: "Customer", reserve: "Book", reserved: "Booking created", code: "Code", vehicle: "Vehicle", dates: "Dates", state: "Status", actions: "Actions",
      contract: "Issue contract", cancel: "Cancel", motive: "Cancellation reason", confirm: "Confirm", back: "Back", edit: "Change dates", save: "Save",
      licBad: "Expired licence: the contract can't be issued.", licOk: "Valid licence", licExp: "Expired licence",
      checklist: "Hand-over checklist", fuel: "Fuel", kmStart: "Start km", kmEnd: "End km", damage: "Damage or not clean", notes: "Notes",
      ret: "Register return", extend: "Extend", extDays: "Extra days", extNo: "The vehicle isn't free for those days.", extOk: "Contract extended",
      retDone: "Return registered", toMaint: "goes to maintenance", free: "is available again", noActive: "No active contracts.", noRes: "No pending bookings.",
      newClient: "Register customer", name: "Full name", doc: "ID number", phone: "Phone", licDate: "Licence expires", dup: "A customer with that ID already exists.", added: "Customer registered",
      schedule: "Schedule maintenance", type: "Type", prev: "Preventive", corr: "Corrective", desc: "Description", conflict: "It clashes with a booking or contract on those dates.", finish: "Finish", scheduled: "Maintenance scheduled",
      rate: "Daily rate (Bs)", active: "Active", saved: "Changes saved",
      occ: "Occupancy today", rev: "Revenue last 30 days", resAct: "Pending bookings", canc: "Cancellations", util: "Fleet use over the next 14 days by category", copy: "Copy CSV", copied: "CSV copied",
      activity: "Recent activity", today: "Today", legRes: "Booking", legCon: "Contract", legMan: "Maintenance", tip: "Try it: find a car, book it, issue the contract and register the return.",
      mine: "María Gutiérrez's bookings", asClient: "Booking as María Gutiérrez", noMine: "You have no bookings yet.",
      perm: "This role can't open that section.", bs: "Bs"
    }
  };

  const NAV = {
    recepcion: ["calendario", "disponibilidad", "reservas", "contratos", "clientes"],
    mantenimiento: ["calendario", "flota"],
    gerencia: ["reportes", "calendario", "disponibilidad", "reservas", "contratos", "clientes", "flota", "tarifas"],
    cliente: ["disponibilidad", "mis"]
  };

  const KEY = "rentaDemo.v1";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* sin almacenamiento */ }
    return seed();
  }

  /* ---------- interfaz / UI ---------- */
  function mount(el, getLang) {
    let st = load();
    let role = "recepcion", view = "calendario", flash = null, modal = null;
    let form = { from: addDays(todayISO(), 1), to: addDays(todayISO(), 4), cat: "", trans: "", promo: "", acc: [], client: "C1" };
    const L = () => T[getLang ? getLang() : "es"] || T.es;
    const lang = () => (getLang ? getLang() : "es");
    const money = n => `${L().bs} ${Math.round(n).toLocaleString(lang() === "es" ? "es-BO" : "en-US")}`;
    const fmt = s => parse(s).toLocaleDateString(lang() === "es" ? "es-BO" : "en-US", { day: "numeric", month: "short" });
    const vName = id => (st.vehicles.find(v => v.id === id) || {}).name || id;
    const cName = id => (st.clients.find(c => c.id === id) || {}).name || id;
    const chip = k => `<span class="rx-chip rx-${esc(k)}">${esc(L().st[k] || k)}</span>`;

    function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ok */ } }
    function log(msg) { st.log.unshift({ t: new Date().toTimeString().slice(0, 5), role, msg }); st.log = st.log.slice(0, 8); }
    function nextId(prefix) { st.seq += 1; return `${prefix}-${String(st.seq).padStart(4, "0")}`; }
    function say(kind, text) { flash = { kind, text }; }

    function viewCalendar() {
      const t = todayISO(), days = 14, start = addDays(t, -2);
      const head = Array.from({ length: days }, (_, i) => { const d = addDays(start, i); return `<div class="rx-day${d === t ? " rx-now" : ""}">${esc(fmt(d))}</div>`; }).join("");
      const rows = st.vehicles.map(v => {
        const bars = [];
        const put = (from, to, cls, label) => {
          const a = Math.max(0, diffDays(start, from)), b = Math.min(days, diffDays(start, to));
          if (b <= a) return;
          bars.push(`<div class="rx-bar ${cls}" style="left:${(a / days) * 100}%;width:${((b - a) / days) * 100}%" title="${esc(label)}">${esc(label)}</div>`);
        };
        st.bookings.filter(b => b.vehicleId === v.id && ACTIVE.includes(b.estado)).forEach(b => put(b.from, b.to, b.estado === "activo" ? "rx-b-con" : "rx-b-res", `${b.id} · ${cName(b.clientId)}`));
        st.maint.filter(m => m.vehicleId === v.id && m.estado === "programado").forEach(m => put(m.from, m.to, "rx-b-man", m.desc));
        return `<div class="rx-row"><div class="rx-veh"><b>${esc(v.name)}</b><small>${esc(v.plate)} · ${esc(L().cats[v.cat])}</small></div><div class="rx-track">${bars.join("")}</div></div>`;
      }).join("");
      const nowPos = ((diffDays(start, t) + 0.5) / days) * 100;
      return `<p class="rx-tip">${esc(L().tip)}</p>
        <div class="rx-legend"><span class="rx-b-res"></span>${esc(L().legRes)}<span class="rx-b-con"></span>${esc(L().legCon)}<span class="rx-b-man"></span>${esc(L().legMan)}</div>
        <div class="rx-cal"><div class="rx-row rx-headrow"><div class="rx-veh"></div><div class="rx-track rx-days">${head}</div></div>${rows}
        <div class="rx-nowline" style="--x:${nowPos.toFixed(2)}"></div></div>`;
    }

    function quoteBox(q) {
      return `<dl class="rx-q"><dt>${q.days} ${esc(L().days)} × ${esc(money(q.rate + q.accDay))}</dt><dd>${esc(money(q.base))}</dd>
        ${q.discount ? `<dt>${esc(L().discount)} ${esc(q.promo)}</dt><dd>−${esc(money(q.discount))}</dd>` : ""}
        <dt>${esc(L().tax)}</dt><dd>${esc(money(q.tax))}</dd><dt class="rx-tot">${esc(L().total)}</dt><dd class="rx-tot">${esc(money(q.total))}</dd>
        <dt class="rx-muted">${esc(L().deposit)}</dt><dd class="rx-muted">${esc(money(q.deposit))}</dd></dl>`;
    }

    function viewSearch() {
      const l = L();
      const cats = Object.keys(st.rates).map(c => `<option value="${esc(c)}"${form.cat === c ? " selected" : ""}>${esc(l.cats[c])}</option>`).join("");
      const accs = st.accessories.map(a => `<label class="rx-check"><input type="checkbox" data-acc="${a.id}"${form.acc.includes(a.id) ? " checked" : ""}> ${esc(a[lang()] || a.es)} <small>+${esc(money(a.price))}${esc(l.perDay)}</small></label>`).join("");
      const clients = role === "cliente" ? `<p class="rx-muted">${esc(l.asClient)}</p>` :
        `<label>${esc(l.client)}<select id="rx-client">${st.clients.map(c => `<option value="${c.id}"${form.client === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`;
      let res = "";
      if (form.to <= form.from) res = `<p class="rx-err">${esc(l.badDates)}</p>`;
      else {
        const list = search(st, form.from, form.to, form.cat, form.trans).filter(v => form.acc.every(a => accessoryFree(st, a, form.from, form.to) > 0));
        const card = v => { const q = quote(st, v.id, form.from, form.to, form.promo, form.acc);
          return `<article class="rx-card"><div><b>${esc(v.name)}</b><small>${esc(l.cats[v.cat])} · ${esc(l.trans[v.trans])} · ${v.seats} ${lang() === "es" ? "asientos" : "seats"} · ${esc(money(q.rate))}${esc(l.perDay)}</small></div>${quoteBox(q)}<button class="rx-btn rx-pri" data-book="${v.id}">${esc(l.reserve)}</button></article>`; };
        if (list.length) res = `<p class="rx-muted">${list.length} ${esc(l.results)}</p><div class="rx-grid">${list.map(card).join("")}</div>`;
        else {
          const alt = search(st, form.from, form.to, "", "").slice(0, 3);
          res = `<p class="rx-err">${esc(l.none)}</p>${alt.length ? `<p class="rx-muted">${esc(l.alt)}</p><div class="rx-grid">${alt.map(card).join("")}</div>` : ""}`;
        }
      }
      return `<form class="rx-form" id="rx-search">
        <label>${esc(l.from)}<input type="date" id="rx-from" value="${form.from}" min="${todayISO()}"></label>
        <label>${esc(l.to)}<input type="date" id="rx-to" value="${form.to}" min="${addDays(todayISO(), 1)}"></label>
        <label>${esc(l.cat)}<select id="rx-cat"><option value="">${esc(l.anyCat)}</option>${cats}</select></label>
        <label>${esc(l.tr)}<select id="rx-trans"><option value="">${esc(l.any)}</option><option value="Manual"${form.trans === "Manual" ? " selected" : ""}>${esc(l.trans.Manual)}</option><option value="Automática"${form.trans === "Automática" ? " selected" : ""}>${esc(l.trans["Automática"])}</option></select></label>
        <label>${esc(l.promo)}<input id="rx-promo" value="${esc(form.promo)}" placeholder="VERANO10" autocomplete="off"></label>
        ${clients}
        <fieldset class="rx-accs"><legend>${esc(l.acc)}</legend>${accs}</fieldset>
      </form>${res}`;
    }

    function bookingRows(list, mine) {
      const l = L();
      if (!list.length) return `<p class="rx-muted">${esc(mine ? l.noMine : l.noRes)}</p>`;
      return `<div class="rx-table"><table><thead><tr><th>${esc(l.code)}</th><th>${esc(l.client)}</th><th>${esc(l.vehicle)}</th><th>${esc(l.dates)}</th><th>${esc(l.total)}</th><th>${esc(l.state)}</th><th>${esc(l.actions)}</th></tr></thead><tbody>
        ${list.map(b => `<tr><td>${esc(b.id)}</td><td>${esc(cName(b.clientId))}</td><td>${esc(vName(b.vehicleId))}</td><td class="rx-nw">${esc(fmt(b.from))} – ${esc(fmt(b.to))}</td><td class="rx-num">${esc(money(b.total))}</td><td>${chip(b.estado)}</td>
        <td class="rx-acts">${b.estado === "reservada" ? `${mine ? "" : `<button class="rx-btn rx-pri" data-contract="${b.id}">${esc(l.contract)}</button>`}<button class="rx-btn" data-edit="${b.id}">${esc(l.edit)}</button><button class="rx-btn rx-dan" data-cancel="${b.id}">${esc(l.cancel)}</button>` : ""}</td></tr>`).join("")}
        </tbody></table></div>`;
    }

    function viewBookings(mine) {
      const list = st.bookings.filter(b => (mine ? b.clientId === "C1" : true) && b.estado !== "activo").sort((a, b) => (a.estado === "reservada" ? -1 : 1) - (b.estado === "reservada" ? -1 : 1) || a.from.localeCompare(b.from));
      return (mine ? `<p class="rx-muted">${esc(L().mine)}</p>` : "") + bookingRows(list, mine);
    }

    function viewContracts() {
      const l = L(), list = st.bookings.filter(b => b.estado === "activo");
      if (!list.length) return `<p class="rx-muted">${esc(l.noActive)}</p>`;
      return `<div class="rx-grid">${list.map(b => { const v = st.vehicles.find(x => x.id === b.vehicleId);
        return `<article class="rx-card"><div><b>${esc(b.id)} · ${esc(v.name)}</b><small>${esc(cName(b.clientId))} · ${esc(fmt(b.from))} – ${esc(fmt(b.to))}</small></div>
        <p class="rx-muted">${esc(l.kmStart)}: ${(b.km0 || v.km).toLocaleString()} · ${esc(money(b.total))}</p>
        <div class="rx-acts"><button class="rx-btn rx-pri" data-return="${b.id}">${esc(l.ret)}</button><button class="rx-btn" data-extend="${b.id}">${esc(l.extend)}</button></div></article>`; }).join("")}</div>`;
    }

    function viewClients() {
      const l = L();
      return `<form class="rx-form" id="rx-newclient"><label>${esc(l.name)}<input name="name" required></label><label>${esc(l.doc)}<input name="doc" required inputmode="numeric"></label>
        <label>${esc(l.phone)}<input name="phone"></label><label>${esc(l.licDate)}<input type="date" name="lic" required></label><button class="rx-btn rx-pri">${esc(l.newClient)}</button></form>
        <div class="rx-table"><table><thead><tr><th>${esc(l.name)}</th><th>${esc(l.doc)}</th><th>${esc(l.phone)}</th><th>${esc(l.licDate)}</th><th></th></tr></thead><tbody>
        ${st.clients.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.doc)}</td><td class="rx-nw">${esc(c.phone)}</td><td class="rx-nw">${esc(fmt(c.licVence))}</td><td>${licenseOk(c) ? `<span class="rx-chip rx-disponible">${esc(l.licOk)}</span>` : `<span class="rx-chip rx-cancelada">${esc(l.licExp)}</span>`}</td></tr>`).join("")}
        </tbody></table></div>`;
    }

    function viewFleet() {
      const l = L();
      const opts = st.vehicles.map(v => `<option value="${v.id}">${esc(v.name)} (${esc(v.plate)})</option>`).join("");
      const sched = st.maint.filter(m => m.estado === "programado");
      return `<form class="rx-form" id="rx-maint"><label>${esc(l.vehicle)}<select name="v">${opts}</select></label>
        <label>${esc(l.from)}<input type="date" name="from" value="${addDays(todayISO(), 1)}"></label><label>${esc(l.to)}<input type="date" name="to" value="${addDays(todayISO(), 2)}"></label>
        <label>${esc(l.type)}<select name="tipo"><option value="preventivo">${esc(l.prev)}</option><option value="correctivo">${esc(l.corr)}</option></select></label>
        <label class="rx-wide">${esc(l.desc)}<input name="desc" value="${lang() === "es" ? "Revisión general" : "General check"}"></label><button class="rx-btn rx-pri">${esc(l.schedule)}</button></form>
        ${sched.length ? `<div class="rx-list">${sched.map(m => `<div class="rx-li"><span>${chip("mantenimiento")} <b>${esc(vName(m.vehicleId))}</b> · ${esc(fmt(m.from))} – ${esc(fmt(m.to))} · ${esc(m.desc)}</span><button class="rx-btn" data-finish="${m.id}">${esc(l.finish)}</button></div>`).join("")}</div>` : ""}
        <div class="rx-grid rx-fleet">${st.vehicles.map(v => `<article class="rx-card"><div><b>${esc(v.name)}</b><small>${esc(v.plate)} · ${esc(l.cats[v.cat])} · ${v.km.toLocaleString()} km</small></div>${chip(statusToday(st, v.id))}</article>`).join("")}</div>`;
    }

    function viewRates() {
      const l = L();
      return `<form class="rx-form" id="rx-rates">${Object.keys(st.rates).map(c => `<label>${esc(l.cats[c])} · ${esc(l.rate)}<input type="number" min="50" step="10" name="${esc(c)}" value="${st.rates[c]}"></label>`).join("")}
        <fieldset class="rx-accs"><legend>${esc(l.promo)}</legend>${st.promos.map(p => `<label class="rx-check"><input type="checkbox" data-promo="${esc(p.code)}"${p.active ? " checked" : ""}> <b>${esc(p.code)}</b> −${p.pct}% <small>${esc(l.active)}</small></label>`).join("")}</fieldset>
        <button class="rx-btn rx-pri">${esc(l.save)}</button></form>`;
    }

    function viewReports() {
      const l = L(), t = todayISO();
      const busy = st.vehicles.filter(v => statusToday(st, v.id) !== "disponible").length;
      const since = addDays(t, -30);
      const rev = st.bookings.filter(b => ["activo", "cerrado"].includes(b.estado) && b.from >= since).reduce((s, b) => s + b.total, 0);
      const pend = st.bookings.filter(b => b.estado === "reservada").length;
      const canc = st.bookings.filter(b => b.estado === "cancelada").length;
      const end = addDays(t, 14);
      const cats = Object.keys(st.rates).map(c => {
        const vs = st.vehicles.filter(v => v.cat === c);
        let used = 0;
        for (const v of vs) for (const b of st.bookings.filter(b => b.vehicleId === v.id && ACTIVE.includes(b.estado))) {
          const a = b.from > t ? b.from : t, z = b.to < end ? b.to : end; if (z > a) used += diffDays(a, z);
        }
        return { c, pct: vs.length ? Math.round((used / (vs.length * 14)) * 100) : 0 };
      });
      const kpi = (k, v) => `<div class="rx-kpi"><small>${esc(k)}</small><b>${esc(v)}</b></div>`;
      return `<div class="rx-kpis">${kpi(l.occ, `${Math.round((busy / st.vehicles.length) * 100)}%`)}${kpi(l.rev, money(rev))}${kpi(l.resAct, pend)}${kpi(l.canc, canc)}</div>
        <h4 class="rx-h4">${esc(l.util)}</h4><div class="rx-bars">${cats.map(x => `<div class="rx-brow"><span>${esc(l.cats[x.c])}</span><div class="rx-bt"><i style="width:${x.pct}%"></i></div><b>${x.pct}%</b></div>`).join("")}</div>
        <button class="rx-btn" id="rx-csv">${esc(l.copy)}</button>`;
    }

    function modalHtml() {
      if (!modal) return "";
      const l = L(), b = st.bookings.find(x => x.id === modal.id);
      let body = "";
      if (modal.kind === "contract") {
        const c = st.clients.find(x => x.id === b.clientId), v = st.vehicles.find(x => x.id === b.vehicleId);
        const ok = licenseOk(c);
        body = `<h4>${esc(l.contract)} · ${esc(b.id)}</h4><p>${esc(c.name)} · ${esc(v.name)} · ${esc(fmt(b.from))} – ${esc(fmt(b.to))}</p>
          ${ok ? `<p>${chip("disponible").replace(esc(l.st.disponible), esc(l.licOk))}</p>
          <fieldset class="rx-accs"><legend>${esc(l.checklist)}</legend><label>${esc(l.kmStart)}<input type="number" id="rx-km0" value="${v.km}"></label>
          <label>${esc(l.fuel)}<select id="rx-fuel0"><option>4/4</option><option>3/4</option><option>1/2</option></select></label>
          <label class="rx-check"><input type="checkbox" checked> ${lang() === "es" ? "Llanta de auxilio, gata y extintor" : "Spare tyre, jack and extinguisher"}</label></fieldset>
          <div class="rx-acts"><button class="rx-btn rx-pri" data-do="contract">${esc(l.confirm)}</button><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`
          : `<p class="rx-err">${esc(l.licBad)}</p><div class="rx-acts"><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`}`;
      } else if (modal.kind === "cancel") {
        body = `<h4>${esc(l.cancel)} · ${esc(b.id)}</h4><label>${esc(l.motive)}<input id="rx-motive" value="${lang() === "es" ? "El cliente cambió de planes" : "Customer changed plans"}"></label>
          <div class="rx-acts"><button class="rx-btn rx-dan" data-do="cancel">${esc(l.confirm)}</button><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`;
      } else if (modal.kind === "edit") {
        body = `<h4>${esc(l.edit)} · ${esc(b.id)}</h4><div class="rx-form"><label>${esc(l.from)}<input type="date" id="rx-ef" value="${b.from}"></label><label>${esc(l.to)}<input type="date" id="rx-et" value="${b.to}"></label></div>
          <div class="rx-acts"><button class="rx-btn rx-pri" data-do="edit">${esc(l.save)}</button><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`;
      } else if (modal.kind === "return") {
        const v = st.vehicles.find(x => x.id === b.vehicleId);
        body = `<h4>${esc(l.ret)} · ${esc(b.id)}</h4><div class="rx-form"><label>${esc(l.kmEnd)}<input type="number" id="rx-km1" value="${(b.km0 || v.km) + 420}"></label>
          <label>${esc(l.fuel)}<select id="rx-fuel1"><option>4/4</option><option>3/4</option><option>1/2</option><option>1/4</option></select></label>
          <label class="rx-check rx-wide"><input type="checkbox" id="rx-dmg"> ${esc(l.damage)}</label><label class="rx-wide">${esc(l.notes)}<input id="rx-notes"></label></div>
          <div class="rx-acts"><button class="rx-btn rx-pri" data-do="return">${esc(l.confirm)}</button><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`;
      } else if (modal.kind === "extend") {
        body = `<h4>${esc(l.extend)} · ${esc(b.id)}</h4><label>${esc(l.extDays)}<input type="number" id="rx-ext" value="2" min="1" max="30"></label>
          <div class="rx-acts"><button class="rx-btn rx-pri" data-do="extend">${esc(l.confirm)}</button><button class="rx-btn" data-do="close">${esc(l.back)}</button></div>`;
      }
      return `<div class="rx-modal" role="dialog" aria-modal="true"><div class="rx-mbox">${body}</div></div>`;
    }

    function render() {
      const l = L();
      if (!NAV[role].includes(view)) view = NAV[role][0];
      const views = { calendario: viewCalendar, disponibilidad: viewSearch, reservas: () => viewBookings(false), mis: () => viewBookings(true), contratos: viewContracts, clientes: viewClients, flota: viewFleet, tarifas: viewRates, reportes: viewReports };
      const focusId = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : null;
      el.innerHTML = `<div class="rx">
        <div class="rx-top"><div class="rx-dots"><i></i><i></i><i></i></div><b>${esc(l.app)}</b><span class="rx-sample">${esc(l.sample)}</span>
          <label class="rx-role">${esc(l.role)}<select id="rx-role">${Object.keys(NAV).map(r => `<option value="${r}"${r === role ? " selected" : ""}>${esc(l.roles[r])}</option>`).join("")}</select></label></div>
        <div class="rx-body"><nav class="rx-nav">${NAV[role].map(k => `<button class="rx-nb${k === view ? " rx-on" : ""}" data-view="${k}">${esc(l.views[k])}</button>`).join("")}
          <div class="rx-log"><small>${esc(l.activity)}</small>${st.log.map(x => `<p><time>${esc(x.t)}</time> ${esc(x.msg)}</p>`).join("") || "<p>—</p>"}</div>
          <button class="rx-reset" id="rx-reset">${esc(l.reset)}</button></nav>
        <section class="rx-main"><h3>${esc(l.views[view])}</h3>${flash ? `<p class="rx-flash rx-${flash.kind}">${esc(flash.text)}</p>` : ""}${views[view]()}</section></div>${modalHtml()}</div>`;
      flash = null;
      if (focusId) { const f = el.querySelector("#" + focusId); if (f) { f.focus(); if (f.type === "text" || f.tagName === "INPUT" && !f.type) { try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* ok */ } } } }
    }

    el.addEventListener("change", e => {
      const t = e.target;
      if (t.id === "rx-role") { role = t.value; view = NAV[role][0]; render(); return; }
      if (t.id === "rx-from") { form.from = t.value; if (form.to <= form.from) form.to = addDays(form.from, 1); }
      else if (t.id === "rx-to") form.to = t.value;
      else if (t.id === "rx-cat") form.cat = t.value;
      else if (t.id === "rx-trans") form.trans = t.value;
      else if (t.id === "rx-client") form.client = t.value;
      else if (t.dataset.acc) form.acc = t.checked ? [...form.acc, t.dataset.acc] : form.acc.filter(a => a !== t.dataset.acc);
      else return;
      render();
    });
    el.addEventListener("input", e => {
      if (e.target.id === "rx-promo") { form.promo = e.target.value; clearTimeout(el._pt); el._pt = setTimeout(render, 350); }
    });
    el.addEventListener("submit", e => {
      e.preventDefault();
      const l = L(), f = e.target, d = Object.fromEntries(new FormData(f));
      if (f.id === "rx-newclient") {
        if (st.clients.some(c => c.doc === d.doc.trim())) say("err", l.dup);
        else { const id = "C" + (st.clients.length + 1); st.clients.push({ id, name: d.name.trim(), doc: d.doc.trim(), phone: d.phone.trim(), licVence: d.lic }); log(`${l.added}: ${d.name.trim()}`); say("ok", l.added); }
      } else if (f.id === "rx-maint") {
        if (d.to <= d.from) say("err", l.badDates);
        else if (!isFree(st, d.v, d.from, d.to)) say("err", l.conflict);
        else { const id = nextId("MAN"); st.maint.push({ id, vehicleId: d.v, from: d.from, to: d.to, estado: "programado", tipo: d.tipo, desc: d.desc }); log(`${l.scheduled}: ${vName(d.v)}`); say("ok", `${l.scheduled}: ${vName(d.v)}`); }
      } else if (f.id === "rx-rates") {
        Object.keys(st.rates).forEach(c => { const n = Number(d[c]); if (n > 0) st.rates[c] = n; });
        f.querySelectorAll("[data-promo]").forEach(i => { const p = st.promos.find(x => x.code === i.dataset.promo); if (p) p.active = i.checked; });
        log(l.saved); say("ok", l.saved);
      } else return;
      save(); render();
    });
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || !el.contains(b)) return;
      const l = L(), ds = b.dataset;
      if (ds.view) { view = ds.view; render(); return; }
      if (b.id === "rx-reset") { st = seed(); modal = null; save(); say("ok", l.reset); render(); return; }
      if (b.id === "rx-csv") {
        const csv = ["codigo,cliente,vehiculo,retiro,devolucion,estado,total_bs", ...st.bookings.map(x => [x.id, cName(x.clientId), vName(x.vehicleId), x.from, x.to, x.estado, x.total].map(s => `"${String(s).replace(/"/g, '""')}"`).join(","))].join("\n");
        Promise.resolve(navigator.clipboard && navigator.clipboard.writeText(csv)).then(() => { b.textContent = l.copied; }).catch(() => { b.textContent = "—"; });
        return;
      }
      if (ds.book) {
        const clientId = role === "cliente" ? "C1" : form.client;
        if (!isFree(st, ds.book, form.from, form.to)) { say("err", l.none); render(); return; }
        const q = quote(st, ds.book, form.from, form.to, form.promo, form.acc);
        const id = nextId("RES");
        st.bookings.push({ id, vehicleId: ds.book, clientId, from: form.from, to: form.to, estado: "reservada", total: q.total, acc: [...form.acc], promo: q.promo });
        log(`${l.reserved}: ${id} · ${vName(ds.book)}`); say("ok", `${l.reserved}: ${id} · ${vName(ds.book)} · ${money(q.total)}`);
        view = role === "cliente" ? "mis" : "reservas"; save(); render(); return;
      }
      if (ds.contract) { modal = { kind: "contract", id: ds.contract }; render(); return; }
      if (ds.cancel) { modal = { kind: "cancel", id: ds.cancel }; render(); return; }
      if (ds.edit) { modal = { kind: "edit", id: ds.edit }; render(); return; }
      if (ds.return) { modal = { kind: "return", id: ds.return }; render(); return; }
      if (ds.extend) { modal = { kind: "extend", id: ds.extend }; render(); return; }
      if (ds.finish) { const m = st.maint.find(x => x.id === ds.finish); m.estado = "finalizado"; log(`${l.finish}: ${vName(m.vehicleId)}`); save(); render(); return; }
      if (ds.do) {
        const bk = modal && st.bookings.find(x => x.id === modal.id);
        if (ds.do === "contract") {
          bk.estado = "activo"; bk.km0 = Number(el.querySelector("#rx-km0").value) || 0;
          log(`${l.contract}: ${bk.id}`); say("ok", `${l.contract}: ${bk.id} · ${vName(bk.vehicleId)} → ${l.st.uso}`); view = "contratos";
        } else if (ds.do === "cancel") {
          bk.estado = "cancelada"; bk.motivo = el.querySelector("#rx-motive").value; bk.total = 0; log(`${l.st.cancelada}: ${bk.id}`); say("ok", `${l.st.cancelada}: ${bk.id}`);
        } else if (ds.do === "edit") {
          const nf = el.querySelector("#rx-ef").value, nt = el.querySelector("#rx-et").value;
          if (nt <= nf) { say("err", l.badDates); modal = null; render(); return; }
          if (!isFree(st, bk.vehicleId, nf, nt, bk.id)) { say("err", l.extNo); modal = null; render(); return; }
          bk.from = nf; bk.to = nt; bk.total = quote(st, bk.vehicleId, nf, nt, bk.promo, bk.acc).total; log(`${l.edit}: ${bk.id}`); say("ok", `${l.saved}: ${bk.id}`);
        } else if (ds.do === "return") {
          const v = st.vehicles.find(x => x.id === bk.vehicleId), dmg = el.querySelector("#rx-dmg").checked;
          v.km = Math.max(v.km, Number(el.querySelector("#rx-km1").value) || v.km);
          bk.estado = "cerrado"; if (bk.to > todayISO()) bk.to = todayISO() > bk.from ? todayISO() : addDays(bk.from, 1);
          if (dmg) { const id = nextId("MAN"); st.maint.push({ id, vehicleId: v.id, from: todayISO(), to: addDays(todayISO(), 2), estado: "programado", tipo: "correctivo", desc: el.querySelector("#rx-notes").value || l.damage }); }
          log(`${l.retDone}: ${bk.id}`); say("ok", `${l.retDone}: ${v.name} ${dmg ? l.toMaint : l.free}`);
        } else if (ds.do === "extend") {
          const n = Math.max(1, Number(el.querySelector("#rx-ext").value) || 1), nt = addDays(bk.to, n);
          if (!isFree(st, bk.vehicleId, bk.to, nt, bk.id)) say("err", l.extNo);
          else { bk.to = nt; bk.total += quote(st, bk.vehicleId, bk.from, addDays(bk.from, n), null, bk.acc).total; log(`${l.extOk}: ${bk.id} +${n}`); say("ok", `${l.extOk}: ${bk.id} → ${fmt(nt)}`); }
        }
        modal = null; save(); render();
      }
    });
    el.addEventListener("keydown", e => { if (e.key === "Escape" && modal) { modal = null; render(); } });
    render();
    return { render };
  }

  root.RentalApp = { mount, logic };
})(typeof window !== "undefined" ? window : globalThis);
