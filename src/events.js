// Eventos y clima deterministas por partida: recargar no cambia el resultado.
export const CHANCES = { trancadera: 0.25, corte: 0.04 };
export const HAIL_START = 9 * 60;

const params = new URLSearchParams(typeof location !== "undefined" ? location.search : "");
export const FORCED_EVENT = ["trancadera", "corte", "granizada"].includes(params.get("evento"))
  ? params.get("evento")
  : null;

export function newSeed() {
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

export function seeded(seed, ...parts) {
  const str = [seed, ...parts].join("|");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export const WEATHER = {
  soleado: { id: "soleado", name: "Soleado", emoji: "☀️", walk: 1, desc: "Soleado: caminar sin demora" },
  lluvia: { id: "lluvia", name: "Lluvia", emoji: "🌧️", walk: 1.4, desc: "Lluvia: caminar +40% tiempo" },
  granizada: { id: "granizada", name: "Granizada", emoji: "🌨️", walk: 2, desc: "Granizada: caminar +100% tiempo" },
};

export function weatherInfo(state) {
  if (FORCED_EVENT === "granizada") return { ...WEATHER.granizada, forecast: "" };
  let id = "soleado";
  let forecast = "";
  if (state.dayIndex === 1) {
    id = seeded(state.seed, "weather", 1) < 0.5 ? "lluvia" : "soleado";
  } else if (state.dayIndex === 2) {
    if (state.clockMin >= HAIL_START) id = "granizada";
    else forecast = "Pronóstico: granizada desde las 09:00 (caminar +100% tiempo)";
  }
  return { ...WEATHER[id], forecast };
}

// Calcula el tiempo real de una caminata aunque empiece soleado y cambie el clima en el camino.
export function walkingTime(state, baseMins) {
  let remaining = baseMins;
  let clock = state.clockMin;
  let elapsed = 0;
  let hail = false;
  while (remaining > 1e-8) {
    const w = weatherInfo({ ...state, clockMin: clock });
    if (w.id === "granizada") hail = true;
    if (w.forecast && clock < HAIL_START) {
      const available = HAIL_START - clock;
      const needed = remaining * w.walk;
      if (needed <= available) {
        elapsed += needed;
        remaining = 0;
      } else {
        elapsed += available;
        remaining -= available / w.walk;
        clock = HAIL_START;
      }
    } else {
      elapsed += remaining * w.walk;
      remaining = 0;
    }
  }
  return { mins: Math.round(elapsed), hail };
}

export function rollTripEvent(state, mode) {
  const n = state.tripCount || 0;
  let type = null;
  if (mode === "minibus") {
    if (FORCED_EVENT === "trancadera" || seeded(state.seed, "trip", n, "trancadera") < CHANCES.trancadera) type = "trancadera";
  } else if (mode === "teleferico") {
    if (FORCED_EVENT === "corte" || seeded(state.seed, "trip", n, "corte") < CHANCES.corte) type = "corte";
  }
  if (!type) return null;
  const durations = type === "trancadera" ? [15, 20, 25, 30] : [10, 15, 20];
  const idx = Math.floor(seeded(state.seed, "trip", n, type, "duration") * durations.length);
  return { type, extraMins: durations[idx] };
}

export const TRIP_EVENTS = {
  trancadera: {
    title: "¡Trancadera!",
    tag: "EVENTO · MINIBÚS",
    vale: "Trancadera en la Buenos Aires… ya nomás llego, dice el chofer. Van tres veces que miro el reloj.",
    jhonny: "Trancadera en la Buenos Aires… ya nomás llego, dice el chofer. Hasta mi peluche ya parece preocupado.",
  },
  corte: {
    title: "¡Corte de energía!",
    tag: "EVENTO · TELEFÉRICO",
    vale: "Tranquilos, estamos trabajando para… ¿alguien tiene señal? Bueno, por lo menos la vista es gratis.",
    jhonny: "Tranquilos, estamos trabajando para… ¿alguien tiene señal? Si no vuelvo, el paquete se lo dejo a las nubes.",
  },
  granizada: {
    title: "¡Granizada en La Paz!",
    tag: "EVENTO · CLIMA",
    vale: "¡Guarda la mercadería! En La Paz el sol sale para engañarte y a los cinco minutos ya estás jugando esquiva-granizo.",
    jhonny: "¡Primero protejan los peluches! Menos mal que la gorra también sirve de casco… más o menos.",
  },
};

// Calles plausibles para cada ruta; vale en ambos sentidos.
// Ballivián solo aparece en viajes hacia o desde San Miguel.
export const TRANCADERA_ROUTES = {
  "casa|san_miguel": { area: "zonasur", streets: ["la 6 de Agosto", "la Arce", "la Ballivián"] },
  "estacion_central|san_miguel": { area: "zonasur", streets: ["la 6 de Agosto", "la Arce", "la Ballivián"] },
  "correos|san_miguel": { area: "zonasur", streets: ["la Arce", "la 6 de Agosto", "la Ballivián"] },
  "camacho|san_miguel": { area: "zonasur", streets: ["la 6 de Agosto", "la Arce", "la Ballivián"] },
  "correos|camacho": { area: "centro", streets: ["El Prado", "la Camacho", "la Mariscal Santa Cruz"] },
  "casa|correos": { area: "centro", streets: ["El Prado", "la Montes", "la Mariscal Santa Cruz"] },
  "casa|camacho": { area: "centro", streets: ["la Camacho", "El Prado", "la Arce"] },
  "estacion_central|correos": { area: "centro", streets: ["la Montes", "la Buenos Aires", "la Mariscal Santa Cruz"] },
  "estacion_central|camacho": { area: "centro", streets: ["la Perú", "la Montes", "la Camacho"] },
  "casa|estacion_central": { area: "centro", streets: ["la Buenos Aires", "la Perú", "la Montes"] },
};

const STREET_SIGNS = {
  "la 6 de Agosto": "Av. 6 de Agosto",
  "la Arce": "Av. Arce",
  "la Ballivián": "Av. Ballivián",
  "El Prado": "El Prado",
  "la Camacho": "Av. Camacho",
  "la Mariscal Santa Cruz": "Av. Mariscal Santa Cruz",
  "la Montes": "Av. Montes",
  "la Buenos Aires": "Calle Buenos Aires",
  "la Perú": "Calle Perú",
};

export function trancaderaOptions(fromId, toId) {
  return TRANCADERA_ROUTES[fromId + "|" + toId] || TRANCADERA_ROUTES[toId + "|" + fromId] || null;
}

export function chooseTrancadera(state, fromId, toId) {
  let route = trancaderaOptions(fromId, toId);
  if (!route) {
    // Partidas guardadas antes de que existiera la tabla de rutas.
    route = toId === "san_miguel"
      ? TRANCADERA_ROUTES["casa|san_miguel"]
      : toId === "estacion_central"
        ? TRANCADERA_ROUTES["casa|estacion_central"]
        : TRANCADERA_ROUTES["correos|camacho"];
  }
  const n = state.tripCount || 0;
  const street = route.streets[Math.floor(seeded(state.seed, "street", n, fromId || "", toId) * route.streets.length)];
  const joke = Math.floor(seeded(state.seed, "street-joke", n, toId) * 3);
  return { street, area: route.area, joke, fromId: fromId || null };
}

export function trancaderaView(state, ev) {
  if (ev.type !== "trancadera") return null;
  const info = ev.street ? ev : { ...ev, ...chooseTrancadera(state, ev.fromId, ev.destId) };
  const jokes = state.character === "jhonny"
    ? [
        "ya nomás llego, dice el chofer. Hasta mi peluche ya parece preocupado.",
        "Hasta los peatones nos están ganando la carrera.",
        "El de atrás toca bocina como si con eso se abriera la avenida.",
      ]
    : [
        "ya nomás llego, dice el chofer. Van tres veces que miro el reloj.",
        "Hasta los peatones nos están ganando la carrera.",
        "El de atrás toca bocina como si con eso se abriera la avenida.",
      ];
  return {
    text: "Trancadera en " + info.street + "… " + (jokes[info.joke] || jokes[0]),
    sign: STREET_SIGNS[info.street] || info.street,
    art: "assets/story/trancadera-" + (info.area === "zonasur" ? "zonasur" : "centro") + "-" + state.character + ".jpg",
  };
}
