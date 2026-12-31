import { DAYS, ACHIEVEMENTS } from "./data.js";
import { newSeed } from "./events.js";

const STORAGE_KEY = "caserito_lapaz_v01";

export function createInitialState(characterId = "vale") {
  return {
    version: 1,
    seed: newSeed(),
    tripCount: 0,
    eventCounts: { trancadera: 0, corte: 0, granizada: 0 },
    travelEvent: null,
    character: characterId,
    screen: "story", // title | select | story | hub | travel | delivery | daySummary | chapterEnd
    hubTab: "chats", // chats | map | bag
    dayIndex: 0,
    clockMin: 8 * 60 + 30, // 08:30
    location: "casa",
    money: 150,
    reputation: 3.5,
    inventory: {
      ufo: 3,
      espada: 1,
      mascara: 1,
      cubo: 1,
    },
    orders: cloneDayOrders(0),
    lastTransport: null,
    selectedMapNode: null,
    dayStats: emptyDayStats(),
    totalStats: {
      sales: 0,
      tips: 0,
      fares: 0,
      restock: 0,
      deliveries: 0,
      missed: 0,
    },
    achievements: [],
    activeDeliveryId: null,
    pendingTravel: null,
    storySeenDay: -1,
  };
}

export function emptyDayStats() {
  return {
    sales: 0,
    tips: 0,
    fares: 0,
    restock: 0,
    deliveries: 0,
    missed: 0,
  };
}

export function cloneDayOrders(dayIndex) {
  const def = DAYS[dayIndex];
  if (!def) return [];
  return def.orders.map((o) => ({
    ...o,
    status: "incoming", // incoming | accepted | delivered | declined | expired
    confirmedFast: !o.needsQuickConfirm,
    locationChanged: false,
  }));
}

export function saveState(state) {
  try {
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
    if (!parsed || parsed.version !== 1 || !parsed.character) return null;
    // Migra partidas de 0.1 sin perder el progreso.
    if (!Number.isInteger(parsed.seed)) parsed.seed = newSeed();
    if (!Number.isInteger(parsed.tripCount)) parsed.tripCount = 0;
    parsed.eventCounts = { trancadera: 0, corte: 0, granizada: 0, ...(parsed.eventCounts || {}) };
    for (const o of parsed.orders || []) {
      const def = DAYS[parsed.dayIndex]?.orders.find((d) => d.id === o.id);
      if (def && o.status !== "delivered" && o.deadlineMin < def.deadlineMin) {
        o.deadlineMin = def.deadlineMin;
        o.chatMsg = o.needsQuickConfirm && o.confirmedFast
          ? "¡Genial! Sí lo quiero, nos vemos en Correos antes de las 16:00 🙌"
          : def.chatMsg;
      }
    }
    saveState(parsed);
    return parsed;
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
  if (onToast) {
    onToast(`🏆 Logro: ${ACHIEVEMENTS[id].title}`, ACHIEVEMENTS[id].desc, "ach");
  }
  return true;
}

export function adjustReputation(state, delta) {
  state.reputation = Math.max(1, Math.min(5, Math.round((state.reputation + delta) * 10) / 10));
}
