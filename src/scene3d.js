import * as THREE from "three";
import { MAP_NODES } from "./data.js";

function makeIllimani() {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x5c6b82, flatShading: true });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff, flatShading: true });

  // Multi-peak Illimani silhouette (3 main peaks + shoulders)
  const peaks = [
    { x: -7.5, y: 5.5, z: -2, r: 6.2, h: 11.5 },
    { x: -1.5, y: 7.2, z: -1, r: 7.5, h: 15.0 },
    { x: 5.2, y: 6.2, z: -1.5, r: 6.8, h: 13.0 },
    { x: 11.5, y: 4.5, z: -2.5, r: 5.5, h: 9.2 },
    { x: -13.0, y: 4.0, z: -3.0, r: 5.2, h: 8.5 },
  ];
  for (const p of peaks) {
    const base = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 6), rockMat);
    base.position.set(p.x, p.y - p.h * 0.2, p.z);
    g.add(base);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.56, p.h * 0.52, 6), snowMat);
    cap.position.set(p.x, p.y + p.h * 0.06, p.z);
    g.add(cap);
  }
  return g;
}

function makeCabin(colorHex = 0xef4444) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 1.35), bodyMat);
  g.add(body);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.42, 1.05), glassMat);
  glass.position.y = 0.08;
  g.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 1.25), metalMat);
  roof.position.y = 0.5;
  g.add(roof);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6), metalMat);
  arm.position.y = 0.88;
  g.add(arm);
  return g;
}

function makeMinibus(stripeHex = 0x0284c7) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const stripeMat = new THREE.MeshLambertMaterial({ color: stripeHex });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 2.35), whiteMat);
  body.position.y = 0.65;
  g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.29, 0.22, 2.37), stripeMat);
  stripe.position.y = 0.52;
  g.add(stripe);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.34, 1.95), glassMat);
  win.position.set(0, 0.88, -0.05);
  g.add(win);

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  [[-0.6, 0.24, 0.7], [0.6, 0.24, 0.7], [-0.6, 0.24, -0.7], [0.6, 0.24, -0.7]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(x, y, z);
    g.add(w);
  });
  return g;
}

