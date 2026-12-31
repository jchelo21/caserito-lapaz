import { moneySum } from "./money.js";
// Reglas de v0.2.0 «Reto real». Sin DOM: también las usa la simulación en Node.
import { DAYS, PRODUCTS, MAP_NODES, getRouteOptions } from "./data.js";
import { rollTripEvent, walkingTime, weatherInfo, seeded } from "./events.js";

export const RULES = {
  dayStart: 8 * 60 + 30,
  close: 20 * 60,
  dailyCost: 25,
  target: 540,
  winRep: 2.0,
  loseRep: 1.5,
  lateGrace: 30,
  offerLife: 90,
  ghostLife: 45,
  urgentLife: 40,
  windowLen: 45,
  urgentWindowLen: 35,
  onTimeRep: 0.1,
  lateCancelRep: -0.5,
  missedRep: -0.4,
  repFloor: 0.5,
};

export const STOCK_VALUE = { ufo: 33, espada: 21, mascara: 50, cubo: 13 };

const hm = (h, m = 0) => h * 60 + m;

// appearAt: minuto en que llega el mensaje. win: [inicio, fin] de la ventana de entrega.
// Los pedidos urgentes pagan más y tienen ventana corta.
export const SCHEDULE = [
  [
    { id: "d1_rosa", client: "Doña Rosa", emoji: "🧣", archetype: "caserita", archetypeLabel: "Caserita regateadora", productId: "ufo", location: "camacho", price: 60, appearAt: hm(8, 30), win: [hm(9, 30), hm(10, 15)], chatMsg: "¡Buen día joven! Quiero un Balón UFO LED para mi nieto. ¿Me lo traes al Mercado Camacho entre las 9:30 y las 10:15? ¿Rebajita pues?" },
    { id: "d1_kevin", client: "Kevin M.", emoji: "👻", archetype: "fantasma", archetypeLabel: "El fantasma", productId: "cubo", location: "correos", price: 25, appearAt: hm(8, 30), win: [hm(10, 0), hm(10, 45)], needsQuickConfirm: true, chatMsg: "¿Sigue disponible el Cubo Mineral? 👀 (si no respondes pronto desaparece)" },
    { id: "d1_andrea", client: "Andrea P.", emoji: "⚡", archetype: "normal", archetypeLabel: "Pedido urgente", productId: "ufo", location: "estacion_central", price: 75, urgent: true, appearAt: hm(9, 15), win: [hm(9, 45), hm(10, 20)], chatMsg: "¡Urgente! ¿Puedes en 30 min? Necesito un Balón UFO LED en Estación Central, es para un cumpleaños 🎂 Pago Bs 75." },
    { id: "d1_carlos", client: "Don Carlos", emoji: "💵", archetype: "billete200", archetypeLabel: "Billete de 200", productId: "espada", location: "estacion_central", price: 40, appearAt: hm(10, 45), win: [hm(12, 0), hm(12, 45)], chatMsg: "Hola casero, apártame la Espada Minecraft. Te espero en Estación Central entre las 12:00 y las 12:45. Solo tengo billete de 200, por si acaso." },
    { id: "d1_marco", client: "Marco T.", emoji: "🎧", archetype: "normal", archetypeLabel: "Cliente puntual", productId: "ufo", location: "san_miguel", price: 60, appearAt: hm(12, 30), win: [hm(14, 0), hm(14, 45)], chatMsg: "Buenas, quiero un Balón UFO LED en San Miguel entre las 14:00 y las 14:45." },
  ],
  [
    { id: "d2_valeria", client: "Valeria S.", emoji: "🎧", archetype: "normal", archetypeLabel: "Cliente puntual", productId: "ufo", location: "san_miguel", price: 60, appearAt: hm(8, 30), win: [hm(10, 0), hm(10, 45)], chatMsg: "¡Hola! Necesito un Balón UFO LED en San Miguel entre las 10:00 y las 10:45. Con el teleférico verde llegas volando." },
    { id: "d2_lucho", client: "Tío Lucho", emoji: "📍", archetype: "cambia_lugar", archetypeLabel: "Cambia ubicación", productId: "mascara", location: "camacho", newLocation: "correos", price: 100, appearAt: hm(8, 30), win: [hm(11, 0), hm(11, 45)], chatMsg: "Casero, quiero la Máscara LED, paga bien. Te espero en Mercado Camacho entre las 11:00 y las 11:45.", changeMsg: "¡Uy casero! Me moví por el bloqueo: mejor nos vemos en Correos 😊, ¿sí?" },
    { id: "d2_diego", client: "Diego R.", emoji: "⚡", archetype: "normal", archetypeLabel: "Pedido urgente", productId: "cubo", location: "correos", price: 35, urgent: true, appearAt: hm(9, 30), win: [hm(10, 15), hm(10, 50)], chatMsg: "¿Puedes en 30 min? Un Cubo Mineral en Correos, pago Bs 35. ¡Es para hoy sí o sí!" },
    { id: "d2_sofia", client: "Sofía R.", emoji: "⏰", archetype: "atrasado", archetypeLabel: "El atrasado", productId: "ufo", location: "estacion_central", price: 60, appearAt: hm(11, 30), win: [hm(13, 0), hm(13, 45)], chatMsg: "Holaa, quiero un Balón UFO LED en Estación Central entre la 1 y la 1:45. Te prometo que llego puntual..." },
    { id: "d2_elena", client: "Elena V.", emoji: "🛍️", archetype: "caserita", archetypeLabel: "Caserita regateadora", productId: "espada", location: "camacho", price: 40, appearAt: hm(13, 30), win: [hm(15, 0), hm(15, 45)], chatMsg: "Joven, ¿me vendes la Espada Minecraft? Estoy en el Mercado Camacho de 15:00 a 15:45. Rebájame pues." },
  ],
  [
    { id: "d3_mateo", client: "Mateo G.", emoji: "🎒", archetype: "caserita", archetypeLabel: "Caserito negociador", productId: "ufo", location: "san_miguel", price: 60, appearAt: hm(8, 30), win: [hm(10, 0), hm(10, 45)], chatMsg: "¡Buenas! Me recomendaron tus Balones UFO LED. ¿Me traes uno a San Miguel entre las 10:00 y las 10:45?" },
    { id: "d3_patricia", client: "Sra. Patricia", emoji: "💵", archetype: "billete200", archetypeLabel: "Billete de 200", productId: "espada", location: "correos", price: 40, appearAt: hm(8, 30), win: [hm(10, 30), hm(11, 15)], chatMsg: "Joven, una Espada Minecraft para entregar en Correos entre las 10:30 y las 11:15. Pago con billete de 200." },
    { id: "d3_lucia", client: "Lucía M.", emoji: "⚡", archetype: "normal", archetypeLabel: "Pedido urgente", productId: "mascara", location: "estacion_central", price: 120, urgent: true, appearAt: hm(9, 45), win: [hm(10, 30), hm(11, 5)], chatMsg: "¿Puedes en 30 min? Necesito la Máscara LED en Estación Central para una fiesta. ¡Pago Bs 120!" },
    { id: "d3_raul", client: "Raúl C.", emoji: "🧊", archetype: "normal", archetypeLabel: "Cliente puntual", productId: "cubo", location: "camacho", price: 25, appearAt: hm(11, 0), win: [hm(12, 30), hm(13, 15)], chatMsg: "Hola, un Cubo Mineral para el Mercado Camacho entre las 12:30 y las 13:15." },
    { id: "d3_carmen", client: "Doña Carmen", emoji: "🧣", archetype: "normal", archetypeLabel: "Cliente puntual", productId: "ufo", location: "correos", price: 60, appearAt: hm(13, 0), win: [hm(14, 30), hm(15, 15)], chatMsg: "Casero, un Balón UFO LED en Correos entre las 14:30 y las 15:15, por favor." },
  ],
];

