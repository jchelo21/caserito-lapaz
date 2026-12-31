import { roundMoney } from "./money.js";
export const CHARACTERS = {
  vale: {
    id: "vale",
    name: "Vale",
    portrait: "assets/story/vale-portrait.jpg",
    sheet: "assets/story/vale-sheet.jpg",
    choiceArt: "assets/story/choice-vale.jpg",
    bio: "Ordenada y rapidísima para responder chats. Empieza con mochila, una caja con pocos productos y la billetera flaca.",
  },
  jhonny: {
    id: "jhonny",
    name: "Jhonny",
    portrait: "assets/story/jhonny-portrait.jpg",
    sheet: "assets/story/jhonny-sheet.jpg",
    choiceArt: "assets/story/choice-jhonny.jpg",
    bio: "Optimista, gorra al revés y listo para cruzar toda La Paz por una buena venta. Mismo punto de partida que Vale.",
  },
};

export const PRODUCTS = {
  ufo: {
    id: "ufo",
    name: "Balón UFO LED",
    emoji: "🛸",
    salePrice: 60,
    wholesaleDozen: 400,
    unitRestock: 36,
  },
  espada: {
    id: "espada",
    name: "Espada Minecraft",
    emoji: "⚔️",
    salePrice: 40,
    wholesaleDozen: 250,
    unitRestock: 24,
  },
  mascara: {
    id: "mascara",
    name: "Máscara LED",
    emoji: "🎭",
    salePrice: 100,
    wholesaleDozen: 600,
    unitRestock: 55,
  },
  cubo: {
    id: "cubo",
    name: "Cubo Mineral",
    emoji: "🧊",
    salePrice: 25,
    wholesaleDozen: 150,
    unitRestock: 15,
  },
};

export const MAP_NODES = {
  casa: {
    id: "casa",
    name: "Tu Casa",
    short: "Casa",
    zone: "Sopocachi",
    hasTeleferico: true,
    lineColor: "#eab308",
    lineName: "Línea Amarilla",
    pos: [-2.6, 0.2, 2.2],
  },
  estacion_central: {
    id: "estacion_central",
    name: "Estación Central",
    short: "Est. Central",
    zone: "Centro",
    hasTeleferico: true,
    lineColor: "#ef4444",
    lineName: "Línea Roja",
    pos: [-2.1, 0.35, -2.5],
  },
  correos: {
    id: "correos",
    name: "Correos",
    short: "Correos",
    zone: "Av. Mcal. Santa Cruz",
    hasTeleferico: false,
    lineColor: null,
    lineName: "Sin estación directa",
    pos: [-0.2, 0.1, -0.3],
  },
  camacho: {
    id: "camacho",
    name: "Mercado Camacho",
    short: "Camacho",
    zone: "Centro",
    hasTeleferico: true,
    lineColor: "#38bdf8",
    lineName: "Línea Celeste",
    pos: [1.8, 0.15, -1.1],
  },
  san_miguel: {
    id: "san_miguel",
    name: "San Miguel",
    short: "San Miguel",
    zone: "Zona Sur",
    hasTeleferico: true,
    lineColor: "#10b981",
    lineName: "Línea Verde",
    pos: [3.0, -0.1, 2.7],
  },
};

export function getRouteOptions(fromId, toId, bloqueoActive, weather = "soleado") {
  if (fromId === toId) return [];
  const from = MAP_NODES[fromId];
  const to = MAP_NODES[toId];
  const dx = from.pos[0] - to.pos[0];
  const dz = from.pos[2] - to.pos[2];
  const dist = Math.hypot(dx, dz);
  const isLong = fromId === "san_miguel" || toId === "san_miguel";
  const isShort = dist < 2.8;

  const opts = [];

  // 1. Teleférico
  if (from.hasTeleferico && to.hasTeleferico) {
    const lines = isLong ? 2 : 1;
    const cost = lines * 3;
    const mins = lines === 2 ? 35 : 22;
    opts.push({
      mode: "teleferico",
      label: "Mi Teleférico",
      emoji: "🚡",
      cost,
      mins,
      available: true,
      lineColor: to.lineColor || "#ef4444",
      subtitle: lines === 2 ? "25 min en cabina + 10 min de transbordo" : "17 min en cabina + 5 min de espera en estación",
      risk: "Riesgo raro: corte de energía (4%)",
    });
  } else {
    opts.push({
      mode: "teleferico",
      label: "Mi Teleférico",
      emoji: "🚡",
      cost: 3,
      mins: 15,
      available: false,
      subtitle: "Correos no tiene estación directa (baja en Est. Central o Camacho y camina)",
    });
  }

  // 2. Minibús
  if (bloqueoActive) {
    opts.push({
      mode: "minibus",
      label: "Minibús",
      emoji: "🚐",
      cost: 1.5,
      mins: 45,
      available: false,
      blocked: true,
      subtitle: "🔒 Hay bloqueos en el centro: «Hoy no hay pasaje, joven»",
    });
  } else {
    opts.push({
      mode: "minibus",
      label: "Minibús",
      emoji: "🚐",
      cost: 1.5,
      mins: isLong ? 40 : 25,
      available: true,
      subtitle: isLong ? "Llega hasta Zona Sur · Tráfico moderado" : "Barato y llega a todos los puntos",
      risk: "Riesgo: trancadera (25%)",
    });
  }

  // 3. Caminar
  // Caminar siempre es posible: a Zona Sur es una caminata larga, pero nunca bloquea el mapa.
  const baseWalk = isLong ? 70 : isShort ? 25 : 35;
  const walkMins = Math.round(baseWalk * (weather === "granizada" ? 2 : weather === "lluvia" ? 1.4 : 1));
  opts.push({
    baseMins: baseWalk,
    risk: weather === "granizada" ? "Clima: granizada · si llegas tarde, −0,2★" : weather === "lluvia" ? "Clima: lluvia · caminas más despacio" : "Sin riesgo de tráfico · depende del clima",
    mode: "caminar",
    label: "Caminar",
    emoji: "🥾",
    cost: 0,
    mins: walkMins,
    available: true,
    subtitle: isLong
      ? "Caminata larga de subida o bajada a Zona Sur · Gratis"
      : bloqueoActive
        ? "Gratis · Esquivas el bloqueo a pie por el centro"
        : "Gratis · Ideal para tramos cortos en el centro",
  });

  return opts;
}

