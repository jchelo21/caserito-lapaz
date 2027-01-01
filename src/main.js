import { moneySum, coinsToMoney, COIN_VALUE } from "./money.js";
import {
  CHARACTERS,
  PRODUCTS,
  MAP_NODES,
  DAYS,
  ACHIEVEMENTS,
  getRouteOptions,
  formatClock,
  formatBs,
} from "./data.js";
import {
  createInitialState,
  emptyDayStats,
  saveState,
  loadState,
  clearState,
  unlockAchievement,
  adjustReputation,
} from "./state.js";
import { SceneManager } from "./scene3d.js";
import { weatherInfo, walkingTime, rollTripEvent, TRIP_EVENTS, chooseTrancadera, trancaderaView } from "./events.js";
import { sfx } from "./audio.js";
import {
  RULES,
  refreshOrders,
  windowStatus,
  netWorth,
  closeDay,
  evaluateEndOfDay,
  finishDelivery,
  cancelVeryLate,
  waitUntil,
  startDayOrders,
} from "./rules.js";
import { snapshot } from "./state.js";
import { PARCEL, parcelItems, shipPurchase, pickupParcel, shipmentReady, absTime } from "./rules.js";

const canvas = document.getElementById("game-canvas");
const pinsLayer = document.getElementById("map-pins-layer");
const uiRoot = document.getElementById("ui-root");
const toastLayer = document.getElementById("toast-layer");

const sceneMgr = new SceneManager(canvas);
let state = null;
let selectedCharPreview = "vale";
let pinLoopId = null;
let completedOrdersOpen = false;
let completedOrdersDay = null;

// Expose minimal read-only/test hook
window.__caserito = {
  getState: () => state,
  getSceneMode: () => sceneMgr.mode,
  getMapDebug: () => {
    const out = {};
    for (const [id, markers] of Object.entries(sceneMgr.mapMarkers || {})) {
      const v = markers[0].getWorldPosition(markers[0].position.clone());
      out[id] = {
        ...sceneMgr.projectMapPoint(v.x, v.y, v.z),
        scale: markers[0].scale.x,
      };
    }
    return out;
  },
  skipMinigame: () => {
    if (sceneMgr.mg && !sceneMgr.mg.done) {
      sceneMgr.mg.elapsed = sceneMgr.mg.duration;
    }
  },
};

function showToast(title, body = "", tone = "") {
  const el = document.createElement("div");
  el.className = `toast ${tone}`;
  el.innerHTML = `${title ? `<div class="toast-title">${title}</div>` : ""}<div>${body}</div>`;
  toastLayer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s";
    setTimeout(() => el.remove(), 260);
  }, 3000);
}

function getCurrentDayDef() {
  return DAYS[state.dayIndex] || DAYS[DAYS.length - 1];
}

function persist() {
  if (state) saveState(state);
}

const mapInput = { down: null, hover: null, pressed: null };

function isMapActive() {
  return !!state && state.screen === "hub" && state.hubTab === "map" && sceneMgr.mode === "map";
}

function updateMapFeedback() {
  const active = isMapActive();
  const hover = active ? (mapInput.pressed || mapInput.hover) : null;
  const selected = active ? state.selectedMapNode : null;
  sceneMgr.setMapHighlight(selected, hover);
  canvas.style.cursor = hover ? "pointer" : "";
  for (const btn of pinsLayer.querySelectorAll(".map-pin")) {
    btn.classList.toggle("highlighted", btn.dataset.nodeId === hover);
  }
}

function pickMapAt(clientX, clientY, touch = false) {
  if (!isMapActive()) return null;
  const frame = canvas.getBoundingClientRect();
  if (clientX < frame.left || clientX > frame.right || clientY < frame.top || clientY > frame.bottom) return null;
  const labels = [...pinsLayer.querySelectorAll(".map-pin")];
  for (const btn of labels) {
    const r = btn.getBoundingClientRect();
    if (r.width && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return btn.dataset.nodeId;
    }
  }

  const padX = touch ? 12 : 6;
  const padY = touch ? 12 : 6;
  let nearbyLabel = null;
  let nearest = Infinity;
  for (const btn of labels) {
    const r = btn.getBoundingClientRect();
    if (!r.width) continue;
    const dx = Math.max(r.left - clientX, 0, clientX - r.right);
    const dy = Math.max(r.top - clientY, 0, clientY - r.bottom);
    if (dx <= padX && dy <= padY) {
      const d = Math.hypot(clientX - (r.left + r.width / 2), clientY - (r.top + r.height / 2));
      if (d < nearest) {
        nearest = d;
        nearbyLabel = btn.dataset.nodeId;
      }
    }
  }
  // Direct hits on a marker take precedence over the expanded area around a label.
  const direct = sceneMgr.pickMapNode(clientX, clientY, false);
  if (nearbyLabel && direct) {
    const exact = sceneMgr.pickMapNodeExact(clientX, clientY);
    return exact || nearbyLabel;
  }
  return nearbyLabel || sceneMgr.pickMapNode(clientX, clientY, touch);
}

function selectMapNode(id) {
  if (!isMapActive() || !id || !MAP_NODES[id]) return;
  sfx.click();
  mapInput.down = null;
  mapInput.pressed = null;
  if (id === state.location) {
    state.selectedMapNode = null;
    toastLayer.replaceChildren();
    showToast("📍 Ya estás aquí", (MAP_NODES[id].id === "casa" ? "Ya estás en tu casa." : "Ya estás en " + MAP_NODES[id].name + ".") + " Elige otro punto del mapa para viajar.");
  } else {
    state.selectedMapNode = id;
  }
  persist();
  renderHub();
  updateMapFeedback();
}

function isMapInputTarget(target) {
  return isMapActive() && target instanceof Element &&
    (target === canvas || !!target.closest("#map-pins-layer .map-pin"));
}

document.getElementById("app-frame").addEventListener("pointerdown", (e) => {
  if (!isMapInputTarget(e.target) || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
  const touch = e.pointerType !== "mouse";
  const id = pickMapAt(e.clientX, e.clientY, touch);
  mapInput.down = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, id, touch };
  mapInput.pressed = id;
  updateMapFeedback();
});

document.getElementById("app-frame").addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") {
    if (mapInput.down && mapInput.down.pointerId === e.pointerId &&
        Math.hypot(e.clientX - mapInput.down.x, e.clientY - mapInput.down.y) > 18) {
      mapInput.down.id = null;
      mapInput.down.cancelled = true;
      mapInput.pressed = null;
      updateMapFeedback();
    }
    return;
  }
  const hover = isMapInputTarget(e.target) ? pickMapAt(e.clientX, e.clientY, false) : null;
  if (mapInput.hover !== hover) {
    mapInput.hover = hover;
    updateMapFeedback();
  }
});

document.getElementById("app-frame").addEventListener("pointerleave", () => {
  mapInput.hover = null;
  updateMapFeedback();
});

// iOS Safari sends click events for non-button canvas elements when touch listeners exist.
canvas.addEventListener("touchstart", () => {}, { passive: true });

document.getElementById("app-frame").addEventListener("pointercancel", () => {
  mapInput.down = null;
  mapInput.pressed = null;
  updateMapFeedback();
});

document.getElementById("app-frame").addEventListener("click", (e) => {
  if (!isMapInputTarget(e.target)) return;
  // Keyboard activation of an accessible map label.
  if (e.detail === 0) {
    const label = e.target.closest("#map-pins-layer .map-pin");
    if (label) selectMapNode(label.dataset.nodeId);
    return;
  }
  const down = mapInput.down;
  mapInput.down = null;
  mapInput.pressed = null;
  if (down) {
    if (down.cancelled || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 18) {
      updateMapFeedback();
      return;
    }
    // Use the node under the initial press, since the camera moves slightly.
    const id = down.id || pickMapAt(e.clientX, e.clientY, down.touch);
    if (!down.touch) mapInput.hover = id;
    else mapInput.hover = null;
    if (id) selectMapNode(id);
    else updateMapFeedback();
    return;
  }
  const id = pickMapAt(e.clientX, e.clientY, false);
  if (id) selectMapNode(id);
});



function stopPinSync() {
  if (pinLoopId) {
    cancelAnimationFrame(pinLoopId);
    pinLoopId = null;
  }
  pinsLayer.innerHTML = "";
}

function startPinSync() {
  stopPinSync();
  const buttons = {};
  for (const [id, node] of Object.entries(MAP_NODES)) {
    const btn = document.createElement("button");
    btn.className = "map-pin";
    btn.dataset.nodeId = id;
    btn.type = "button";
    btn.setAttribute("aria-label", id === state.location ? node.name + " (estás aquí)" : "Ir a " + node.name);
    pinsLayer.appendChild(btn);
    buttons[id] = btn;
  }

  function updatePins() {
    if (!state || state.screen !== "hub" || state.hubTab !== "map") {
      stopPinSync();
      return;
    }
    const coords = sceneMgr.getMapPinPositions();
    const acceptedLocs = new Set(
      state.orders.filter((o) => o.status === "accepted").map((o) => o.location)
    );
    for (const [id, btn] of Object.entries(buttons)) {
      const p = coords[id];
      if (!p) continue;
      const isHere = state.location === id;
      const isTarget = acceptedLocs.has(id);
      const isSel = state.selectedMapNode === id;
      const badge = isHere ? "📍 " : isTarget ? "📦 " : "";
      const label = badge + MAP_NODES[id].short;
      if (btn.textContent !== label) btn.textContent = label;
      const half = btn.offsetWidth / 2;
      const layerWidth = pinsLayer.clientWidth;
      const x = half && layerWidth > 2 * half + 8
        ? Math.max(half + 4, Math.min(layerWidth - half - 4, p.x))
        : p.x;
      btn.style.left = x + 'px';
      btn.style.top = `${p.y}px`;
      const highlighted = (mapInput.pressed || mapInput.hover) === id;
      const cls =
        "map-pin" +
        (isHere ? " here" : isTarget ? " target" : "") +
        (isSel ? " selected" : "") +
        (highlighted ? " highlighted" : "");
      if (btn.className !== cls) btn.className = cls;
    }
    sceneMgr.setMapHighlight(state.selectedMapNode, mapInput.pressed || mapInput.hover);
    pinLoopId = requestAnimationFrame(updatePins);
  }
  pinLoopId = requestAnimationFrame(updatePins);
}

