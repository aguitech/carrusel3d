// showroom.js — LGM 3-car interactive showroom
// Carga Lancer, GT-R, Mustang. Drag para rotar, scroll para zoom, color picker en tiempo real.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------- CATALOG ----------
const CARS = [
  {
    id: 'lancer',
    name: 'Lancer Evo',
    sub: 'Mitsubishi · AWD',
    file: 'cars/lancer.glb',
    color: 0xc4212c,
    desc: 'Ralliart clásico. Balance total, drift controlado, listo para el rally.',
    speed: 85, accel: 80, handling: 90,
  },
  {
    id: 'gtr',
    name: 'GT-R R35',
    sub: 'Nissan · Godzilla',
    file: 'cars/gtr.glb',
    color: 0x4d8eff,
    desc: 'Tracción total inteligente. El devorador de curvas. Velocidad brutal, manejo quirúrgico.',
    speed: 95, accel: 88, handling: 95,
  },
  {
    id: 'mustang',
    name: 'Mustang GT',
    sub: 'Ford · V8',
    file: 'cars/mustang.glb',
    color: 0x1f5a2d,
    desc: 'Muscle car americano. Brutal, ruidoso, drifts largos, acceleración de la fregona.',
    speed: 88, accel: 92, handling: 78,
  },
];

const PALETTE = [
  0xc4212c, 0xff2e63, 0xff6b35, 0xffa500, 0xffd23f, 0x4ade80,
  0x06b6d4, 0x4d8eff, 0x8b5cf6, 0xec4899, 0x1a1a2e, 0xeeeeee,
];

// ---------- STATE ----------
let renderer, scene, camera, controls;
let cars = [];            // { def, obj, fallbackLoaded, gltfLoaded }
let currentCarIdx = 0;
let currentColor = 0xc4212c;
let autoSpin = true;
let lastFrame = performance.now();
let fpsHistory = [];

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const loadingEl = $('loading');
const loaderBar = $('loaderBar');
const loaderText = $('loaderText');
const carTabsEl = $('carTabs');
const specPanel = $('specPanel');
const carNameEl = $('carName');
const carSubEl = $('carSub');
const carDescEl = $('carDesc');
const statSpeed = $('statSpeed');
const statAccel = $('statAccel');
const statHandling = $('statHandling');
const numSpeed = $('numSpeed');
const numAccel = $('numAccel');
const numHandling = $('numHandling');
const colorGrid = $('colorGrid');
const autoSpinBtn = $('autoSpinBtn');
const resetViewBtn = $('resetViewBtn');
const compareBar = $('compareBar');
const fpsEl = $('fps');

// ---------- INIT ----------
init();

function init() {
  try {
    setupRenderer();
    setupScene();
    setupLights();
    setupFloor();
    setupControls();
    setupUI();
    showCompareBar();
    startLoading();
    loop();
  } catch (e) {
    console.error('Init failed:', e);
    loaderText.textContent = 'ERROR: ' + e.message;
  }
}

function setupRenderer() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x050510);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  window.addEventListener('resize', onResize);
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050510);
  scene.fog = new THREE.Fog(0x050510, 30, 80);

  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(5, 2.5, 6);
  camera.lookAt(0, 0.5, 0);
}