export const DAYS = [
  {
    day: 1,
    title: "Día 1 · Primeras ventas",
    bloqueo: false,
    story: {
      art: "assets/story/phone-chats.jpg",
      tag: "CAPÍTULO 1 · DÍA 1",
      speakerName: "Tu celular",
      speakerEmoji: "📱",
      headline: "¡Reventó el chat de pedidos!",
      text: "Desayunas tu api con empanada y ya están llegando mensajes de compradores en el centro. Acepta los pedidos que puedas cubrir con tu mochila y elige bien cómo moverte.",
      note: "Meta del Capítulo 1: terminar el Día 3 con patrimonio (caja + mercadería) de Bs 540 o más y reputación de 2,0★ o más. Cada noche pagas Bs 25 de alquiler y comida. Los clientes te esperan en una ventana de hora: si llegas muy tarde, cancelan.",
    },
    orders: [
      {
        id: "d1_rosa",
        client: "Doña Rosa",
        emoji: "🧣",
        archetype: "caserita",
        archetypeLabel: "Caserita regateadora",
        productId: "ufo",
        qty: 1,
        location: "camacho",
        deadlineMin: 13 * 60 + 30, // 13:00
        price: 60,
        chatMsg: "¡Buen día joven! Quiero un Balón UFO LED para mi nieto. Nos vemos en el Mercado Camacho antes de las 13:30, ¿rebajita pues?",
      },
      {
        id: "d1_kevin",
        client: "Kevin M.",
        emoji: "👻",
        archetype: "fantasma",
        archetypeLabel: "El fantasma",
        productId: "cubo",
        qty: 1,
        location: "correos",
        deadlineMin: 16 * 60, // 15:30
        price: 25,
        chatMsg: "¿Sigue disponible el Cubo Mineral? 👀 (si no respondes rápido desaparece)",
        needsQuickConfirm: true,
      },
      {
        id: "d1_carlos",
        client: "Don Carlos",
        emoji: "💵",
        archetype: "billete200",
        archetypeLabel: "Billete de 200",
        productId: "espada",
        qty: 1,
        location: "estacion_central",
        deadlineMin: 18 * 60 + 30, // 18:00
        price: 40,
        chatMsg: "Hola casero, apartame la Espada Minecraft para Estación Central antes de las 18:30. Solo tengo billete de 200, por si acaso.",
      },
    ],
  },
  {
    day: 2,
    title: "Día 2 · ¡Bloqueo en el centro!",
    bloqueo: true,
    story: {
      art: "assets/story/bloqueo-correos.jpg",
      altArts: ["assets/story/bloqueo-saltenas.jpg"],
      tag: "EVENTO · BLOQUEOS EN EL CENTRO",
      alert: true,
      speakerName: "Doña Betty (Api y empanadas)",
      speakerEmoji: "🫖",
      headline: "«Hoy hay bloqueos en el centro, hijito»",
      text: "Hay bloqueos en el centro desde temprano y los minibuses están parados. «Hoy no hay pasaje, joven», gritan los cobradores. ¡El teleférico y tus piernas son tu salvación!",
      note: "Regla del día: Minibús bloqueado. Usa Teleférico entre estaciones y camina el último tramo hacia Correos para ganar bono «Combo paceño».",
    },
    orders: [
      {
        id: "d2_valeria",
        client: "Valeria S.",
        emoji: "🎧",
        archetype: "normal",
        archetypeLabel: "Cliente puntual",
        productId: "ufo",
        qty: 1,
        location: "san_miguel",
        deadlineMin: 14 * 60, // 13:30
        price: 60,
        chatMsg: "¡Hola! Necesito un Balón UFO LED en San Miguel antes de las 14:00. Con el teleférico verde llegas volando.",
      },
      {
        id: "d2_lucho",
        client: "Tío Lucho",
        emoji: "📍",
        archetype: "cambia_lugar",
        archetypeLabel: "Cambia ubicación",
        productId: "mascara",
        qty: 1,
        location: "camacho",
        newLocation: "correos",
        deadlineMin: 17 * 60, // 16:30
        price: 100,
        chatMsg: "Casero, quiero la Máscara LED, paga bien. Te espero en Mercado Camacho antes de las 17:00.",
        changeMsg: "¡Uy casero! Me moví por el bloqueo: mejor nos vemos en Correos 😊, ¿sí?",
      },
      {
        id: "d2_sofia",
        client: "Sofía R.",
        emoji: "⏰",
        archetype: "atrasado",
        archetypeLabel: "El atrasado",
        productId: "ufo",
        qty: 1,
        location: "estacion_central",
        deadlineMin: 19 * 60, // 18:30
        price: 60,
        chatMsg: "Holaa, quiero un Balón UFO LED en Estación Central antes de las 19:00. Te prometo que llego puntual...",
      },
    ],
  },
  {
    day: 3,
    title: "Día 3 · Cierre de semana",
    bloqueo: false,
    story: {
      // Ilustración nueva: minibuses circulando por la Avenida Mariscal Santa Cruz tras levantarse el bloqueo.
      art: "assets/story/bloqueo-levantado.jpg?v=0.2.3",
      tag: "CAPÍTULO 1 · DÍA FINAL",
      speakerName: "Don Gonza (Mayorista)",
      speakerEmoji: "📦",
      headline: "«¡Volvieron los minibuses y hay demanda!»",
      text: "Se despejó el centro, los minibuses vuelven a circular por la Avenida Mariscal Santa Cruz y los pedidos siguen entrando. Si te quedaste sin stock, pasa por la pestaña Mochila para comprarle a Don Gonza antes de aceptar los pedidos finales.",
      note: "¡Atención al cielo! Hoy hay granizada desde las 09:00: caminar tomará el doble de tiempo.",
    },
    orders: [
      {
        id: "d3_mateo",
        client: "Mateo G.",
        emoji: "🎒",
        archetype: "caserita",
        archetypeLabel: "Caserito negociador",
        productId: "ufo",
        qty: 1,
        location: "san_miguel",
        deadlineMin: 15 * 60, // 14:00
        price: 60,
        chatMsg: "¡Buenas! Me recomendaron tus Balones UFO LED. ¿Me traes uno a San Miguel antes de las 15:00?",
      },
      {
        id: "d3_patricia",
        client: "Sra. Patricia",
        emoji: "💵",
        archetype: "billete200",
        archetypeLabel: "Billete de 200",
        productId: "espada",
        qty: 1,
        location: "correos",
        deadlineMin: 18 * 60, // 17:30
        price: 40,
        chatMsg: "Joven, una Espada Minecraft para entregar en Correos antes de las 18:00. Pago con billete de 200.",
      },
    ],
  },
];