// ==========================================
// RENDERERS
// ==========================================

function render() {
  stopPinSync();
  if (!state) {
    renderTitle();
    return;
  }
  switch (state.screen) {
    case "title":
      renderTitle();
      break;
    case "select":
      renderSelect();
      break;
    case "story":
      renderStory();
      break;
    case "hub":
      renderHub();
      break;
    case "travelEvent":
      renderTravelEvent();
      break;
    case "travel":
      renderTravelHud();
      break;
    case "delivery":
      renderDelivery();
      break;
    case "daySummary":
      renderDaySummary();
      break;
    case "chapterEnd":
      renderChapterEnd();
      break;
    case "lose":
      renderLose();
      break;
    default:
      renderTitle();
  }
}

function renderTitle() {
  completedOrdersOpen = false;
  completedOrdersDay = null;
  sceneMgr.enterMap(false);
  const saved = loadState();
  uiRoot.innerHTML = `
    <div class="screen">
      <div class="title-hero">
        <span class="title-badge">VERSIÓN 0.2.5 · RETO REAL · CAPÍTULO 1</span>
        <img src="assets/story/intro-lapaz.jpg" alt="La Paz al amanecer con el Illimani y el teleférico rojo">
      </div>
      <div class="title-body">
        <div>
          <h1 class="game-logo">Caserito: La Paz</h1>
          <p class="game-sub">
            Emprende en La Paz vendiendo por chat. Cruza la ciudad en teleférico o minibús, esquiva bloqueos y lidia con clientes que dicen «ya estoy llegando».
          </p>
        </div>
        <div class="title-actions">
          ${
            saved
              ? `<button class="btn btn-primary btn-block" id="btn-continue">▶ Continuar (Día ${saved.dayIndex + 1} · ${CHARACTERS[saved.character]?.name || "Vale"})</button>
                 <button class="btn btn-ghost btn-block" id="btn-new">✨ Nueva partida</button>`
              : `<button class="btn btn-primary btn-block" id="btn-new">🚀 Empezar Capítulo 1</button>`
          }
        </div>
        <div class="title-foot">Vertical · Un pulgar · Autoguardado local · Three.js</div>
      </div>
    </div>
  `;

  const btnCont = document.getElementById("btn-continue");
  if (btnCont) {
    btnCont.addEventListener("click", () => {
      sfx.click();
      state = loadState();
      if (state.screen === "travel" && state.pendingTravel) {
        launchTravel();
        return;
      }
      if (state.screen === "hub" && state.hubTab === "map") {
        sceneMgr.enterMap(getCurrentDayDef().bloqueo);
      }
      render();
    });
  }
  document.getElementById("btn-new").addEventListener("click", () => {
    sfx.click();
    clearState();
    state = { screen: "select" };
    renderSelect();
  });
}

function renderSelect() {
  const c = CHARACTERS[selectedCharPreview];
  uiRoot.innerHTML = `
    <div class="screen">
      <div class="select-wrap">
        <div>
          <h1 class="screen-h1">Elige tu protagonista</h1>
          <p class="screen-sub">Vale y Jhonny juegan igual: mismo capital (Bs 150) y misma mochila inicial.</p>
        </div>

        <div class="char-grid">
          ${["vale", "jhonny"]
            .map((id) => {
              const ch = CHARACTERS[id];
              const sel = selectedCharPreview === id ? "selected" : "";
              return `
                <button class="char-card ${sel}" data-char="${id}">
                  <img src="${ch.portrait}" alt="${ch.name}">
                  <div class="char-name">${ch.name}</div>
                  <div class="char-bio">${ch.bio}</div>
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="char-sheet-preview">
          <img src="${c.choiceArt}" alt="${c.name} eligiendo transporte en La Paz">
        </div>

        <button class="btn btn-primary btn-block" id="btn-start-game">
          🎒 Empezar con ${c.name}
        </button>
      </div>
    </div>
  `;

  uiRoot.querySelectorAll(".char-card").forEach((el) => {
    el.addEventListener("click", () => {
      sfx.click();
      selectedCharPreview = el.dataset.char;
      renderSelect();
    });
  });

  document.getElementById("btn-start-game").addEventListener("click", () => {
    sfx.cash();
    state = createInitialState(selectedCharPreview);
    persist();
    render();
  });
}

function renderStory() {
  const dayDef = getCurrentDayDef();
  const st = dayDef.story;
  const storyArts = [st.art, ...(st.altArts || [])];
  let storyArt = st.art;
  if (storyArts.length > 1) {
    if (!state.storyArtChoices || typeof state.storyArtChoices !== "object") state.storyArtChoices = {};
    const key = String(state.dayIndex);
    if (!storyArts.includes(state.storyArtChoices[key])) {
      state.storyArtChoices[key] = storyArts[Math.floor(Math.random() * storyArts.length)];
      persist();
    }
    storyArt = state.storyArtChoices[key];
  }
  const ch = CHARACTERS[state.character];
  uiRoot.innerHTML = `
    <div class="screen">
      <div class="story-wrap">
        <div class="story-art">
          <span class="story-tag ${st.alert ? "alert" : ""}">${st.tag}</span>
          <img src="${storyArt}" alt="${st.headline}">
        </div>
        <div class="story-box">
          <div>
            <div class="speaker-row">
              ${
                st.speakerEmoji
                  ? `<div class="speaker-emoji">${st.speakerEmoji}</div>`
                  : `<img class="speaker-avatar" src="${ch.portrait}" alt="${ch.name}">`
              }
              <div>
                <div style="font-size:12px;color:#94a3b8;font-weight:700;">${st.speakerName}</div>
                <h2 class="story-title">${st.headline}</h2>
              </div>
            </div>
            <p class="story-text">${st.text}</p>
            ${st.note ? `<div class="story-note" style="margin-top:12px;">💡 ${st.note}</div>` : ""}
            <div class="sheet-weather" style="margin-top:8px;">${weatherSummary()}</div>
          </div>
          <button class="btn btn-primary btn-block" id="btn-story-go">
            📱 Abrir pedidos del Día ${dayDef.day}
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("btn-story-go").addEventListener("click", () => {
    sfx.chat();
    state.storySeenDay = state.dayIndex;
    state.screen = "hub";
    state.hubTab = "chats";
    persist();
    render();
  });
}

function renderHub() {
  announceNotes(refreshOrders(state));
  const dayDef = getCurrentDayDef();
  const isMap = state.hubTab === "map";
  if (isMap) {
    if (sceneMgr.mode !== "map") sceneMgr.enterMap(dayDef.bloqueo);
  }

  const pendingIncoming = state.orders.filter((o) => o.status === "incoming").length;
  const acceptedOrders = state.orders.filter((o) => o.status === "accepted");
  const activeCount = pendingIncoming + acceptedOrders.length;

  const hudHtml = `
    <div class="hud-top hud-with-weather">
      <div class="hud-pills">
        <span class="pill">📅 Día ${dayDef.day}/3</span>
        <span class="pill pill-clock">🕒 ${formatClock(state.clockMin)}</span>
        <span class="pill pill-money">💰 ${formatBs(state.money)}</span>
        <span class="pill pill-rep">★ ${state.reputation.toFixed(1)}</span>
        ${dayDef.bloqueo ? `<span class="pill pill-alert">🚧 Bloqueo</span>` : ""}
      </div>
      <button class="icon-btn" id="btn-mute" title="Sonido">${sfx.muted ? "🔇" : "🔊"}</button>
      <div class="hud-weather-line" id="hud-weather">${weatherSummary()}</div>
      <div class="hud-weather-line hud-goal" id="hud-goal">🎯 Meta: patrimonio ${formatBs(netWorth(state))} / ${formatBs(RULES.target)} · ★ ${state.reputation.toFixed(1)} (mín. ${RULES.winRep.toFixed(1)}) · Cierre ${formatClock(RULES.close)}</div>
      ${state.parcel ? '<button class="hud-weather-line hud-parcel" id="hud-parcel">📦 ' + parcelHeadline() + "</button>" : ""}
    </div>
  `;

  let bodyHtml = "";
  if (state.hubTab === "chats") {
    bodyHtml = renderChatsBody(dayDef, acceptedOrders, activeCount);
  } else if (state.hubTab === "map") {
    bodyHtml = renderMapOverlayBody(dayDef, acceptedOrders);
  } else {
    bodyHtml = renderBagBody();
  }

  const navHtml = `
    <nav class="bottom-nav">
      <button class="nav-tab ${state.hubTab === "chats" ? "active" : ""}" data-tab="chats">
        <span>💬</span>
        <span>Pedidos</span>
        ${pendingIncoming > 0 ? `<span class="nav-badge">${pendingIncoming}</span>` : ""}
      </button>
      <button class="nav-tab ${state.hubTab === "map" ? "active" : ""}" data-tab="map">
        <span>🗺️</span>
        <span>Mapa 3D</span>
        ${acceptedOrders.length > 0 ? `<span class="nav-badge" style="background:#10b981;">${acceptedOrders.length}</span>` : ""}
      </button>
      <button class="nav-tab ${state.hubTab === "bag" ? "active" : ""}" data-tab="bag">
        <span>🎒</span>
        <span>Mochila</span>
      </button>
    </nav>
  `;

  uiRoot.innerHTML = `
    <div class="screen ${isMap ? "screen-transparent" : ""}">
      ${hudHtml}
      <div class="hub-body ${isMap ? "map-mode" : ""}">
        ${bodyHtml}
      </div>
      ${navHtml}
    </div>
  `;

  // Wire top & nav events
  document.getElementById("btn-mute").addEventListener("click", () => {
    sfx.toggleMute();
    renderHub();
  });

  uiRoot.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      sfx.click();
      if (state.hubTab !== btn.dataset.tab) completedOrdersOpen = false;
      state.hubTab = btn.dataset.tab;
      if (state.hubTab === "map") {
        sceneMgr.enterMap(dayDef.bloqueo);
      }
      persist();
      renderHub();
    });
  });

  if (state.hubTab === "chats") wireChatsEvents();
  if (state.hubTab === "map") {
    wireMapEvents();
    startPinSync();
  }
  if (state.hubTab === "bag") wireBagEvents();
  wireParcelEvents();
}


