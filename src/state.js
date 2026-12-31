import { normalizeMoney } from "./money.js";
import { ACHIEVEMENTS } from "./data.js";
import { newSeed } from "./events.js";
import { RULES, startDayOrders, refreshOrders } from "./rules.js";

const STORAGE_KEY = "caserito_lapaz_v01";

export function createInitialState(characterId = "vale") {
  const s = {
    version: 2,
    seed: newSeed(),
    tripCount: 0,
    eventCounts: { trancadera: 0, corte: 0, granizada: 0 },
    travelEvent: null,
    character: characterId,
    screen: "story",
    hubTab: "chats",
    dayIndex: 0,
    clockMin: RULES.dayStart,
    location: "casa",
    money: 150,
    reputation: 3.5,
    inventory: { ufo: 3, espada: 1, mascara: 1, cubo: 1 },
    orders: startDayOrders(0),
    lastTransport: null,
    selectedMapNode: null,
    dayStats: emptyDayStats(),
    totalStats: { sales: 0, tips: 0, fares: 0, restock: 0, deliveries: 0, missed: 0, fixed: 0 },
    achievements: [],
    activeDeliveryId: null,
    pendingTravel: null,
    storySeenDay: -1,
    onTimeCount: 0,
    daySnapshot: null,
    lossReason: null,
    parcel: null,
  };
  refreshOrders(s);
  s.daySnapshot = snapshot(s);
  return s;
}

export function emptyDayStats() {
  return { sales: 0, tips: 0, fares: 0, restock: 0, deliveries: 0, missed: 0, fixed: 0 };
}

export function snapshot(state) {
  const copy = JSON.parse(JSON.stringify({ ...state, daySnapshot: null }));
  copy.pendingTravel = null;
  copy.travelEvent = null;
  if (copy.screen === "travel" || copy.screen === "travelEvent") copy.screen = "hub";
  return copy;
}

export function saveState(state) {
  try {
    normalizeMoney(state);
    const safe = { ...state };
    if (safe.screen === "travel" && !safe.pendingTravel) safe.screen = "hub";
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // ignore storage quota errors
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.character) return null;
    if (parsed.version !== 2) {
      // Las partidas de 0.1.x no tienen ventanas ni pedidos por horario: se empieza de nuevo.
      return null;
    }
    if (!Number.isInteger(parsed.seed)) parsed.seed = newSeed();
    if (!Number.isInteger(parsed.tripCount)) parsed.tripCount = 0;
    parsed.eventCounts = { trancadera: 0, corte: 0, granizada: 0, ...(parsed.eventCounts || {}) };
    if (!parsed.daySnapshot) parsed.daySnapshot = snapshot(parsed);
    if (!parsed.parcel) parsed.parcel = null;
    return normalizeMoney(parsed);
  } catch {
    return null;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function unlockAchievement(state, id, onToast) {
  if (!ACHIEVEMENTS[id] || state.achievements.includes(id)) return false;
  state.achievements.push(id);
  if (onToast) onToast(`🏆 Logro: ${ACHIEVEMENTS[id].title}`, ACHIEVEMENTS[id].desc, "ach");
  return true;
}

export function adjustReputation(state, delta) {
  state.reputation = Math.max(RULES.repFloor, Math.min(5, Math.round((state.reputation + delta) * 10) / 10));
}