export function offerLife(def) {
  if (def.needsQuickConfirm) return RULES.ghostLife;
  if (def.urgent) return RULES.urgentLife;
  return RULES.offerLife;
}

export function makeOrder(def) {
  return {
    ...def,
    qty: 1,
    status: "scheduled", // scheduled | incoming | accepted | delivered | declined | expired | cancelled | missed
    confirmedFast: !def.needsQuickConfirm,
    locationChanged: false,
    windowStart: def.win[0],
    windowEnd: def.win[1],
    expiresAt: def.appearAt + offerLife(def),
  };
}

export function startDayOrders(dayIndex) {
  return (SCHEDULE[dayIndex] || []).map(makeOrder);
}

// Paquetería: las compras se juntan en una sola encomienda en Correos.
// Cada compra conserva su hora de llegada; juntar compras no retrasa lo anterior.
export const PARCEL = { location: "correos", shippingMins: 60, pickupMins: 20 };
export const GONZA_MESSAGES = [
  "«Ya lo mandé a Correos, casero. No te olvides tu carnet, que ahí la cola avanza más lento que minibús en Ceja.»",
  "«Te lo envié a la paquetería de Correos. En una horita nomás llega, hora boliviana exacta… bueno, casi.»",
  "«Listo, joven, empacadito y con doble cinta. Lo recoges en Correos; llévate paciencia para la fila.»",
];

export function absTime(state) {
  return state.dayIndex * 1440 + state.clockMin;
}

