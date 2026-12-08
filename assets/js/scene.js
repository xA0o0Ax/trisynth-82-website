import * as THREE from 'three';

/* =========================================================
   TriSynth-82 — 3D scenes
   1. #bg   ambient drifting particle field + faint DNA helix
   2. #mol  interactive fusion-protein viewer
   ========================================================= */

const COLORS = {
  ppase:  0x4FC3B4,
  tdt:    0x3E8FC4,
  tag:    0xE0A868,
  linker: 0x9FBCCB,
  dna:    0x4FC3B4,
  rung:   0xE0A868
};

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   1. BACKGROUND
   --------------------------------------------------------- */
function initBackground() {
  const canvas = document.getElementById('bg');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x061320, 0.035);
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 120);
  camera.position.z = 18;

  // drifting particle field
  const N = 1400;
  const pos = new Float32Array(N * 3);
  const spd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 70;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 50;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    spd[i] = 0.004 + Math.random() * 0.012;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x6FA3B8, size: 0.075, transparent: true, opacity: 0.55, sizeAttenuation: true
  });
  const field = new THREE.Points(geo, mat);
  scene.add(field);

  // faint background DNA double helix
  const helix = new THREE.Group();
  const strandMat = new THREE.MeshBasicMaterial({ color: COLORS.dna, transparent: true, opacity: 0.12 });
  for (let s = 0; s < 2; s++) {
    const pts = [];
    for (let t = 0; t <= 220; t++) {
      const u = t / 220, a = u * Math.PI * 9 + s * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * 2.1, (u - 0.5) * 48, Math.sin(a) * 2.1));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    helix.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.085, 6, false), strandMat));
  }
  helix.position.set(16, 0, -16);
  helix.rotation.z = 0.22;
  scene.add(helix);

  let scrollY = 0;
  addEventListener('scroll', () => { scrollY = scrollY + (window.scrollY - scrollY); }, { passive: true });

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => {
    mx = (e.clientX / innerWidth - 0.5);
    my = (e.clientY / innerHeight - 0.5);
  }, { passive: true });

  const p = geo.attributes.position.array;
  function tick() {
    if (!prefersReduced) {
      for (let i = 0; i < N; i++) {
        p[i * 3 + 1] += spd[i];
        if (p[i * 3 + 1] > 25) p[i * 3 + 1] = -25;
      }
      geo.attributes.position.needsUpdate = true;
      helix.rotation.y += 0.0012;
    }
    cx += (mx - cx) * 0.04;
    cy += (my - cy) * 0.04;
    camera.position.x = cx * 4;
    camera.position.y = -cy * 2.5 - (window.scrollY * 0.0015);
    camera.lookAt(0, camera.position.y * 0.3, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();
}

/* ---------------------------------------------------------
   2. MOLECULE VIEWER
   --------------------------------------------------------- */
function helixCurve(x1, x2, radius = 0.3, turns = 3) {
  const pts = [];
  for (let t = 0; t <= 60; t++) {
    const u = t / 60, a = u * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(x1 + (x2 - x1) * u, Math.cos(a) * radius, Math.sin(a) * radius));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function initMolecule() {
  const canvas = document.getElementById('mol');
  const host = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  let camDist = 12;

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(5, 7, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x4FC3B4, 0.9); rim.position.set(-7, -3, -6); scene.add(rim);
  const warm = new THREE.PointLight(0xE0A868, 0.7, 30); warm.position.set(6, -4, 5); scene.add(warm);

  const root = new THREE.Group();
  scene.add(root);

  const domains = {};
  function makeDomain(name, geometry, color, x, scale = 1) {
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.42, metalness: 0.12, flatShading: true,
      emissive: new THREE.Color(color), emissiveIntensity: 0.06
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.x = x;
    mesh.scale.setScalar(scale);
    mesh.userData.name = name;
    mesh.userData.baseEmissive = 0.06;
    root.add(mesh);
    (domains[name] = domains[name] || []).push(mesh);
    return mesh;
  }

  // --- the three functional domains, widths roughly tracking mass ---
  makeDomain('ppase', new THREE.IcosahedronGeometry(1.15, 1), COLORS.ppase, -3.3);
  makeDomain('tdt',   new THREE.IcosahedronGeometry(1.62, 1), COLORS.tdt,    0.45);
  makeDomain('tag',   new THREE.OctahedronGeometry(0.62, 0),  COLORS.tag,    3.45);

  // --- rigid (EAAAK)3 linkers ---
  const linkMat = new THREE.MeshStandardMaterial({
    color: COLORS.linker, roughness: 0.3, metalness: 0.3,
    emissive: new THREE.Color(COLORS.linker), emissiveIntensity: 0.05
  });
  [[-2.12, -1.05], [2.02, 2.92]].forEach(([a, b]) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(helixCurve(a, b), 64, 0.1, 8, false), linkMat.clone());
    m.userData.name = 'linker';
    m.userData.baseEmissive = 0.05;
    root.add(m);
    (domains.linker = domains.linker || []).push(m);
  });

  // --- nascent DNA strand beside the TdT domain ---
  const dnaGroup = new THREE.Group();
  const dnaMat = new THREE.MeshStandardMaterial({ color: COLORS.dna, roughness: .4, metalness: .2, transparent: true, opacity: .75 });
  for (let s = 0; s < 2; s++) {
    const pts = [];
    for (let t = 0; t <= 80; t++) {
      const u = t / 80, a = u * Math.PI * 5 + s * Math.PI;
      pts.push(new THREE.Vector3((u - 0.5) * 7, Math.cos(a) * 0.52, Math.sin(a) * 0.52));
    }
    dnaGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.055, 6, false), dnaMat));
  }
  const rungMat = new THREE.MeshStandardMaterial({ color: COLORS.rung, roughness: .5, transparent: true, opacity: .6 });
  for (let i = 0; i < 16; i++) {
    const u = i / 15, a = u * Math.PI * 5;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.04, 5), rungMat);
    r.position.set((u - 0.5) * 7, 0, 0);
    r.rotation.x = Math.PI / 2;
    r.rotation.y = -a;
    dnaGroup.add(r);
  }
  dnaGroup.position.set(0.45, -2.75, 0);
  root.add(dnaGroup);

  // --- pyrophosphate particles: released at TdT, cleared at mPPase ---
  const ppiMat = new THREE.MeshBasicMaterial({ color: 0xF2C185, transparent: true, opacity: 0.9 });
  const ppiGeo = new THREE.SphereGeometry(0.1, 7, 7);
  const ppis = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(ppiGeo, ppiMat.clone());
    m.visible = false;
    root.add(m);
    ppis.push({ mesh: m, t: 0, active: false, off: Math.random() * 1.2 });
  }
  const SRC = new THREE.Vector3(0.45, -1.1, 0.5);
  const DST = new THREE.Vector3(-3.3, 0, 0);
  let emitTimer = 0;

  function updatePPi(dt) {
    emitTimer -= dt;
    if (emitTimer <= 0) {
      emitTimer = 0.34;
      const free = ppis.find(p => !p.active);
      if (free) { free.active = true; free.t = 0; free.mesh.visible = true; }
    }
    for (const p of ppis) {
      if (!p.active) continue;
      p.t += dt * 0.55;
      if (p.t >= 1) { p.active = false; p.mesh.visible = false; continue; }
      const e = p.t;
      p.mesh.position.lerpVectors(SRC, DST, e);
      p.mesh.position.y += Math.sin(e * Math.PI) * (1.5 + p.off);
      p.mesh.position.z += Math.sin(e * Math.PI * 2 + p.off) * 0.5;
      const s = e < 0.75 ? 1 : 1 - (e - 0.75) / 0.25;
      p.mesh.scale.setScalar(Math.max(0.01, s));
      p.mesh.material.opacity = 0.9 * s;
    }
  }

  // --- interaction: drag to rotate, wheel to zoom, click to select ---
  let rotX = 0.22, rotY = 0.5, tRotX = 0.22, tRotY = 0.5;
  let dragging = false, lastX = 0, lastY = 0, userHeld = false;

  canvas.addEventListener('pointerdown', e => {
    dragging = true; userHeld = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', e => {
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    if (!dragging) return;
    tRotY += (e.clientX - lastX) * 0.007;
    tRotX += (e.clientY - lastY) * 0.005;
    tRotX = Math.max(-1.1, Math.min(1.1, tRotX));
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    camDist = Math.max(7.5, Math.min(20, camDist + Math.sign(e.deltaY) * 0.8));
  }, { passive: false });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-10, -10);
  let hovered = null, selected = 'ppase';

  function allMeshes() {
    return Object.values(domains).flat();
  }

  canvas.addEventListener('click', () => {
    if (hovered) select(hovered);
  });

  function select(name) {
    selected = name;
    document.dispatchEvent(new CustomEvent('domainselect', { detail: name }));
  }

  function applyHighlight() {
    for (const [name, meshes] of Object.entries(domains)) {
      const on = (name === selected);
      const hot = (name === hovered);
      for (const m of meshes) {
        const target = on ? 0.42 : hot ? 0.24 : m.userData.baseEmissive;
        m.material.emissiveIntensity += (target - m.material.emissiveIntensity) * 0.15;
        const sTarget = on ? 1.08 : 1;
        const cur = m.userData.name === 'tag' ? m.scale.x : m.scale.x;
        m.scale.setScalar(cur + (sTarget - cur) * 0.12);
      }
    }
  }

  // public API
  window.TriScene = {
    focus(name) {
      select(name);
      const x = { ppase: -3.3, linker: -1.6, tdt: 0.45, tag: 3.45 }[name] ?? 0;
      tRotY = 0.5 - x * 0.12;
      tRotX = 0.18;
      camDist = 12;
    }
  };

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(host);
  resize();

  // only animate while on screen
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; },
    { threshold: 0.01 }).observe(host);

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);

    if (!dragging && !prefersReduced) tRotY += dt * 0.12;
    rotX += (tRotX - rotX) * 0.08;
    rotY += (tRotY - rotY) * 0.08;
    root.rotation.x = rotX;
    root.rotation.y = rotY;

    if (!prefersReduced) {
      updatePPi(dt);
      dnaGroup.rotation.x += dt * 0.35;
    }

    // hover test
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(allMeshes(), false);
    const next = hits.length ? hits[0].object.userData.name : null;
    if (next !== hovered) {
      hovered = next;
      canvas.style.cursor = hovered ? 'pointer' : 'grab';
    }
    applyHighlight();

    camera.position.set(0, 0.9, camDist);
    camera.lookAt(0, -0.55, 0);
    renderer.render(scene, camera);
  }
  tick();
}

/* --------------------------------------------------------- */
function boot() {
  try { initBackground(); } catch (e) { console.warn('bg scene failed', e); }
  try { initMolecule(); }  catch (e) { console.warn('molecule scene failed', e); }
  document.body.classList.add('three-ready');
  const l = document.getElementById('loader');
  if (l) setTimeout(() => l.classList.add('gone'), 450);
}

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
else boot();