function setupLights() {
  // Ambient
  const amb = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(amb);

  // Key light (front-right)
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(8, 12, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.bias = -0.0005;
  scene.add(key);

  // Fill light (left, cooler)
  const fill = new THREE.DirectionalLight(0x88aaff, 0.7);
  fill.position.set(-6, 4, -3);
  scene.add(fill);

  // Rim light (back)
  const rim = new THREE.DirectionalLight(0xff8866, 0.6);
  rim.position.set(-3, 5, -10);
  scene.add(rim);

  // Soft ground bounce
  const hemi = new THREE.HemisphereLight(0x88aaff, 0x1a1a2e, 0.3);
  scene.add(hemi);
}

function setupFloor() {
  // Reflective dark floor
  const floorGeo = new THREE.CircleGeometry(20, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a1a,
    metalness: 0.85,
    roughness: 0.4,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle grid lines for "studio" feel
  const grid = new THREE.GridHelper(40, 40, 0x222244, 0x111122);
  grid.position.y = 0.001;
  grid.material.opacity = 0.4;
  grid.material.transparent = true;
  scene.add(grid);
}

function setupControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.target.set(0, 0.5, 0);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;
}

function setupUI() {
  // Car tabs
  carTabsEl.querySelectorAll('.car-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = parseInt(tab.dataset.car, 10);
      switchCar(idx);
    });
  });

  // Color grid
  colorGrid.innerHTML = '';
  PALETTE.forEach((color) => {
    const sw = document.createElement('div');
    sw.className = 'color-swatch';
    const hex = '#' + color.toString(16).padStart(6, '0');
    sw.style.background = hex;
    sw.title = hex;
    if (color === CARS[0].color) sw.classList.add('active');
    sw.addEventListener('click', () => {
      colorGrid.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      setCarColor(color);
    });
    colorGrid.appendChild(sw);
  });

  // Auto spin
  autoSpinBtn.addEventListener('click', () => {
    autoSpin = !autoSpin;
    controls.autoRotate = autoSpin;
    autoSpinBtn.classList.toggle('active', autoSpin);
    autoSpinBtn.textContent = autoSpin ? '↻ SPIN AUTO' : '⏸ PAUSADO';
  });
  autoSpinBtn.classList.add('active');

  // Reset
  resetViewBtn.addEventListener('click', () => {
    controls.target.set(0, 0.5, 0);
    camera.position.set(5, 2.5, 6);
    controls.update();
  });
}

function showCompareBar() {
  // Compute best of each stat
  const best = (key) => CARS.reduce((a, b) => a[key] >= b[key] ? a : b);
  const sBest = best('speed');
  const aBest = best('accel');
  const hBest = best('handling');
  $('cmpSpeed').textContent = `${sBest.name} · ${sBest.speed}`;
  $('cmpAccel').textContent = `${aBest.name} · ${aBest.accel}`;
  $('cmpHandling').textContent = `${hBest.name} · ${hBest.handling}`;
  setTimeout(() => compareBar.classList.add('visible'), 2000);
}

// ---------- CAR LOADING ----------

async function startLoading() {
  loaderText.textContent = 'CARGANDO MODELOS 3D…';
  loaderBar.style.width = '10%';

  // Pre-build fallback placeholders for all 3 cars so we always have something
  for (let i = 0; i < CARS.length; i++) {
    const c = CARS[i];
    const obj = makeFallbackCar(c);
    obj.visible = (i === 0); // solo el primero visible al inicio
    scene.add(obj);
    cars.push({ def: c, obj, gltfLoaded: false });
    loaderBar.style.width = `${10 + (i + 1) * 10}%`;
  }

  // Load GLTFs in background
  const loader = new GLTFLoader();
  for (let i = 0; i < CARS.length; i++) {
    const c = cars[i];
    try {
      const gltf = await loader.loadAsync(c.def.file);
      const m = gltf.scene;
      m.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      // Center & scale: fit within a ~2m bounding box
      const box = new THREE.Box3().setFromObject(m);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 2.2 / maxDim;
      m.scale.setScalar(scale);
      // Center on ground (y=0)
      const newBox = new THREE.Box3().setFromObject(m);
      const center = new THREE.Vector3();
      newBox.getCenter(center);
      m.position.sub(new THREE.Vector3(center.x, newBox.min.y, center.z));
      // Sit at origin
      m.position.y = 0.02;
      m.rotation.y = Math.PI; // face camera

      // Hide fallback, show GLTF
      const fb = c.obj;
      fb.visible = false;
      scene.add(m);
      m.visible = (i === currentCarIdx);
      c.obj = m;
      c.gltfLoaded = true;
      // Apply current color
      applyColorToObject(m, currentColor);
    } catch (e) {
      console.warn(`Failed to load ${c.def.file}, keeping fallback`, e);
    }
    loaderBar.style.width = `${40 + (i + 1) * 20}%`;
  }

  loaderBar.style.width = '100%';
  loaderText.textContent = '¡LISTO!';
  setTimeout(() => loadingEl.classList.add('hidden'), 300);

  // Update spec panel for current car
  updateSpecPanel();
}