export function shipmentReady(state, sh) {
  return absTime(state) >= sh.readyAt;
}

export function parcelItems(state, onlyReady = false) {
  const out = {};
  for (const sh of state.parcel?.shipments || []) {
    if (onlyReady && !shipmentReady(state, sh)) continue;
    for (const [k, n] of Object.entries(sh.items)) out[k] = (out[k] || 0) + n;
  }
  return out;
}

export function shipPurchase(state, id) {
  const items = id === "pack" ? { ufo: 1, espada: 1, cubo: 1 } : { [id]: 1 };
  if (!state.parcel) state.parcel = { location: PARCEL.location, shipments: [] };
  const readyAt = absTime(state) + PARCEL.shippingMins;
  const same = state.parcel.shipments.find((sh) => sh.readyAt === readyAt);
  if (same) {
    for (const [k, n] of Object.entries(items)) same.items[k] = (same.items[k] || 0) + n;
  } else {
    state.parcel.shipments.push({ readyAt, items, notified: false });
  }
  const idx = (state.parcelCount || 0);
  state.parcelCount = idx + 1;
  state.parcel.message = GONZA_MESSAGES[idx % GONZA_MESSAGES.length];
  return state.parcel;
}

export function pickupParcel(state) {
  if (!state.parcel || state.location !== PARCEL.location) return null;
  if (state.clockMin >= RULES.close) return null;
  const items = parcelItems(state, true);
  if (!Object.keys(items).length) return null;
  state.clockMin += PARCEL.pickupMins;
  for (const [k, n] of Object.entries(items)) state.inventory[k] = (state.inventory[k] || 0) + n;
  state.parcel.shipments = state.parcel.shipments.filter((sh) => !shipmentReadyAtPickup(sh, absTime(state) - PARCEL.pickupMins));
  if (!state.parcel.shipments.length) state.parcel = null;
  return { items, notes: refreshOrders(state) };
}

function shipmentReadyAtPickup(sh, t) {
  return t >= sh.readyAt;
}

export function netWorth(state) {
  const vals = [state.money];
  for (const [k, n] of Object.entries(state.inventory)) vals.push((STOCK_VALUE[k] || 0) * n);
  // La mercadería ya pagada sigue siendo tuya aunque esté en la paquetería.
  for (const [k, n] of Object.entries(parcelItems(state))) vals.push((STOCK_VALUE[k] || 0) * n);
  return moneySum(...vals);
}

export function adjustRep(state, delta) {
  state.reputation = Math.max(RULES.repFloor, Math.min(5, Math.round((state.reputation + delta) * 10) / 10));
}

// Revela pedidos cuyo momento llegó y vence ofertas sin responder. Devuelve avisos.
export function refreshOrders(state) {
  const notes = [];
  for (const o of state.orders) {
    if (o.status === "scheduled" && state.clockMin >= o.appearAt) {
      o.status = "incoming";
      notes.push({ type: "new", order: o });
    }
  }
  let fresh = [];
  for (const sh of state.parcel?.shipments || []) {
    if (!sh.notified && shipmentReady(state, sh)) {
      sh.notified = true;
      fresh.push(sh);
    }
  }
  if (fresh.length) notes.push({ type: "parcel" });
  for (const o of state.orders) {
    if (o.status === "incoming" && state.clockMin >= o.expiresAt) {
      o.status = "expired";
      o.finishedAt = o.expiresAt;
      notes.push({ type: "expired", order: o });
    }
  }
  return notes;
}

export function windowStatus(order, clock) {
  if (clock < order.windowStart) return "early";
  if (clock <= order.windowEnd) return "ontime";
  if (clock <= order.windowEnd + RULES.lateGrace) return "late";
  return "verylate";
}

export function routesFrom(state, destId) {
  const bloqueo = !!DAYS[state.dayIndex]?.bloqueo;
  const w = weatherInfo(state);
  const opts = getRouteOptions(state.location, destId, bloqueo, w.id);
  for (const opt of opts) {
    if (opt.mode === "caminar") {
      const walk = walkingTime(state, opt.baseMins);
      opt.mins = walk.mins;
      opt.hail = walk.hail;
      if (opt.hail && w.id !== "granizada") opt.risk = "Clima: comienza la granizada en el camino";
    }
  }
  return opts;
}