function windowLabel(o) {
  return formatClock(o.windowStart) + "–" + formatClock(o.windowEnd);
}

function announceNotes(notes) {
  for (const n of notes || []) {
    if (n.type === "new") {
      sfx.chat();
      const o = n.order;
      showToast(
        o.urgent ? "⚡ ¡Pedido urgente!" : "📱 Nuevo pedido",
        o.client + " · " + MAP_NODES[o.location].short + " · " + windowLabel(o) + (o.urgent ? " · paga " + formatBs(o.price) : ""),
        o.urgent ? "warn" : "good"
      );
    } else if (n.type === "parcel") {
      showToast("📦 Encomienda en Correos", "Ya puedes ir a la paquetería a recoger tu mercadería.", "good");
    } else if (n.type === "expired") {
      showToast("👻 Oferta vencida", n.order.client + " ya no espera respuesta.", "warn");
    }
  }
}

const FINISHED_ORDER_STATUSES = {
  delivered: "entregado",
  declined: "rechazado",
  expired: "vencido",
  cancelled: "cancelado",
  missed: "no entregado",
};

function renderCompletedOrder(o) {
  const prod = PRODUCTS[o.productId];
  const delivered = o.status === "delivered";
  const icon = delivered ? "✅" : "❌";
  const name = o.client + " · " + o.qty + " " + prod.name;
  const time = Number.isFinite(o.finishedAt)
    ? o.finishedAt
    : (o.status === "expired" && Number.isFinite(o.expiresAt) ? o.expiresAt : null);
  let result = delivered
    ? formatBs(Number.isFinite(o.finalPrice) ? o.finalPrice : o.price)
    : FINISHED_ORDER_STATUSES[o.status];
  if (time !== null) result += " · " + formatClock(time);
  let detail = statusLabel(o);
  if (delivered && o.onTime === false) detail += " fuera de horario";
  const escaped = (icon + " " + name + " · " + result + " — " + detail)
    .replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return '<li class="completed-order ' + (delivered ? "success" : "failed") + '" data-completed-order="' + o.id + '" title="' + escaped + '" aria-label="' + escaped + '">' +
    '<span class="completed-icon" aria-hidden="true">' + icon + '</span>' +
    '<span class="completed-name">' + name + '</span>' +
    '<span class="completed-result">· ' + result + '</span></li>';
}

function statusLabel(o) {
  return {
    delivered: "✅ Entregado",
    declined: "❌ Rechazaste este pedido",
    expired: "👻 La oferta venció sin respuesta",
    cancelled: "🚫 El cliente canceló: llegaste muy tarde (−0,5★)",
    missed: "🚫 No lo entregaste antes del cierre (−0,4★)",
  }[o.status] || "";
}

function renderChatsBody(dayDef, acceptedOrders, activeCount) {
  const ch = CHARACTERS[state.character];
  const visible = state.orders.filter((o) => o.status === "incoming" || o.status === "accepted");
  const finished = state.orders.filter((o) => Object.prototype.hasOwnProperty.call(FINISHED_ORDER_STATUSES, o.status));
  if (completedOrdersDay !== state.dayIndex) {
    completedOrdersOpen = false;
    completedOrdersDay = state.dayIndex;
  }
  const completedHtml = finished.length
    ? '<details class="completed-orders" id="completed-orders"' + (completedOrdersOpen ? " open" : "") + '>' +
      '<summary>Completados (' + finished.length + ')</summary>' +
      '<ul class="completed-list">' + finished.map(renderCompletedOrder).join("") + '</ul></details>'
    : "";
  const cards = visible
    .map((o) => {
      const prod = PRODUCTS[o.productId];
      const loc = MAP_NODES[o.location];
      const reserved = state.orders.filter((x) => x.status === "accepted" && x.productId === o.productId).reduce((a, x) => a + x.qty, 0);
      const haveStock = (state.inventory[o.productId] || 0) - reserved >= o.qty;
      const ws = windowStatus(o, state.clockMin);
      const left = o.expiresAt - state.clockMin;

      let statusArea = "";
      if (o.status === "incoming") {
        if (o.needsQuickConfirm && !o.confirmedFast) {
          statusArea = '<div class="order-actions"><button class="btn btn-sky btn-sm" data-act="confirm-fast" data-id="' + o.id + '">⚡ Confirmar rápido («¡Sí hay!»)</button><button class="btn btn-ghost btn-sm" data-act="decline" data-id="' + o.id + '">Pasar</button></div>';
        } else {
          statusArea = '<div class="order-actions">' +
            (haveStock
              ? '<button class="btn btn-green btn-sm" data-act="accept" data-id="' + o.id + '">✅ Aceptar pedido</button>'
              : '<button class="btn btn-primary btn-sm" data-act="go-gonza" data-id="' + o.id + '">📦 Comprar a Don Gonza</button>') +
            '<button class="btn btn-ghost btn-sm" data-act="decline" data-id="' + o.id + '">Rechazar</button></div>';
        }
      } else if (o.status === "accepted") {
        const atLoc = state.location === o.location;
        statusArea = '<div class="order-actions">' +
          (atLoc
            ? '<button class="btn btn-green btn-sm" data-act="deliver-now" data-id="' + o.id + '">🤝 Ver al cliente aquí</button>'
            : '<button class="btn btn-primary btn-sm" data-act="go-map" data-id="' + o.id + '">🗺️ Ir a ' + loc.short + "</button>") +
          "</div>";
      } else {
        statusArea = '<div style="font-size:12px;color:#94a3b8;font-weight:700;">' + statusLabel(o) + "</div>";
      }

      const timeChip = o.status === "accepted" || o.status === "incoming"
        ? '<span class="meta-chip ' + (ws === "late" || ws === "verylate" ? "danger" : "warn") + '">⏰ ' + windowLabel(o) + "</span>"
        : "";
      const expireChip = o.status === "incoming"
        ? '<span class="meta-chip ' + (left <= 20 ? "danger" : "") + '">⌛ Vence en ' + Math.max(0, left) + " min</span>"
        : "";

      return '<div class="order-card ' + (o.status === "accepted" ? "accepted" : o.status === "incoming" ? "" : "done") + (o.urgent ? " urgent" : "") + '" data-order="' + o.id + '">' +
        '<div class="order-top"><div class="client-name">' + o.emoji + " " + o.client + ' <span style="font-size:11px;color:#94a3b8;font-weight:600;">· ' + o.archetypeLabel + "</span></div>" +
        '<div class="order-price">' + formatBs(o.price) + "</div></div>" +
        (o.urgent ? '<div class="urgent-badge">⚡ URGENTE · paga mejor</div>' : "") +
        '<div class="chat-bubble">' + (o.locationChanged && o.changeMsg ? o.changeMsg : o.chatMsg) + "</div>" +
        '<div class="order-meta"><span class="meta-chip">' + prod.emoji + " " + o.qty + "× " + prod.name + " (Stock: " + (state.inventory[o.productId] || 0) + ")</span>" +
        '<span class="meta-chip ' + (o.locationChanged ? "warn" : "") + '">📍 ' + loc.name + "</span>" + timeChip + expireChip + "</div>" +
        statusArea + "</div>";
    })
    .join("");

  const closed = state.clockMin >= RULES.close;
  const endDayBtn = '<button class="btn ' + (acceptedOrders.length ? "btn-ghost" : "btn-primary") + ' btn-block" id="btn-end-day">🌙 ' +
    (closed ? "Ver resumen del día" : "Cerrar el día (hasta las " + formatClock(RULES.close) + ")") + "</button>";

  const upcoming = state.orders.filter((o) => o.status === "scheduled").length;
  const waitBtn = (!closed && upcoming)
    ? '<button class="btn btn-sky btn-block" id="btn-wait">⏳ Esperar el próximo mensaje (+30 min)</button>'
    : "";

  return '<div class="phone-header"><div class="phone-brand">📱 ChatCaserito · ' + ch.name + '</div><div style="font-size:11px;color:#94a3b8;">Estás en: <strong style="color:#fff;">' + MAP_NODES[state.location].short + "</strong></div></div>" +
    (dayDef.bloqueo ? '<div class="story-note" style="margin:0;">🚧 <strong>Hay bloqueos en el centro.</strong> Los minibuses no están pasando; usa el teleférico o ve caminando a Correos.</div>' : "") +
    (upcoming ? '<div class="story-note" style="margin:0;">📨 Más pedidos pueden llegar durante el día. Las ofertas sin respuesta vencen.</div>' : "") +
    renderParcelCard(true) + cards + completedHtml + waitBtn + endDayBtn;
}

function maybeCloseDay() {
  if (state.clockMin < RULES.close) return false;
  if (state.screen === "daySummary" || state.screen === "lose" || state.screen === "chapterEnd") return false;
  endDay();
  return true;
}