function makeFallbackCar(def) {
  // Stylized wedge car (similar to original loader fallback)
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: def.color, metalness: 0.6, roughness: 0.4 });
  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 4), mat);
  body.position.y = 0.55;
  body.castShadow = true;
  grp.add(body);
  // Cabin
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2), mat);
  cab.position.set(0, 0.95, -0.2);
  cab.castShadow = true;
  grp.add(cab);
  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const positions = [[-0.9, 0.35, 1.3], [0.9, 0.35, 1.3], [-0.9, 0.35, -1.3], [0.9, 0.35, -1.3]];
  for (const p of positions) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(p[0], p[1], p[2]);
    w.castShadow = true;
    grp.add(w);
  }
  // Headlights
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0xffffaa, emissiveIntensity: 0.6 });
  for (const x of [-0.6, 0.6]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), hlMat);
    hl.position.set(x, 0.55, 2);
    grp.add(hl);
  }
  return grp;
}

function applyColorToObject(obj, color) {
  if (!obj) return;
  obj.traverse((n) => {
    if (n.isMesh && n.material) {
      // Skip clear materials (windows) and dark (tires)
      const mat = n.material;
      if (Array.isArray(mat)) {
        mat.forEach(m => tryRecolor(m, color));
      } else {
        tryRecolor(mat, color);
      }
    }
  });
}

function tryRecolor(mat, color) {
  if (!mat || !mat.color) return;
  // Detect "body" materials by being medium-dark and non-metallic
  const hsl = { h: 0, s: 0, l: 0 };
  mat.color.getHSL(hsl);
  // Skip windows (very light), tires (very dark), chrome (very light + low sat)
  if (hsl.l < 0.08) return;          // tires / black
  if (hsl.l > 0.85 && hsl.s < 0.2) return; // chrome / white
  if (hsl.l > 0.7 && hsl.s > 0.5) return;   // bright orange/yellow lights
  // Apply
  mat.color.setHex(color);
  if (mat.metalness !== undefined) mat.metalness = 0.5;
  if (mat.roughness !== undefined) mat.roughness = 0.4;
}

function setCarColor(hex) {
  currentColor = hex;
  const c = cars[currentCarIdx];
  if (!c) return;
  if (c.gltfLoaded) {
    applyColorToObject(c.obj, hex);
  } else {
    // fallback case
    c.obj.traverse((n) => {
      if (n.isMesh && n.material && n.material.color) {
        const hsl = { h: 0, s: 0, l: 0 };
        n.material.color.getHSL(hsl);
        if (hsl.l > 0.15 && hsl.l < 0.7) n.material.color.setHex(hex);
      }
    });
  }
}

// ---------- CAR SWITCHING ----------

function switchCar(idx) {
  if (idx === currentCarIdx) return;
  // Hide old, show new
  cars.forEach((c, i) => {
    if (c.obj) c.obj.visible = (i === idx);
  });
  currentCarIdx = idx;
  // Update tabs
  carTabsEl.querySelectorAll('.car-tab').forEach((t) => {
    t.classList.toggle('active', parseInt(t.dataset.car, 10) === idx);
  });
  // Update spec panel
  updateSpecPanel();
  // Apply current color to new car
  const c = cars[idx];
  if (c.gltfLoaded) applyColorToObject(c.obj, currentColor);
  // Reset view smoothly
  controls.target.set(0, 0.5, 0);
}

function updateSpecPanel() {
  const def = CARS[currentCarIdx];
  carNameEl.textContent = def.name;
  carSubEl.textContent = def.sub;
  carDescEl.textContent = def.desc;
  statSpeed.style.width = def.speed + '%';
  statAccel.style.width = def.accel + '%';
  statHandling.style.width = def.handling + '%';
  numSpeed.textContent = def.speed;
  numAccel.textContent = def.accel;
  numHandling.textContent = def.handling;
}

// ---------- RESIZE ----------

function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ---------- LOOP ----------

function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  const dt = (now - lastFrame) / 16.6667;
  lastFrame = now;

  // FPS
  fpsHistory.push(dt);
  if (fpsHistory.length > 30) fpsHistory.shift();
  const avgDt = fpsHistory.reduce((a, b) => a + b, 0) / fpsHistory.length;
  const fps = Math.round(60 / avgDt);
  if (fpsEl) fpsEl.textContent = String(fps);

  controls.update();
  renderer.render(scene, camera);
}