export const ACHIEVEMENTS = {
  fantasma: {
    id: "fantasma",
    title: "Fantasma cazado",
    desc: "Confirmaste al del «¿sigue disponible?» antes de que desaparezca.",
  },
  cambio: {
    id: "cambio",
    title: "Cambio exacto",
    desc: "Cobraste un billete de Bs 200 sin despeinarte.",
  },
  atrasado: {
    id: "atrasado",
    title: "Ya estoy llegando",
    desc: "Esperaste a un cliente atrasado y aun así entregaste.",
  },
  regateo: {
    id: "regateo",
    title: "Regateo nivel caserita",
    desc: "Cerraste una venta defendiendo el precio con carisma.",
  },
  combo: {
    id: "combo",
    title: "Combo paceño",
    desc: "Combinaste teleférico y caminata para esquivar el bloqueo.",
  },
  trancadera: {
    id: "trancadera",
    title: "Paciencia de trancadera",
    desc: "Sobreviviste a 2 trancaderas en minibús.",
  },
  corte: {
    id: "corte",
    title: "Colgado en el aire",
    desc: "Te quedaste en el teleférico durante un corte de energía.",
  },
  granizada: {
    id: "granizada",
    title: "Ni la granizada me para",
    desc: "Entregaste un pedido llegando a pie durante una granizada.",
  },
  suiza: {
    id: "suiza",
    title: "Puntualidad suiza",
    desc: "Hiciste 5 entregas dentro de la ventana acordada.",
  },
  salve: {
    id: "salve",
    title: "Me salvé",
    desc: "Ganaste el capítulo con menos de Bs 20 de margen sobre la meta.",
  },
  gonza: {
    id: "gonza",
    title: "Cliente de Don Gonza",
    desc: "Reabasteciste mercadería con tu mayorista de confianza.",
  },
};

export function formatClock(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatBs(val, alwaysDecimals = false) {
  const n = roundMoney(val);
  const abs = Math.abs(n);
  const text = Number.isInteger(n) && !alwaysDecimals ? String(abs) : abs.toFixed(2).replace(".", ",");
  return (n < 0 ? "−" : "") + "Bs " + text;
}