function makeWalker(characterId) {
  const g = new THREE.Group();
  const jacket = new THREE.MeshLambertMaterial({ color: characterId === "vale" ? 0x6b705c : 0xb07d4f });
  const jeans = new THREE.MeshLambertMaterial({ color: 0x1d4ed8 });
  const pack = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xd69e72 });
  const hairMat = new THREE.MeshLambertMaterial({ color: characterId === "vale" ? 0x261c15 : 0x1e293b });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.35), jeans);
  legs.position.y = 0.3;
  g.add(legs);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.65, 0.38), jacket);
  torso.position.y = 0.9;
  g.add(torso);
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.28), pack);
  backpack.position.set(0, 0.92, 0.28);
  g.add(backpack);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), headMat);
  head.position.y = 1.45;
  g.add(head);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), hairMat);
  top.position.y = 1.68;
  g.add(top);
  return g;
}

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b3a5c);
    this.scene.fog = new THREE.Fog(0x284b6e, 18, 62);

    this.camera = new THREE.PerspectiveCamera(52, 0.5, 0.1, 140);

    const hemi = new THREE.HemisphereLight(0xfff4d6, 0x334155, 1.05);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffeed4, 1.15);
    sun.position.set(12, 22, 10);
    this.scene.add(sun);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.mode = "idle"; // idle | map | teleferico | minibus | caminar
    this.time = 0;
    this.lastTs = performance.now();
    this.rafId = null;

    // Map state
    this.mapCabins = [];
    this.mapBeacons = {};
    this.mapBloqueoGroup = null;

    // Minigame state
    this.mg = null;
    this.onMinigameUpdate = null;
    this.onMinigameEvent = null;
    this.onMinigameComplete = null;

    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.loop = this.loop.bind(this);
    this.rafId = requestAnimationFrame(this.loop);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 390;
    const h = parent.clientHeight || 844;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  clearWorld() {
    this.mapMarkers = {};
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.mapCabins = [];
    this.mapBeacons = {};
    this.mapBloqueoGroup = null;
    this.mg = null;
  }

  enterMap(bloqueoActive = false) {
    this.clearWorld();
    this.mode = "map";
    this.scene.background = new THREE.Color(0x2b5876);
    this.scene.fog = new THREE.Fog(0x3a6a8a, 16, 48);

    // Valley floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshLambertMaterial({ color: 0x3b4d3f })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.35;
    this.worldGroup.add(floor);

    // Hillside terracotta blocks (La Paz laderas)
    const houseColors = [0xc26d4a, 0xd98a5b, 0xb55d3c, 0xd6a16c, 0x9c4f3b];
    for (let i = 0; i < 65; i++) {
      const ang = (i / 65) * Math.PI * 2;
      const rad = 4.6 + (i % 5) * 0.95;
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad * 0.85;
      const bh = 0.5 + ((i * 7) % 10) * 0.14;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, bh, 0.65),
        new THREE.MeshLambertMaterial({ color: houseColors[i % houseColors.length] })
      );
      b.position.set(bx, bh * 0.5 - 0.35 + (rad - 4.4) * 0.12, bz);
      this.worldGroup.add(b);
    }

    // Central downtown avenue (Av. Mariscal Santa Cruz)
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const ave = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 7.6), roadMat);
    ave.position.set(-0.3, -0.28, -0.2);
    ave.rotation.y = 0.25;
    this.worldGroup.add(ave);

    const branch = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 0.7), roadMat);
    branch.position.set(1.2, -0.28, 1.3);
    branch.rotation.y = -0.45;
    this.worldGroup.add(branch);

    // Illimani in background
    const illimani = makeIllimani();
    illimani.position.set(1.5, -1.2, -16.5);
    illimani.scale.setScalar(0.85);
    this.worldGroup.add(illimani);

    // Teleférico lines between stations
    const lines = [
      { from: "casa", to: "estacion_central", color: 0xef4444 },
      { from: "estacion_central", to: "camacho", color: 0x38bdf8 },
      { from: "camacho", to: "san_miguel", color: 0x10b981 },
      { from: "casa", to: "san_miguel", color: 0xeab308 },
    ];
    for (const l of lines) {
      const a = new THREE.Vector3(...MAP_NODES[l.from].pos).add(new THREE.Vector3(0, 1.15, 0));
      const b = new THREE.Vector3(...MAP_NODES[l.to].pos).add(new THREE.Vector3(0, 1.15, 0));
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: l.color }));
      this.worldGroup.add(line);

      const cab = makeCabin(l.color);
      cab.scale.setScalar(0.28);
      this.worldGroup.add(cab);
      this.mapCabins.push({ mesh: cab, a, b, phase: Math.random() });
    }

    // Node pedestals & beacons
    for (const [id, node] of Object.entries(MAP_NODES)) {
      const col = node.hasTeleferico ? (node.lineColor || "#f59e0b") : "#f97316";
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.52, 0.35, 8),
        new THREE.MeshLambertMaterial({ color: col })
      );
      ped.position.set(node.pos[0], node.pos[1] - 0.2, node.pos[2]);
      this.worldGroup.add(ped);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshLambertMaterial({ color: 0xfef08a, emissive: 0x78350f })
      );
      beacon.position.set(node.pos[0], node.pos[1] + 0.55, node.pos[2]);
      this.worldGroup.add(beacon);
      this.mapBeacons[id] = beacon;
      ped.userData.mapNodeId = id;
      beacon.userData.mapNodeId = id;
      if (!this.mapMarkers) this.mapMarkers = {};
      this.mapMarkers[id] = [beacon, ped];
    }

    // Bloqueo visual barrier on Mariscal Santa Cruz if active
    if (bloqueoActive) {
      const bg = new THREE.Group();
      const barrierColors = [0xef4444, 0xf59e0b, 0xec4899, 0x10b981];
      for (let i = 0; i < 4; i++) {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.26, 0.32),
          new THREE.MeshLambertMaterial({ color: barrierColors[i % barrierColors.length] })
        );
        block.position.set(-0.6 + i * 0.32, -0.08, -0.3 + i * 0.08);
        bg.add(block);
      }
      const stuckBus = makeMinibus(0xef4444);
      stuckBus.scale.setScalar(0.35);
      stuckBus.position.set(-0.4, -0.22, 0.7);
      bg.add(stuckBus);
      this.worldGroup.add(bg);
      this.mapBloqueoGroup = bg;
    }

    this.camera.position.set(0.2, 10.6, 12.2);
    this.camera.lookAt(0.1, 0.0, -0.4);
  }

  projectMapPoint(x, y, z) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height, visible: v.z >= -1 && v.z <= 1 };
  }

  pickMapNode(clientX, clientY, touch = false) {
    if (this.mode !== 'map') return null;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.camera.updateMatrixWorld();
    this.worldGroup.updateMatrixWorld(true);
    if (!this.mapRaycaster) this.mapRaycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.mapRaycaster.setFromCamera(pointer, this.camera);
    const markers = Object.values(this.mapMarkers || {}).flat();
    const hits = this.mapRaycaster.intersectObjects(markers, true);
    if (hits.length) return hits[0].object.userData.mapNodeId || null;

    let best = null;
    let bestDistance = touch ? 44 : 28;
    for (const [id, node] of Object.entries(MAP_NODES)) {
      for (const height of [-0.15, 0.2, 0.55]) {
        const p = this.projectMapPoint(node.pos[0], node.pos[1] + height, node.pos[2]);
        if (!p.visible) continue;
        const d = Math.hypot(clientX - p.x, clientY - p.y);
        if (d <= bestDistance) {
          best = id;
          bestDistance = d;
        }
      }
    }
    return best;
  }

  setMapHighlight(selectedId, hoveredId) {
    for (const [id, markers] of Object.entries(this.mapMarkers || {})) {
      const active = id === hoveredId;
      const selected = id === selectedId;
      for (const mesh of markers) {
        if (!mesh.userData.originalEmissive) mesh.userData.originalEmissive = mesh.material.emissive.getHex();
        mesh.material.emissive.setHex(active ? 0xc08412 : selected ? 0x8a5a08 : mesh.userData.originalEmissive);
      }
      const beacon = this.mapBeacons[id];
      if (beacon) beacon.scale.setScalar(active ? 1.65 : selected ? 1.4 : 1);
    }
  }

  pickMapNodeExact(clientX, clientY) {
    if (this.mode !== 'map') return null;
    const rect = this.canvas.getBoundingClientRect();
    this.camera.updateMatrixWorld();
    this.worldGroup.updateMatrixWorld(true);
    if (!this.mapRaycaster) this.mapRaycaster = new THREE.Raycaster();
    this.mapRaycaster.setFromCamera(new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    ), this.camera);
    const hits = this.mapRaycaster.intersectObjects(Object.values(this.mapMarkers || {}).flat(), true);
    return hits.length ? hits[0].object.userData.mapNodeId || null : null;
  }

  getMapPinPositions() {
    if (this.mode !== "map") return {};
    const w = this.canvas.clientWidth || 390;
    const h = this.canvas.clientHeight || 844;
    const res = {};
    const v = new THREE.Vector3();
    for (const [id, node] of Object.entries(MAP_NODES)) {
      v.set(node.pos[0], node.pos[1] + 0.9, node.pos[2]);
      v.project(this.camera);
      res[id] = {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
      };
    }
    return res;
  }

  startMinigame(mode, opts = {}) {
    this.clearWorld();
    this.mode = mode; // teleferico | minibus | caminar

    const duration = mode === "caminar" ? 11.5 : 17.5;
    const laneSpacing = 2.1;

    this.scene.background = new THREE.Color(mode === "teleferico" ? 0x38bdf8 : 0x2a4d69);
    this.scene.fog = new THREE.Fog(mode === "teleferico" ? 0x7dd3fc : 0x4b7494, 20, 68);

    // Distant Illimani
    const illimani = makeIllimani();
    illimani.position.set(0, -1, -55);
    illimani.scale.setScalar(1.3);
    this.worldGroup.add(illimani);

    let player;
    const trackGroup = new THREE.Group();
    this.worldGroup.add(trackGroup);

    if (mode === "teleferico") {
      // Valley far below
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(50, 90),
        new THREE.MeshLambertMaterial({ color: 0x64748b })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, -4.5, -25);
      this.worldGroup.add(ground);

      // 3 cables
      for (const lane of [-1, 0, 1]) {
        const cable = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 80, 6),
          new THREE.MeshLambertMaterial({ color: 0x1e293b })
        );
        cable.rotation.x = Math.PI / 2;
        cable.position.set(lane * laneSpacing, 2.7, -30);
        this.worldGroup.add(cable);
      }

      const colorNum = parseInt((opts.lineColor || "#ef4444").replace("#", ""), 16);
      player = makeCabin(colorNum);
      player.position.set(0, 0.3, 0);
      this.worldGroup.add(player);

      this.camera.position.set(0, 3.8, 6.8);
      this.camera.lookAt(0, 1.0, -8);
    } else if (mode === "minibus") {
      // Asphalt road
      const road = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 90),
        new THREE.MeshLambertMaterial({ color: 0x334155 })
      );
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0, -32);
      this.worldGroup.add(road);

      // Sidewalks & buildings
      for (const side of [-1, 1]) {
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.25, 90),
          new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
        );
        sw.position.set(side * 5.7, 0.1, -32);
        this.worldGroup.add(sw);
      }

      player = makeMinibus(0x0284c7);
      player.position.set(0, 0, 0);
      this.worldGroup.add(player);

      this.camera.position.set(0, 4.4, 6.6);
      this.camera.lookAt(0, 0.7, -9);
    } else {
      // Caminar: La Paz sidewalk / plaza
      const path = new THREE.Mesh(
        new THREE.PlaneGeometry(7.6, 85),
        new THREE.MeshLambertMaterial({ color: 0x9a8c7e })
      );
      path.rotation.x = -Math.PI / 2;
      path.position.set(0, 0, -30);
      this.worldGroup.add(path);

      player = makeWalker(opts.character || "vale");
      player.position.set(0, 0, 0);
      this.worldGroup.add(player);

      this.camera.position.set(0, 4.0, 6.0);
      this.camera.lookAt(0, 1.0, -8);
    }

    // Scrolling side props (houses / poles)
    const props = [];
    const houseCols = [0xc26d4a, 0xd98a5b, 0xb55d3c, 0xd6a16c];
    for (let i = 0; i < 18; i++) {
      for (const side of [-1, 1]) {
        const h = 2.2 + (i % 4) * 1.1;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, h, 3.2),
          new THREE.MeshLambertMaterial({ color: houseCols[(i + (side > 0 ? 1 : 0)) % houseCols.length] })
        );
        const yBase = mode === "teleferico" ? -4.5 : 0;
        m.position.set(side * (mode === "teleferico" ? 8.2 : 6.4), yBase + h * 0.5, -i * 5.2);
        this.worldGroup.add(m);
        props.push(m);
      }
    }

    this.mg = {
      mode,
      duration,
      elapsed: 0,
      speed: mode === "caminar" ? 13 : mode === "minibus" ? 18 : 20,
      lane: 0, // -1, 0, 1
      level: 0, // 0 = low, 1 = high (teleferico only)
      laneSpacing,
      player,
      props,
      items: [],
      spawnTimer: 0.7,
      coins: 0,
      bumps: 0,
      honked: 0,
      shake: 0,
      invuln: 0,
      done: false,
    };
  }

  moveLane(delta) {
    if (!this.mg || this.mg.done) return;
    this.mg.lane = Math.max(-1, Math.min(1, this.mg.lane + delta));
  }

  moveLevel(level) {
    if (!this.mg || this.mg.done || this.mg.mode !== "teleferico") return;
    this.mg.level = level > 0 ? 1 : 0;
  }

  triggerHonk() {
    if (!this.mg || this.mg.done || this.mg.mode !== "minibus") return false;
    let cleared = 0;
    for (const it of this.mg.items) {
      if (it.kind === "pedestrian" && !it.cleared && it.mesh.position.z > -18 && it.mesh.position.z < 1) {
        it.cleared = true;
        it.vx = it.lane <= 0 ? -7 : 7;
        cleared++;
      }
    }
    if (cleared > 0) {
      this.mg.honked += cleared;
      this.mg.coins += cleared;
      if (this.onMinigameEvent) this.onMinigameEvent("honk_clear", cleared);
    }
    return cleared > 0;
  }

  spawnMinigameItem() {
    const mg = this.mg;
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    const r = Math.random();

    if (r < 0.36) {
      // Golden coin (propina)
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12),
        new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x854d0e })
      );
      coin.rotation.x = Math.PI / 2;
      const lvl = mg.mode === "teleferico" ? (Math.random() < 0.5 ? 0 : 1) : 0;
      const y = mg.mode === "teleferico" ? (lvl === 1 ? 1.85 : 0.35) : 0.85;
      coin.position.set(lane * mg.laneSpacing, y, -46);
      this.worldGroup.add(coin);
      mg.items.push({ kind: "coin", lane, level: lvl, mesh: coin, hit: false });
      return;
    }

    if (mg.mode === "teleferico") {
      // High cable or low bird/antenna
      const high = Math.random() < 0.5;
      let mesh;
      if (high) {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.35, 0.35),
          new THREE.MeshLambertMaterial({ color: 0xf97316 })
        );
        mesh.position.set(lane * mg.laneSpacing, 1.9, -46);
      } else {
        mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 1.3, 6),
          new THREE.MeshLambertMaterial({ color: 0xef4444 })
        );
        mesh.position.set(lane * mg.laneSpacing, 0.3, -46);
      }
      this.worldGroup.add(mesh);
      mg.items.push({ kind: "obstacle", lane, level: high ? 1 : 0, mesh, hit: false });
    } else if (mg.mode === "minibus") {
      if (r < 0.6) {
        // Crossing pedestrian (can honk!)
        const ped = makeWalker("jhonny");
        ped.scale.setScalar(0.75);
        ped.position.set(lane * mg.laneSpacing, 0, -46);
        this.worldGroup.add(ped);
        mg.items.push({ kind: "pedestrian", lane, level: 0, mesh: ped, hit: false, cleared: false, vx: 0 });
      } else {
        // Taxi or cone
        const taxi = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.9, 2.0),
          new THREE.MeshLambertMaterial({ color: 0xfacc15 })
        );
        taxi.position.set(lane * mg.laneSpacing, 0.45, -46);
        this.worldGroup.add(taxi);
        mg.items.push({ kind: "obstacle", lane, level: 0, mesh: taxi, hit: false });
      }
    } else {
      // Caminar: street stall / cone
      const stall = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.2, 1.1),
        new THREE.MeshLambertMaterial({ color: 0xe11d48 })
      );
      stall.position.set(lane * mg.laneSpacing, 0.6, -44);
      this.worldGroup.add(stall);
      mg.items.push({ kind: "obstacle", lane, level: 0, mesh: stall, hit: false });
    }
  }

  updateMinigame(dt) {
    const mg = this.mg;
    if (!mg || mg.done) return;

    mg.elapsed += dt;
    if (mg.invuln > 0) mg.invuln -= dt;
    if (mg.shake > 0) mg.shake = Math.max(0, mg.shake - dt * 2.5);

    const targetX = mg.lane * mg.laneSpacing;
    mg.player.position.x += (targetX - mg.player.position.x) * Math.min(1, dt * 12);

    if (mg.mode === "teleferico") {
      const targetY = mg.level === 1 ? 1.8 : 0.3;
      mg.player.position.y += (targetY - mg.player.position.y) * Math.min(1, dt * 10);
      mg.player.rotation.z = (mg.player.position.x - targetX) * 0.12;
    } else if (mg.mode === "caminar") {
      mg.player.position.y = Math.abs(Math.sin(this.time * 12)) * 0.14;
    } else {
      mg.player.rotation.z = (mg.player.position.x - targetX) * 0.08;
    }

    // Camera gentle shake
    this.camera.position.x = (Math.random() - 0.5) * mg.shake * 0.55;

    // Scroll side props
    for (const p of mg.props) {
      p.position.z += mg.speed * dt;
      if (p.position.z > 8) p.position.z -= 93.6;
    }

    // Spawn items
    mg.spawnTimer -= dt;
    if (mg.spawnTimer <= 0 && mg.elapsed < mg.duration - 1.8) {
      this.spawnMinigameItem();
      mg.spawnTimer = mg.mode === "caminar" ? 0.72 : 0.62;
    }

    // Move & collide items
    for (let i = mg.items.length - 1; i >= 0; i--) {
      const it = mg.items[i];
      it.mesh.position.z += mg.speed * dt;
      if (it.vx) it.mesh.position.x += it.vx * dt;
      if (it.kind === "coin") it.mesh.rotation.z += dt * 4;

      if (!it.hit && !it.cleared && Math.abs(it.mesh.position.z - mg.player.position.z) < 1.25) {
        const sameLane = Math.abs(it.mesh.position.x - mg.player.position.x) < 1.05;
        const sameLevel = mg.mode !== "teleferico" || it.level === mg.level;
        if (sameLane && sameLevel) {
          it.hit = true;
          if (it.kind === "coin") {
            mg.coins++;
            this.worldGroup.remove(it.mesh);
            if (this.onMinigameEvent) this.onMinigameEvent("coin", mg.coins);
          } else if (mg.invuln <= 0) {
            mg.bumps++;
            mg.invuln = 0.9;
            mg.shake = 0.75;
            this.worldGroup.remove(it.mesh);
            if (this.onMinigameEvent) this.onMinigameEvent("bump", mg.bumps);
          }
        }
      }

      if (it.mesh.position.z > 8) {
        this.worldGroup.remove(it.mesh);
        mg.items.splice(i, 1);
      }
    }

    const progress = Math.min(1, mg.elapsed / mg.duration);
    if (this.onMinigameUpdate) {
      this.onMinigameUpdate({
        progress,
        coins: mg.coins,
        bumps: mg.bumps,
        honked: mg.honked,
        remaining: Math.max(0, mg.duration - mg.elapsed),
      });
    }

    if (progress >= 1) {
      mg.done = true;
      if (this.onMinigameComplete) {
        this.onMinigameComplete({
          coins: mg.coins,
          bumps: mg.bumps,
          honked: mg.honked,
        });
      }
    }
  }

  loop(ts) {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;

    if (this.mode === "map") {
      // Gentle camera sway & moving cabins
      this.camera.position.x = 0.2 + Math.sin(this.time * 0.35) * 0.45;
      this.camera.lookAt(0.1, 0.0, -0.4);
      for (const c of this.mapCabins) {
        const t = (Math.sin(this.time * 0.45 + c.phase * 6.28) + 1) * 0.5;
        c.mesh.position.lerpVectors(c.a, c.b, t);
      }
      for (const b of Object.values(this.mapBeacons)) {
        b.rotation.y += dt * 1.8;
        b.position.y += Math.sin(this.time * 3.5) * 0.002;
      }
    } else if (this.mg) {
      this.updateMinigame(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