function endDay() {
  const res = closeDay(state);
  state.dayResult = res;
  state.screen = "daySummary";
  state.activeDeliveryId = null;
  sfx.dayEnd();
  if (res.cancelled.length) {
    showToast("🚫 Pedidos sin entregar", res.cancelled.length + " pedido(s) aceptado(s) se cancelaron al cierre (−0,4★ c/u).", "warn");
  }
  persist();
  render();
}

function wireChatsEvents() {
  const completedEl = document.getElementById("completed-orders");
  if (completedEl) {
    completedEl.addEventListener("toggle", () => {
      if (completedEl.isConnected) completedOrdersOpen = completedEl.open;
    });
  }
  uiRoot.querySelectorAll("[data-act]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const act = btn.dataset.act;
      const order = state.orders.find((o) => o.id === id);
      if (!order) return;

      if (act === "confirm-fast") {
        sfx.chat();
        order.confirmedFast = true;
        order.chatMsg = "¡Genial! Sí lo quiero, nos vemos en Correos entre las 10:00 y las 10:45 🙌";
        unlockAchievement(state, "fantasma", (t, b, tone) => {
          sfx.achieve();
          showToast(t, b, tone);
        });
        persist();
        renderHub();
      } else if (act === "accept") {
        const reserved = state.orders.filter((x) => x.status === "accepted" && x.productId === order.productId).reduce((a, x) => a + x.qty, 0);
        if ((state.inventory[order.productId] || 0) - reserved < order.qty) {
          showToast("Sin stock", "Compra más con Don Gonza en la pestaña Mochila.", "warn");
          return;
        }
        sfx.chat();
        order.status = "accepted";
        // Trigger Tío Lucho's location change quirk right after accepting!
        if (order.archetype === "cambia_lugar" && order.newLocation && !order.locationChanged) {
          order.locationChanged = true;
          order.location = order.newLocation;
          showToast("📍 ¡Cambio de lugar!", order.changeMsg, "warn");
        }
        persist();
        renderHub();
      } else if (act === "decline") {
        sfx.click();
        order.status = "declined";
        order.finishedAt = state.clockMin;
        persist();
        renderHub();
      } else if (act === "go-gonza") {
        sfx.click();
        state.hubTab = "bag";
        persist();
        renderHub();
      } else if (act === "go-map") {
        sfx.click();
        state.hubTab = "map";
        state.selectedMapNode = order.location;
        sceneMgr.enterMap(getCurrentDayDef().bloqueo);
        persist();
        renderHub();
      } else if (act === "deliver-now") {
        sfx.click();
        startDelivery(order.id);
      }
    });
  });

  const waitEl = document.getElementById("btn-wait");
  if (waitEl) {
    waitEl.addEventListener("click", () => {
      sfx.click();
      const next = state.orders.filter((o) => o.status === "scheduled").map((o) => o.appearAt).sort((a, b) => a - b)[0];
      let target = Math.min(RULES.close, state.clockMin + 30);
      if (next !== undefined && next > state.clockMin && next < target) target = next;
      const notes = waitUntil(state, target);
      announceNotes(notes);
      persist();
      if (!maybeCloseDay()) renderHub();
    });
  }

  const endBtn = document.getElementById("btn-end-day");
  if (endBtn) {
    endBtn.addEventListener("click", () => {
      const pending = state.orders.filter((o) => o.status === "accepted").length;
      if (pending && state.clockMin < RULES.close && endBtn.dataset.confirm !== "1") {
        endBtn.dataset.confirm = "1";
        endBtn.textContent = "⚠️ Tienes " + pending + " entrega(s) pendiente(s): se cancelarán. Toca otra vez para cerrar";
        return;
      }
      endDay();
    });
  }
}

function renderMapOverlayBody(dayDef, acceptedOrders) {
  const here = MAP_NODES[state.location];
  const readyHere = acceptedOrders.find((o) => o.location === state.location);

  let bottomPanel = "";
  if (readyHere && !(state.selectedMapNode && state.selectedMapNode !== state.location)) {
    const prod = PRODUCTS[readyHere.productId];
    bottomPanel = `
      <div class="transport-sheet">
        <div class="transport-title">
          <span>🤝 Estás en ${here.name}</span>
          <span style="color:#86efac;">${formatBs(readyHere.price)}</span>
        </div>
        <div style="font-size:13px;color:#cbd5e1;">${readyHere.client} te espera por ${prod.emoji} ${prod.name}.</div>
        <button class="btn btn-green btn-block" id="btn-map-deliver" data-id="${readyHere.id}">Entregar pedido ahora</button>
      </div>
    `;
  } else if (state.selectedMapNode && state.selectedMapNode !== state.location) {
    const dest = MAP_NODES[state.selectedMapNode];
    const opts = getCurrentRoutes(state.selectedMapNode);
    const optHtml = opts
      .map((opt) => {
        const canAfford = state.money >= opt.cost;
        const disabled = !opt.available || !canAfford;
        const priceLabel = opt.cost === 0 ? "Gratis" : formatBs(opt.cost);
        return `
          <button class="t-opt" data-mode="${opt.mode}" data-cost="${opt.cost}" data-mins="${opt.mins}" data-color="${opt.lineColor || ""}" ${disabled ? "disabled" : ""}>
            <div class="t-opt-left">
              <div class="t-opt-name">${opt.emoji} ${opt.label}</div>
              <div class="t-opt-sub">${!canAfford && opt.available ? "No te alcanza el pasaje" : opt.subtitle}</div>
              ${opt.risk && opt.available ? `<div class="t-risk ${opt.mode === "caminar" && weatherInfo(state).id === "granizada" ? "hail" : ""}">⚠️ ${opt.risk}</div>` : ""}
            </div>
            <div class="t-opt-right">
              <div>${priceLabel}</div>
              <div style="color:#94a3b8;font-weight:700;">+${opt.mins} min</div>
            </div>
          </button>
        `;
      })
      .join("");

    bottomPanel = `
      <div class="transport-sheet">
        <div class="transport-title">
          <span>Ir a ${dest.name}</span>
          <button class="btn btn-ghost btn-sm" id="btn-close-sheet">✕</button>
        </div>
        <div class="sheet-weather" id="sheet-weather">${weatherSummary()}</div>
        <div class="transport-opts">${optHtml}</div>
      </div>
    `;
  } else {
    bottomPanel = `
      <div class="map-banner">
        <span>📍 Estás en <strong>${here.name}</strong>. Toca un punto en el mapa 3D para viajar.</span>
      </div>
    `;
  }

  return `
    <div class="map-banner" id="map-weather">
      <span>${weatherSummary()}<br>🏔️ La Paz 3D · ${acceptedOrders.length > 0 ? `${acceptedOrders.length} entrega(s) pendiente(s)` : "Acepta pedidos en Chats"}</span>
    </div>
    ${state.parcel && state.location === PARCEL.location && !(state.selectedMapNode && state.selectedMapNode !== state.location) ? renderParcelCard(true) : ""}
    ${bottomPanel}
  `;
}

function wireMapEvents() {
  const closeBtn = document.getElementById("btn-close-sheet");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      sfx.click();
      state.selectedMapNode = null;
      renderHub();
    });
  }
  const delBtn = document.getElementById("btn-map-deliver");
  if (delBtn) {
    delBtn.addEventListener("click", () => {
      sfx.click();
      startDelivery(delBtn.dataset.id);
    });
  }
  uiRoot.querySelectorAll(".t-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      const cost = Number(btn.dataset.cost);
      const mins = Number(btn.dataset.mins);
      const lineColor = btn.dataset.color || "#ef4444";
      if (state.money < cost) return;
      sfx.click();
      startTravel(state.selectedMapNode, mode, cost, mins, lineColor);
    });
  });
}

function parcelContents(items) {
  return Object.entries(items).map(([k, n]) => PRODUCTS[k].emoji + " " + n + "× " + PRODUCTS[k].name).join(", ");
}

function parcelTime(at) {
  const day = Math.floor(at / 1440);
  const minute = at % 1440;
  if (minute >= RULES.close || day > state.dayIndex) {
    const next = minute >= RULES.close ? day + 1 : day;
    const t = minute >= RULES.close || minute < RULES.dayStart ? RULES.dayStart : minute;
    return (next === state.dayIndex + 1 ? "mañana " : "Día " + (next + 1) + " ") + formatClock(t);
  }
  return "~" + formatClock(minute);
}

function parcelHeadline() {
  if (!state.parcel) return "";
  const ready = parcelItems(state, true);
  if (Object.keys(ready).length) return "Tu encomienda está lista en Correos";
  const first = Math.min(...state.parcel.shipments.map((sh) => sh.readyAt));
  return "Tu encomienda llega a Correos " + parcelTime(first);
}

function renderParcelCard(compact = false) {
  if (!state.parcel) return "";
  const ready = parcelItems(state, true);
  const hasReady = Object.keys(ready).length > 0;
  const here = state.location === PARCEL.location;
  const pending = state.parcel.shipments.filter((sh) => !shipmentReady(state, sh));
  let actions = "";
  if (here) {
    if (hasReady) {
      const partial = pending.length > 0;
      actions = '<button class="btn btn-green btn-block" data-parcel="pickup">📦 Recoger encomienda (+' + PARCEL.pickupMins + ' min de fila)</button>' +
        (partial ? '<div class="parcel-detail">Recoges lo que ya llegó; el resto queda en Correos.</div>' : "");
    } else {
      actions = '<button class="btn btn-green btn-block" disabled>📦 Recoger encomienda (+' + PARCEL.pickupMins + ' min de fila)</button>' +
        '<button class="btn btn-sky btn-block" data-parcel="wait">⏳ Esperar a que llegue la encomienda</button>';
    }
  } else {
    actions = '<button class="btn btn-sky btn-block" data-parcel="go">🗺️ Ir a Correos por la encomienda</button>';
  }
  const later = hasReady && pending.length
    ? '<div class="parcel-detail">Listo para recoger: ' + parcelContents(ready) + ". El resto llega " + parcelTime(Math.min(...pending.map((sh) => sh.readyAt))) + ".</div>"
    : "";
  return '<div class="parcel-card" id="parcel-' + state.hubTab + '">' +
    '<div class="parcel-title">📦 ' + (hasReady ? "Lista para recoger" : "En camino") + " · " + parcelHeadline() + "</div>" +
    '<div class="parcel-detail">Paquetería de Correos · ' + parcelContents(parcelItems(state)) + "</div>" + later +
    (compact ? "" : '<div class="parcel-detail"><strong>Don Gonza:</strong> ' + state.parcel.message + "</div>") +
    '<div class="parcel-actions">' + actions + "</div></div>";
}