// Aplica un viaje ya resuelto (mins base + eventos). Devuelve detalle.
export function applyTrip(state, destId, mode, bumps = 0, forcedEvent = undefined) {
  const route = routesFrom(state, destId).find((o) => o.mode === mode);
  if (!route || !route.available || state.money < route.cost) return null;
  state.money = moneySum(state.money, -route.cost);
  state.dayStats.fares = moneySum(state.dayStats.fares, route.cost);
  state.totalStats.fares = moneySum(state.totalStats.fares, route.cost);
  const ev = forcedEvent !== undefined ? forcedEvent : rollTripEvent(state, mode);
  const hailWalk = mode === "caminar" && route.hail;
  const event = ev || (hailWalk ? { type: "granizada", extraMins: 0, baseMins: route.baseMins } : null);
  const bumpMins = Math.min(bumps * 3, 15);
  state.clockMin += route.mins + bumpMins + (ev ? ev.extraMins : 0);
  state.tripCount = (state.tripCount || 0) + 1;
  const prevTransport = state.lastTransport;
  state.location = destId;
  state.lastTripHailWalk = hailWalk;
  let combo = false;
  if (prevTransport === "teleferico" && mode === "caminar") {
    combo = true;
    state.money = moneySum(state.money, 3);
    state.dayStats.tips = moneySum(state.dayStats.tips, 3);
    state.totalStats.tips = moneySum(state.totalStats.tips, 3);
  }
  state.lastTransport = mode;
  if (event) state.eventCounts[event.type] = (state.eventCounts[event.type] || 0) + 1;
  const notes = refreshOrders(state);
  return { route, event, bumpMins, combo, notes, mins: route.mins };
}

export function waitUntil(state, minute) {
  if (minute > state.clockMin) state.clockMin = minute;
  return refreshOrders(state);
}

// Resultado de entregar ahora (sin aplicar). 
export function deliveryOutcome(state, order) {
  return windowStatus(order, state.clockMin);
}

export function cancelVeryLate(state, order) {
  order.status = "cancelled";
  order.finishedAt = state.clockMin;
  state.dayStats.missed += 1;
  state.totalStats.missed += 1;
  adjustRep(state, RULES.lateCancelRep);
}

export function finishDelivery(state, order, saleAmount, tipAmount, repDelta, arrivedAt) {
  const status = windowStatus(order, arrivedAt);
  const onTime = status === "ontime";
  if (!onTime) tipAmount = 0;
  order.status = "delivered";
  order.finishedAt = state.clockMin;
  order.finalPrice = saleAmount;
  order.onTime = onTime;
  state.inventory[order.productId] = Math.max(0, (state.inventory[order.productId] || 0) - order.qty);
  state.money = moneySum(state.money, saleAmount + tipAmount);
  state.dayStats.sales = moneySum(state.dayStats.sales, saleAmount);
  state.dayStats.tips = moneySum(state.dayStats.tips, tipAmount);
  state.dayStats.deliveries += 1;
  state.totalStats.sales = moneySum(state.totalStats.sales, saleAmount);
  state.totalStats.tips = moneySum(state.totalStats.tips, tipAmount);
  state.totalStats.deliveries += 1;
  if (onTime) {
    state.onTimeCount = (state.onTimeCount || 0) + 1;
    adjustRep(state, repDelta);
  } else {
    adjustRep(state, Math.min(repDelta, 0));
  }
  if (state.lastTripHailWalk && !onTime && arrivedAt > order.windowEnd) adjustRep(state, -0.2);
  return { onTime, status, tipAmount };
}

// Cierre del día: 20:00, pedidos aceptados sin entregar y costos fijos.
export function closeDay(state) {
  const cancelled = [];
  for (const o of state.orders) {
    if (o.status === "accepted") {
      o.status = "missed";
      o.finishedAt = state.clockMin;
      cancelled.push(o);
      adjustRep(state, RULES.missedRep);
    }
    if (o.status === "incoming" || o.status === "scheduled") {
      o.status = "expired";
      o.finishedAt = state.clockMin;
    }
  }
  state.dayStats.missed += cancelled.length;
  state.totalStats.missed += cancelled.length;
  const cost = RULES.dailyCost;
  state.money = moneySum(state.money, -cost);
  state.dayStats.fixed = cost;
  state.totalStats.fixed = moneySum(state.totalStats.fixed || 0, cost);
  state.clockMin = Math.max(state.clockMin, RULES.close);
  return { cancelled, cost };
}

export function evaluateEndOfDay(state) {
  if (state.reputation < RULES.loseRep) return { result: "lose", reason: "reputacion" };
  if (state.dayIndex >= DAYS.length - 1) {
    const nw = netWorth(state);
    if (nw >= RULES.target && state.reputation >= RULES.winRep) return { result: "win", netWorth: nw };
    return { result: "lose", reason: nw < RULES.target ? "meta" : "reputacion", netWorth: nw };
  }
  return { result: "continue" };
}

export function dayClosed(state) {
  return state.clockMin >= RULES.close;
}

export { MAP_NODES, PRODUCTS };