function wireParcelEvents() {
  uiRoot.querySelectorAll("[data-parcel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.parcel;
      if (!state.parcel) return;
      sfx.click();
      if (act === "go") {
        state.hubTab = "map";
        state.selectedMapNode = PARCEL.location;
        sceneMgr.enterMap(getCurrentDayDef().bloqueo);
      } else if (act === "wait") {
        const pending = state.parcel.shipments.filter((sh) => !shipmentReady(state, sh));
        if (pending.length) {
          const first = Math.min(...pending.map((sh) => sh.readyAt));
          const target = Math.min(RULES.close, state.clockMin + Math.max(0, first - absTime(state)));
          announceNotes(waitUntil(state, target));
        }
      } else if (act === "pickup") {
        const res = pickupParcel(state);
        if (res) {
          sfx.cash();
          showToast("📦 ¡Encomienda recogida!", parcelContents(res.items) + " ya está en tu mochila.", "good");
          announceNotes(res.notes);
        }
      }
      persist();
      if (!maybeCloseDay()) renderHub();
    });
  });

  document.getElementById("hud-parcel")?.addEventListener("click", () => {
    sfx.click();
    state.hubTab = "bag";
    persist();
    renderHub();
  });
}

function renderBagBody() {
  const invCards = Object.values(PRODUCTS)
    .map((p) => {
      const qty = state.inventory[p.id] || 0;
      return `
        <div class="inv-item">
          <div class="inv-qty">${p.emoji} ${qty}</div>
          <div class="inv-name">${p.name}</div>
          <div class="inv-price">Venta: ${formatBs(p.salePrice)}</div>
        </div>
      `;
    })
    .join("");

  const shopItems = [
    {
      id: "pack",
      label: "📦 Pack Surtido (1 UFO + 1 Espada + 1 Cubo)",
      sub: "Ahorra Bs 7 comprando surtido",
      cost: 68,
    },
    ...Object.values(PRODUCTS).map((p) => ({
      id: p.id,
      label: `${p.emoji} 1× ${p.name}`,
      sub: `Docena mayorista: ${formatBs(p.wholesaleDozen)}`,
      cost: p.unitRestock,
    })),
  ];

  const shopHtml = shopItems
    .map(
      (it) => `
      <div class="shop-row">
        <div>
          <div style="font-size:13px;font-weight:800;">${it.label}</div>
          <div style="font-size:11px;color:#94a3b8;">${it.sub}</div>
        </div>
        <button class="btn btn-primary btn-sm" data-buy="${it.id}" data-cost="${it.cost}" ${state.money < it.cost ? "disabled" : ""}>
          ${formatBs(it.cost)}
        </button>
      </div>
    `
    )
    .join("");

  const achHtml =
    state.achievements.length > 0
      ? state.achievements.map((id) => `<span class="ach-pill">🏆 ${ACHIEVEMENTS[id]?.title || id}</span>`).join("")
      : `<div style="font-size:12px;color:#94a3b8;">Todavía sin logros. ¡Caza un fantasma o da cambio exacto de 200!</div>`;

  return `
    ${renderParcelCard(false)}
    <div class="card">
      <div class="card-h"><span>🎒 Tu mochila</span><span style="font-size:12px;color:#86efac;">${formatBs(state.money)}</span></div>
      <div class="inv-grid">${invCards}</div>
    </div>

    <div class="card">
      <div class="card-h"><span>📦 Don Gonza · Mayorista</span></div>
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">«Lleva surtido o docena nomás, joven, te sale más barato.» Tu compra llega a la paquetería de Correos en 60 min; recogerla toma 20 min. Las compras se juntan en una misma encomienda.</div>
      ${shopHtml}
    </div>

    <div class="card">
      <div class="card-h"><span>🏆 Logros (${state.achievements.length}/${Object.keys(ACHIEVEMENTS).length})</span></div>
      <div>${achHtml}</div>
    </div>

    <button class="btn btn-ghost btn-sm" id="btn-reset-save">🔄 Reiniciar partida desde cero</button>
  `;
}

function wireBagEvents() {
  uiRoot.querySelectorAll("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.buy;
      const cost = Number(btn.dataset.cost);
      if (state.money < cost) return;
      state.money = moneySum(state.money, -cost);
      state.dayStats.restock = moneySum(state.dayStats.restock, cost);
      state.totalStats.restock = moneySum(state.totalStats.restock, cost);
      const parcel = shipPurchase(state, id);
      showToast("📦 Don Gonza · Encomienda en camino", parcel.message, "good");
      sfx.cash();
      unlockAchievement(state, "gonza", (t, b, tone) => {
        sfx.achieve();
        showToast(t, b, tone);
      });
      persist();
      renderHub();
    });
  });

  document.getElementById("btn-reset-save").addEventListener("click", () => {
    clearState();
    state = null;
    renderTitle();
  });
}

// ==========================================
// TRAVEL MINIGAME
// ==========================================

function weatherSummary() {
  const w = weatherInfo(state);
  const base = `${w.emoji} ${w.desc}`;
  return w.forecast ? `${base} · <strong>${w.forecast}</strong>` : base;
}

function getCurrentRoutes(destId) {
  const w = weatherInfo(state);
  const opts = getRouteOptions(state.location, destId, getCurrentDayDef().bloqueo, w.id);
  for (const opt of opts) {
    if (opt.mode === "caminar") {
      const walk = walkingTime(state, opt.baseMins);
      opt.mins = walk.mins;
      opt.hail = walk.hail && opt.available;
      if (opt.hail && w.id !== "granizada") opt.risk = "Clima: comienza la granizada en el camino";
    }
  }
  return opts;
}

function gameAchievement(id) {
  unlockAchievement(state, id, (t, b, tone) => {
    sfx.achieve();
    showToast(t, b, tone);
  });
}

function startTravel(destId, mode, cost, mins, lineColor) {
  if (state.screen !== "hub") return;
  mapInput.down = null;
  mapInput.hover = null;
  mapInput.pressed = null;
  canvas.style.cursor = "";
  const route = getCurrentRoutes(destId).find((o) => o.mode === mode);
  if (!route || !route.available || state.money < route.cost) return;
  state.money = moneySum(state.money, -route.cost);
  state.dayStats.fares = moneySum(state.dayStats.fares, route.cost);
  state.totalStats.fares = moneySum(state.totalStats.fares, route.cost);
  const event = rollTripEvent(state, mode);
  const fromId = state.location;
  if (event && event.type === "trancadera") Object.assign(event, chooseTrancadera(state, fromId, destId));
  state.pendingTravel = {
    fromId, destId, mode, cost: route.cost, mins: route.mins, lineColor,
    event: event || (route.hail ? { type: "granizada", extraMins: 0, baseMins: route.baseMins } : null),
  };
  state.screen = "travel";
  persist();
  launchTravel();
}

function launchTravel() {
  const { mode, lineColor } = state.pendingTravel;

  sceneMgr.onMinigameEvent = (evt) => {
    if (evt === "coin") {
      sfx.coin();
    } else if (evt === "honk_clear") {
      sfx.coin();
      showToast("📯 ¡Paso libre!", "+Bs 0,10 propina por tocar bocina", "good");
    } else if (evt === "bump") {
      sfx.bump();
      const msg =
        mode === "teleferico"
          ? "¡Chispa! Te sacudió el viento (+3 min)"
          : mode === "minibus"
            ? "¡Baja pues chofer! Casi chocamos (+3 min)"
            : "¡Cuidado con el puesto! (+3 min)";
      showToast("Pequeño retraso", msg, "warn");
    }
  };

  sceneMgr.onMinigameUpdate = ({ progress, coins, bumps }) => {
    const fill = document.getElementById("mg-fill");
    const pct = document.getElementById("mg-pct");
    const coinEl = document.getElementById("mg-coins");
    if (fill) fill.style.width = `${Math.round(progress * 100)}%`;
    if (pct) pct.textContent = `${Math.round(progress * 100)}%`;
    if (coinEl) coinEl.textContent = "🪙 " + coins + " × " + formatBs(COIN_VALUE, true) + " = +" + formatBs(coinsToMoney(coins), true) + (bumps > 0 ? " · ⚠️ " + bumps : "");
  };

  sceneMgr.onMinigameComplete = ({ coins, bumps }) => {
    finishTravel(coins, bumps);
  };

  sceneMgr.startMinigame(mode, { lineColor, character: state.character });
  renderTravelHud();
}

function renderTravelHud() {
  const tr = state.pendingTravel;
  if (!tr) {
    state.screen = "hub";
    render();
    return;
  }
  const dest = MAP_NODES[tr.destId];
  const title =
    tr.mode === "teleferico"
      ? `🚡 En Teleférico a ${dest.short}`
      : tr.mode === "minibus"
        ? `🚐 En Minibús a ${dest.short}`
        : `🥾 Caminando a ${dest.short}`;

  const hint =
    tr.mode === "teleferico"
      ? "Desliza o toca ◀ ▶ ▲ ▼ para esquivar cables y recoger monedas"
      : tr.mode === "minibus"
        ? "Esquiva autos con ◀ ▶ y toca 📯 Bocina ante peatones"
        : "Esquiva puestos con ◀ ▶ por las calles de La Paz";

  let middleBtn = "";
  if (tr.mode === "teleferico") {
    middleBtn = `
      <div style="display:flex;gap:8px;">
        <button class="pad-btn" id="pad-up" style="flex:1;">▲ Subir</button>
        <button class="pad-btn" id="pad-down" style="flex:1;">▼ Bajar</button>
      </div>
    `;
  }

  uiRoot.innerHTML = `
    <div class="mg-hud" id="mg-touch-area">
      <div class="mg-top">
        <div class="mg-top-row">
          <span>${title}</span>
          <span id="mg-pct">0%</span>
        </div>
        <div class="mg-bar"><div class="mg-bar-fill" id="mg-fill"></div></div>
        <div class="mg-top-row" style="font-size:12px;color:#fde68a;">
          <span id="mg-coins">🪙 0 × Bs 0,10 = +Bs 0,00</span>
          <span>Llegada estimada: ${formatClock(state.clockMin + tr.mins)}</span>
        </div>
      </div>

      <div class="mg-controls">
        <div class="mg-hint">${hint}</div>
        ${middleBtn}
        <div class="mg-pad">
          <button class="pad-btn" id="pad-left">◀</button>
          ${
            tr.mode === "minibus"
              ? `<button class="pad-btn honk" id="pad-honk">📯 Bocina</button>`
              : `<button class="pad-btn" id="pad-mid" style="opacity:0.35;" disabled>●</button>`
          }
          <button class="pad-btn" id="pad-right">▶</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("pad-left").addEventListener("click", () => {
    sfx.click();
    sceneMgr.moveLane(-1);
  });
  document.getElementById("pad-right").addEventListener("click", () => {
    sfx.click();
    sceneMgr.moveLane(1);
  });
  const upBtn = document.getElementById("pad-up");
  if (upBtn) {
    upBtn.addEventListener("click", () => {
      sfx.click();
      sceneMgr.moveLevel(1);
    });
  }
  const downBtn = document.getElementById("pad-down");
  if (downBtn) {
    downBtn.addEventListener("click", () => {
      sfx.click();
      sceneMgr.moveLevel(0);
    });
  }
  const honkBtn = document.getElementById("pad-honk");
  if (honkBtn) {
    honkBtn.addEventListener("click", () => {
      sfx.honk();
      sceneMgr.triggerHonk();
    });
  }

  // Touch swipe controls on the whole minigame area
  const area = document.getElementById("mg-touch-area");
  let sx = 0;
  let sy = 0;
  area.addEventListener("touchstart", (e) => {
    if (e.touches.length === 0) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  area.addEventListener("touchend", (e) => {
    if (e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      sceneMgr.moveLane(dx > 0 ? 1 : -1);
    } else if (tr.mode === "teleferico") {
      sceneMgr.moveLevel(dy < 0 ? 1 : 0);
    }
  }, { passive: true });
}

function finishTravel(coins, bumps) {
  const tr = state.pendingTravel;
  state.pendingTravel = null;
  if (!tr) return;

  const beforeWeather = weatherInfo(state).id;
  const extraMins = Math.min(bumps * 3, 15);
  const event = tr.event || null;
  state.clockMin += tr.mins + extraMins + (event ? event.extraMins : 0);
  state.tripCount = (state.tripCount || 0) + 1;
  state.location = tr.destId;
  state.selectedMapNode = null;
  state.lastTripHailWalk = tr.mode === "caminar" && event?.type === "granizada";

  if (event) {
    state.eventCounts[event.type] = (state.eventCounts[event.type] || 0) + 1;
    if (event.type === "trancadera" && state.eventCounts.trancadera >= 2) gameAchievement("trancadera");
    if (event.type === "corte") gameAchievement("corte");
  }
  if (beforeWeather !== "granizada" && weatherInfo(state).id === "granizada" && event?.type !== "granizada") {
    showToast("🌨️ ¡Empezó la granizada!", "Caminar ahora toma el doble de tiempo.", "warn");
  }

  if (coins > 0) {
    const coinMoney = coinsToMoney(coins);
    state.money = moneySum(state.money, coinMoney);
    state.dayStats.tips = moneySum(state.dayStats.tips, coinMoney);
    state.totalStats.tips = moneySum(state.totalStats.tips, coinMoney);
  }

  // Combo paceño: teleférico + caminar!
  if (state.lastTransport === "teleferico" && tr.mode === "caminar") {
    state.money = moneySum(state.money, 3);
    state.dayStats.tips = moneySum(state.dayStats.tips, 3);
    state.totalStats.tips = moneySum(state.totalStats.tips, 3);
    unlockAchievement(state, "combo", (t, b, tone) => {
      sfx.achieve();
      showToast(t, b, tone);
    });
    showToast("⚡ Combo paceño", "Teleférico + caminata: +Bs 3 bonus", "good");
  }
  state.lastTransport = tr.mode;

  state.lastTripCoins = coins;

  if (event) {
    state.travelEvent = { ...event, bumps, mins: tr.mins, destId: tr.destId, coins };
    state.screen = "travelEvent";
    sceneMgr.mode = "idle";
    persist();
    render();
    return;
  }
  arriveAfterTravel(bumps);
}

function renderTravelEvent() {
  const ev = state.travelEvent;
  if (!ev) {
    state.screen = "hub";
    render();
    return;
  }
  const def = TRIP_EVENTS[ev.type];
  const ch = CHARACTERS[state.character];
  const dest = MAP_NODES[ev.destId];
  const traffic = trancaderaView(state, ev);
  const art = traffic ? traffic.art : "assets/story/" + ev.type + "-" + ch.id + ".jpg";
  const detail = ev.type === "granizada"
    ? `Caminata a ${dest.short}: ${ev.mins} min (con sol, ${ev.baseMins} min). La mercadería sigue a salvo.`
    : `Demora adicional: +${ev.extraMins} min. Llegaste a ${dest.short} a las ${formatClock(state.clockMin)}.`;

  uiRoot.innerHTML = `
    <div class="screen" id="travel-event" data-event="${ev.type}">
      <div class="story-wrap">
        <div class="story-art event-art">
          <span class="story-tag alert">${def.tag}</span>
          <img class="event-bg" src="${art}" alt="" aria-hidden="true">
          <div class="event-picture">
          <img class="event-main" src="${art}" alt="${def.title} — ${ch.name}">
          ${traffic ? '<div class="street-sign" id="street-sign">📍 ' + traffic.sign + "</div>" : ""}
          </div>
        </div>
        <div class="story-box">
          <div>
            <div class="speaker-row">
              <img class="speaker-avatar" src="${ch.portrait}" alt="${ch.name}">
              <div>
                <div style="font-size:12px;color:#94a3b8;font-weight:700;">${ch.name}</div>
                <h2 class="story-title">${def.title}</h2>
              </div>
            </div>
            <p class="story-text" style="font-size:18px;">«${traffic ? traffic.text : def[ch.id]}»</p>
            <div class="story-note" style="margin-top:14px;">🕒 ${detail}</div>
            ${(ev.coins > 0) ? '<div class="story-note" id="trip-coin-result" style="margin-top:8px;">🪙 ' + ev.coins + (ev.coins === 1 ? " moneda" : " monedas") + " × " + formatBs(COIN_VALUE, true) + " = +" + formatBs(coinsToMoney(ev.coins), true) + " · Caja: " + formatBs(state.money) + "</div>" : ""}
          </div>
          <button class="btn btn-primary btn-block" id="btn-event-continue">Continuar</button>
        </div>
      </div>
    </div>
  `;
  document.getElementById("btn-event-continue").addEventListener("click", () => {
    if (state.screen !== "travelEvent") return;
    sfx.click();
    state.travelEvent = null;
    arriveAfterTravel(ev.bumps || 0);
  });
}

function arriveAfterTravel(bumps) {
  const coins = state.lastTripCoins || 0;
  state.lastTripCoins = 0;
  if (coins > 0) {
    showToast(
      "🪙 Resultado del viaje: +" + formatBs(coinsToMoney(coins), true),
      coins + (coins === 1 ? " moneda" : " monedas") + " × " + formatBs(COIN_VALUE, true) + " · Caja: " + formatBs(state.money),
      "good"
    );
  }
  announceNotes(refreshOrders(state));
  // Check if there is an accepted order at this destination
  const orderHere = state.orders.find(
    (o) => o.status === "accepted" && o.location === state.location
  );
  if (orderHere) {
    sfx.cash();
    startDelivery(orderHere.id, bumps);
    return;
  }
  sfx.click();
  state.screen = "hub";
  state.hubTab = "map";
  sceneMgr.enterMap(getCurrentDayDef().bloqueo);
  persist();
  if (!maybeCloseDay()) render();
}

// ==========================================
// DELIVERY SCENE
// ==========================================


function startDelivery(orderId, travelBumps = 0) {
  state.activeDeliveryId = orderId;
  if (state.deliveryArrivalMin == null || state.deliveryFor !== orderId) {
    state.deliveryArrivalMin = state.clockMin;
    state.deliveryFor = orderId;
  }
  state.lastTravelBumps = travelBumps;
  state.screen = "delivery";
  persist();
  renderDelivery();
}

function leaveDelivery() {
  state.activeDeliveryId = null;
  state.deliveryArrivalMin = null;
  state.deliveryFor = null;
  state.screen = "hub";
  state.hubTab = "chats";
  persist();
  if (!maybeCloseDay()) render();
}

function renderDelivery() {
  const order = state.orders.find((o) => o.id === state.activeDeliveryId);
  if (!order || order.status !== "accepted") {
    state.screen = "hub";
    render();
    return;
  }
  const prod = PRODUCTS[order.productId];
  const loc = MAP_NODES[order.location];
  const ch = CHARACTERS[state.character];
  const ws = windowStatus(order, state.clockMin);
  const arrived = state.deliveryArrivalMin ?? state.clockMin;
  const onTime = ws === "ontime";
  const baseTip = onTime ? (order.urgent ? 8 : Math.max(2, 5 - (state.lastTravelBumps || 0))) : 0;

  const pill = {
    early: "⏳ Temprano",
    ontime: "✅ En ventana",
    late: "⏰ Tarde",
    verylate: "🚫 Muy tarde",
  }[ws];

  let clientQuote = "";
  let choices = [];
  const leaveBtn = {
    id: "leave",
    label: "🚶 Irte y volver después (el pedido sigue aceptado)",
    cls: "btn-ghost",
    run: () => leaveDelivery(),
  };

  if (ws === "verylate") {
    clientQuote = "«¿Recién apareces, casero? Ya lo compré en otro lado. Otra vez será…»";
    choices = [{
      id: "cancel",
      label: "😞 Aceptar la cancelación (−0,5★, el producto vuelve a tu mochila)",
      cls: "btn-red",
      run: () => {
        cancelVeryLate(state, order);
        sfx.bump();
        showToast("Pedido cancelado", order.client + " ya no te espera. −0,5★.", "warn");
        leaveDelivery();
      },
    }];
  } else if (ws === "early") {
    clientQuote = "«Todavía no salgo, casero. Espérame nomás, llego a las " + formatClock(order.windowStart) + ".»";
    choices = [
      {
        id: "wait",
        label: "⏳ Esperar hasta las " + formatClock(order.windowStart) + " (+" + (order.windowStart - state.clockMin) + " min)",
        cls: "btn-primary",
        run: () => {
          const notes = waitUntil(state, order.windowStart);
          announceNotes(notes);
          persist();
          renderDelivery();
        },
      },
      leaveBtn,
    ];
  } else if (order.archetype === "caserita") {
    clientQuote = "«¡Hola casero! Lindo el " + prod.name + "... pero rebájame pues, dame en " + formatBs(order.price - 8) + " nomás.»";
    choices = [
      {
        id: "firm",
        label: "😎 Defender precio (" + formatBs(order.price) + ") con sonrisa",
        cls: "btn-primary",
        run: () => {
          unlockAchievement(state, "regateo", (t, b, tone) => { sfx.achieve(); showToast(t, b, tone); });
          completeDelivery(order, order.price, baseTip, 0.2, "«¡Uy qué duro eres, joven! Ya pues, toma completo.»");
        },
      },
      {
        id: "discount",
        label: "🤝 Hacer rebajita (" + formatBs(order.price - 8) + ", +0.3★)",
        cls: "btn-green",
        run: () => completeDelivery(order, order.price - 8, Math.min(baseTip, 2), 0.3, "«¡Así me gusta! Te voy a recomendar a mis comadres.»"),
      },
    ];
  } else if (order.archetype === "billete200") {
    const neededChange = 200 - order.price;
    const hasChange = state.money >= neededChange;
    clientQuote = "«Aquí tienes, joven... solo tengo billete de Bs 200. ¿Tienes cambio de " + formatBs(neededChange) + "?»";
    if (hasChange) {
      choices = [{
        id: "exact",
        label: "💵 Dar cambio exacto" + (onTime ? " (+Bs 5 propina)" : ""),
        cls: "btn-green",
        run: () => {
          unlockAchievement(state, "cambio", (t, b, tone) => { sfx.achieve(); showToast(t, b, tone); });
          completeDelivery(order, order.price, onTime ? 5 : 0, 0.3, "«¡Qué listo! Siempre con cambio, toma para tu pasaje.»");
        },
      }];
    } else {
      choices = [{
        id: "kiosk",
        label: "🏃 Buscar cambio en el kiosco (+20 min, sin propina)",
        cls: "btn-primary",
        run: () => {
          state.clockMin += 20;
          announceNotes(refreshOrders(state));
          completeDelivery(order, order.price, 0, 0.1, "«Uf, gracias por conseguir cambio en la tienda.»");
        },
      }];
    }
  } else if (order.archetype === "atrasado") {
    clientQuote = "«¡Perdón casero! Ya estoy llegando, 5 minutitos nomás (en realidad son 30 min)...»";
    choices = [
      {
        id: "wait",
        label: "⏳ Esperar 30 min (cobras " + formatBs(order.price) + (onTime ? " + propina si sigues en ventana" : "") + ")",
        cls: "btn-green",
        run: () => {
          state.clockMin += 30;
          announceNotes(refreshOrders(state));
          unlockAchievement(state, "atrasado", (t, b, tone) => { sfx.achieve(); showToast(t, b, tone); });
          completeDelivery(order, order.price, 4, 0.3, "«¡Mil gracias por esperarme! Toma una propinita.»");
        },
      },
      {
        id: "leave",
        label: "🚶 Irte y cancelar (−0.3★, ahorras tiempo)",
        cls: "btn-ghost",
        run: () => {
          order.status = "cancelled";
          order.finishedAt = state.clockMin;
          state.dayStats.missed += 1;
          state.totalStats.missed += 1;
          adjustReputation(state, -0.3);
          showToast("Pedido cancelado", "Ahorraste 30 min pero bajó tu reputación.", "warn");
          leaveDelivery();
        },
      },
    ];
  } else {
    clientQuote = onTime
      ? "«¡Llegaste justo en la hora a " + loc.short + "! Qué buen servicio, casero.»"
      : "«Llegaste tarde, casero… pero igual me lo llevo. Eso sí, propina no hay.»";
    choices = [{
      id: "handoff",
      label: "🤝 Entregar " + prod.emoji + " y cobrar " + formatBs(order.price) + (baseTip > 0 ? " (+" + formatBs(baseTip) + " propina)" : ""),
      cls: "btn-green",
      run: () => completeDelivery(order, order.price, baseTip, onTime ? 0.2 : 0, onTime ? "¡Entrega dentro de la ventana!" : "Entrega tarde: sin propina."),
    }];
  }

  const lateNote = ws === "late"
    ? '<div class="story-note">⏰ Llegaste después de las ' + formatClock(order.windowEnd) + ': sin propina. Si pasas de las ' + formatClock(order.windowEnd + RULES.lateGrace) + ", el cliente cancela.</div>"
    : "";
  const hailNote = state.lastTripHailWalk && arrived > order.windowEnd && ws !== "early"
    ? '<div class="story-note">🌨️ Llegaste tarde caminando con granizada: −0,2★ extra.</div>'
    : "";

  uiRoot.innerHTML =
    '<div class="screen"><div class="delivery-wrap"><div style="display:flex;flex-direction:column;gap:14px;">' +
    '<div class="phone-header"><div class="phone-brand">📍 Entrega en ' + loc.name + '</div><div class="pill ' + (onTime ? "pill-money" : "pill-alert") + '">' + pill + " (" + formatClock(state.clockMin) + ")</div></div>" +
    '<div class="card"><div class="speaker-row"><div class="speaker-emoji">' + order.emoji + "</div><div>" +
    '<div style="font-size:17px;font-weight:900;">' + order.client + (order.urgent ? ' <span class="urgent-badge">⚡ URGENTE</span>' : "") + "</div>" +
    '<div style="font-size:12px;color:#94a3b8;">' + order.archetypeLabel + " · " + prod.emoji + " " + order.qty + "× " + prod.name + "</div></div></div>" +
    '<div class="chat-bubble" style="margin-top:12px;font-size:15px;">' + clientQuote + "</div>" +
    '<div class="order-meta" style="margin-top:8px;"><span class="meta-chip warn">⏰ Ventana ' + windowLabel(order) + "</span><span class=\"meta-chip\">💵 " + formatBs(order.price) + "</span></div></div>" +
    lateNote + hailNote +
    '<div class="card" style="display:flex;align-items:center;gap:12px;"><img class="speaker-avatar" src="' + ch.portrait + '" alt="' + ch.name + '">' +
    '<div style="font-size:13px;color:#cbd5e1;"><strong>' + ch.name + ":</strong> Tienes <strong>" + formatBs(state.money) + "</strong> en caja.</div></div></div>" +
    '<div style="display:flex;flex-direction:column;gap:10px;">' +
    choices.map((c, idx) => '<button class="btn ' + c.cls + ' btn-block" data-choice="' + idx + '">' + c.label + "</button>").join("") +
    "</div></div></div>";

  uiRoot.querySelectorAll("[data-choice]").forEach((btn) => {
    btn.addEventListener("click", () => choices[Number(btn.dataset.choice)].run());
  });
}

function completeDelivery(order, saleAmount, tipAmount, repDelta, feedbackMsg) {
  sfx.cash();
  const arrived = state.deliveryArrivalMin ?? state.clockMin;
  const res = finishDelivery(state, order, saleAmount, tipAmount, repDelta, state.clockMin);
  if (state.lastTripHailWalk) gameAchievement("granizada");
  if ((state.onTimeCount || 0) >= 5) gameAchievement("suiza");
  state.activeDeliveryId = null;
  state.deliveryArrivalMin = null;
  state.deliveryFor = null;
  showToast("+" + formatBs(moneySum(saleAmount, res.tipAmount)), feedbackMsg + (res.onTime ? "" : " (fuera de ventana: sin propina)"), "good");
  state.screen = "hub";
  state.hubTab = "chats";
  persist();
  if (!maybeCloseDay()) render();
}


function renderDaySummary() {
  const dayDef = getCurrentDayDef();
  const ds = state.dayStats;
  const fixed = ds.fixed || 0;
  const net = moneySum(ds.sales, ds.tips, -ds.fares, -ds.restock, -fixed);
  const isLastDay = state.dayIndex >= DAYS.length - 1;
  const nw = netWorth(state);
  const verdict = evaluateEndOfDay(state);
  const debt = state.money < 0;
  const cancelled = (state.dayResult && state.dayResult.cancelled) || [];

  uiRoot.innerHTML =
    '<div class="screen"><div class="delivery-wrap"><div style="display:flex;flex-direction:column;gap:14px;">' +
    '<div><span class="pill pill-clock">RESUMEN · DÍA ' + dayDef.day + ' DE 3 · cierre ' + formatClock(RULES.close) + '</span>' +
    '<h1 class="screen-h1" style="margin-top:8px;">' + dayDef.title + '</h1>' +
    '<p class="screen-sub">Entregas hoy: <strong>' + ds.deliveries + '</strong> · Reputación: <strong style="color:#fde68a;">★ ' + state.reputation.toFixed(1) + '</strong></p></div>' +
    '<div class="card summary-table">' +
    '<div class="sum-row"><span>Ventas del día</span><span style="color:#86efac;">+' + formatBs(ds.sales) + '</span></div>' +
    '<div class="sum-row"><span>Propinas y bonos</span><span style="color:#fde68a;">+' + formatBs(ds.tips) + '</span></div>' +
    '<div class="sum-row"><span>Pasajes</span><span style="color:#fca5a5;">−' + formatBs(ds.fares) + '</span></div>' +
    '<div class="sum-row"><span>Compras a Don Gonza</span><span style="color:#fca5a5;">−' + formatBs(ds.restock) + '</span></div>' +
    '<div class="sum-row"><span>🏠 Alquiler del cuarto + comida</span><span style="color:#fca5a5;">−' + formatBs(fixed) + '</span></div>' +
    '<div class="sum-row total"><span>Balance del día</span><span>' + (net >= 0 ? "+" : "−") + formatBs(Math.abs(net)) + '</span></div></div>' +
    (cancelled.length ? '<div class="story-note">🚫 Al cierre quedaron sin entregar: ' + cancelled.map((o) => o.client).join(", ") + ' (−0,4★ cada uno).</div>' : "") +
    (state.parcel ? '<div class="story-note">📦 Tu encomienda sigue guardada: ' + parcelContents(parcelItems(state)) + ". Puedes recogerla en Correos. Su valor cuenta en tu patrimonio.</div>" : "") +
    '<div class="card" style="font-size:13px;color:#cbd5e1;line-height:1.5;">' +
    (debt ? '📕 <strong style="color:#fca5a5;">Le debes ' + formatBs(-state.money) + ' a Don Gonza.</strong> Se descuenta de tus próximas ventas.<br>' : '💰 Caja: <strong style="color:#86efac;">' + formatBs(state.money) + '</strong><br>') +
    '📊 Patrimonio (caja + mercadería): <strong>' + formatBs(nw) + '</strong> · Meta del capítulo: <strong>' + formatBs(RULES.target) + '</strong><br>' +
    '★ Reputación: <strong>' + state.reputation.toFixed(1) + '</strong> · mínima para ganar: ' + RULES.winRep.toFixed(1) + ' · si baja de ' + RULES.loseRep.toFixed(1) + ', pierdes' +
    '</div></div>' +
    '<button class="btn btn-primary btn-block" id="btn-next-day">' +
    (verdict.result === "lose" ? "📋 Ver resultado" : isLastDay ? "🎉 Ver cierre del Capítulo 1" : "🌅 Empezar Día " + (dayDef.day + 1)) +
    '</button></div></div>';

  document.getElementById("btn-next-day").addEventListener("click", () => {
    sfx.click();
    if (verdict.result === "lose") {
      state.lossReason = verdict.reason;
      state.screen = "lose";
      persist();
      render();
      return;
    }
    if (isLastDay) {
      const margin = nw - RULES.target;
      if (margin < 20) gameAchievement("salve");
      state.screen = "chapterEnd";
      sfx.achieve();
    } else {
      state.dayIndex += 1;
      state.clockMin = RULES.dayStart;
      state.location = "casa";
      state.lastTransport = null;
      state.lastTripHailWalk = false;
      state.selectedMapNode = null;
      state.dayStats = emptyDayStats();
      state.dayResult = null;
      state.orders = startDayOrders(state.dayIndex);
      announceNotes(refreshOrders(state));
      state.screen = "story";
      state.daySnapshot = snapshot(state);
    }
    persist();
    render();
  });
}

function renderLose() {
  const reason = state.lossReason;
  const nw = netWorth(state);
  const text = reason === "reputacion"
    ? "«Nadie te quiere comprar… tus clientes se fueron donde la competencia.»"
    : "«No llegaste a la meta de " + formatBs(RULES.target) + " de patrimonio. Te toca volver a vender en la feria de tu tía.»";
  uiRoot.innerHTML =
    '<div class="screen" id="lose-screen"><div class="delivery-wrap"><div style="display:flex;flex-direction:column;gap:14px;">' +
    '<div><span class="pill pill-alert">CAPÍTULO 1 · NO SUPERADO</span>' +
    '<h1 class="screen-h1" style="margin-top:10px;">😵 Te toca volver a vender en la feria de tu tía</h1>' +
    '<p class="story-text">' + text + '</p></div>' +
    '<div class="card summary-table">' +
    '<div class="sum-row"><span>Día</span><span>' + (state.dayIndex + 1) + ' de 3</span></div>' +
    '<div class="sum-row"><span>Patrimonio</span><span>' + formatBs(nw) + ' / meta ' + formatBs(RULES.target) + '</span></div>' +
    '<div class="sum-row"><span>Caja</span><span>' + (state.money < 0 ? "Debes " + formatBs(-state.money) : formatBs(state.money)) + '</span></div>' +
    '<div class="sum-row"><span>Reputación</span><span>★ ' + state.reputation.toFixed(1) + '</span></div>' +
    '<div class="sum-row"><span>Entregas totales</span><span>' + state.totalStats.deliveries + '</span></div>' +
    '</div>' +
    '<div class="story-note">💡 Consejo: acepta solo lo que alcanzas a entregar dentro de su ventana, usa el teleférico cuando haya bloqueo o lluvia y no dejes pedidos aceptados al cierre de las 20:00.</div>' +
    '</div><div style="display:flex;flex-direction:column;gap:10px;">' +
    '<button class="btn btn-primary btn-block" id="btn-retry-day">🔁 Reintentar el último día</button>' +
    '<button class="btn btn-ghost btn-block" id="btn-restart-chapter">🔄 Empezar el capítulo de nuevo</button>' +
    '</div></div></div>';

  document.getElementById("btn-retry-day").addEventListener("click", () => {
    sfx.click();
    const snap = state.daySnapshot;
    if (snap) {
      const keepAch = state.achievements;
      state = JSON.parse(JSON.stringify(snap));
      state.daySnapshot = JSON.parse(JSON.stringify(snap));
      state.achievements = Array.from(new Set([...(state.achievements || []), ...keepAch]));
      state.screen = "story";
      state.lossReason = null;
    } else {
      clearState();
      state = createInitialState(state.character);
    }
    persist();
    render();
  });
  document.getElementById("btn-restart-chapter").addEventListener("click", () => {
    sfx.click();
    const ch = state.character;
    clearState();
    state = createInitialState(ch);
    persist();
    render();
  });
}

function renderChapterEnd() {
  const ch = CHARACTERS[state.character];
  const ts = state.totalStats;
  const achHtml =
    state.achievements.length > 0
      ? state.achievements.map((id) => `<span class="ach-pill">🏆 ${ACHIEVEMENTS[id]?.title || id}</span>`).join("")
      : `<span style="font-size:12px;color:#94a3b8;">¡Vuelve a jugar para desbloquear logros!</span>`;

  uiRoot.innerHTML = `
    <div class="screen">
      <div class="story-wrap">
        <div class="story-art">
          <span class="story-tag">CAPÍTULO 1 COMPLETADO</span>
          <img src="${ch.choiceArt}" alt="${ch.name} en La Paz">
        </div>
        <div class="story-box">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <h1 class="story-title" style="font-size:22px;">«Ya somos emprendedores, falta nomás el local.»</h1>
              <p class="story-text" style="margin-top:6px;">
                ¡Gran semana, <strong>${ch.name}</strong>! Completaste la versión 0.2.5 de <strong>Caserito: La Paz</strong>.
              </p>
            </div>

            <div class="card summary-table">
              <div class="sum-row"><span>Entregas totales</span><span>${ts.deliveries}</span></div>
              <div class="sum-row"><span>Ventas + Propinas</span><span style="color:#86efac;">${formatBs(moneySum(ts.sales, ts.tips))}</span></div>
              <div class="sum-row"><span>Pasajes gastados</span><span style="color:#fca5a5;">-${formatBs(ts.fares)}</span></div>
              <div class="sum-row"><span>Reputación final</span><span style="color:#fde68a;">★ ${state.reputation.toFixed(1)} / 5.0</span></div>
              <div class="sum-row total"><span>Billetera final</span><span>${formatBs(state.money)}</span></div>
            </div>

            <div>
              <div style="font-size:12px;font-weight:800;color:#94a3b8;margin-bottom:4px;">LOGROS DESBLOQUEADOS</div>
              <div>${achHtml}</div>
            </div>
          </div>

          <button class="btn btn-primary btn-block" id="btn-replay">🔄 Jugar de nuevo</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById("btn-replay").addEventListener("click", () => {
    sfx.click();
    clearState();
    state = null;
    renderTitle();
  });
}

// Keyboard support for desktop testing & play
window.addEventListener("keydown", (e) => {
  if (!state || state.screen !== "travel") return;
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") sceneMgr.moveLane(-1);
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") sceneMgr.moveLane(1);
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") sceneMgr.moveLevel(1);
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") sceneMgr.moveLevel(0);
  if (e.key === " ") {
    e.preventDefault();
    sfx.honk();
    sceneMgr.triggerHonk();
  }
});

// Boot
renderTitle();
