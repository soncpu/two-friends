// Con Ma Nhà Họ Hứa — 2D MOTION DEMO (15–20 s): one dark hallway, REAL movement.
//   Tuan patrols the corridor (legs stepping), turns to camera, raises his flashlight;
//   Tieu Lan walks/glides toward the camera and vanishes into the night, then a close-up.
// Standalone composition: own hallway set + actor pool, no bridge world, no post chain.
// Narration is REUSED from ~/workspace/ma-2d-trial/narration-mix.mp3 (muxed after the GitHub render).
// Phrase starts (s): [0.5, 5.0, 9.112, 13.225] — shots cut on the phrase boundaries.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Pool, Actor, Fx } from "./cast";
import { bodyFront, bodySide, TIEU_LAN, TUAN, Pen } from "./toon";
import { ctex, rep } from "./paint";
import { NOINK } from "./ink"; // actors + fx live on the NOINK layer: the camera must enable it (world.ts does the same)

export const GHOST_DEMO_FRAMES = 496; // 16.53 s @ 30 fps
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- hallway textures (painted, cached) ----------------
const floorTex = () => ctex("ghost-floor", 1024, 1024, (g, r) => {
  g.fillStyle = "#241a12"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 8; row++) {
    const y = row * 128, off = (row % 2) * 256;
    for (let i = -1; i < 5; i++) {
      const x = off + i * 256, v = 0.85 + r() * 0.35;
      g.fillStyle = `rgb(${Math.round(43 * v)},${Math.round(31 * v)},${Math.round(20 * v)})`;
      g.fillRect(x + 2, y + 2, 252, 124);
      if (r() < 0.4) { g.fillStyle = "rgba(10,6,3,0.5)"; g.beginPath(); g.ellipse(x + 60 + r() * 130, y + 64, 10, 5, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.fillStyle = "#120c07"; g.fillRect(0, y, 1024, 3);
  }
});

const sideWallTex = () => ctex("ghost-sidewall", 2048, 300, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, "#223349"); grad.addColorStop(1, "#141f2e");
  g.fillStyle = grad; g.fillRect(0, 0, 2048, 300);
  // picture rail
  g.fillStyle = "#39465c"; g.fillRect(0, 26, 2048, 4);
  // upper panels
  g.strokeStyle = "#4a5468"; g.lineWidth = 3;
  for (const x of [120, 700, 1280, 1860]) g.strokeRect(x, 48, 150, 120);
  // framed portraits (dark, faint pale face suggestion)
  for (const x of [430, 1560]) {
    g.fillStyle = "#2a2118"; g.fillRect(x, 60, 110, 140);
    g.fillStyle = "#33291f"; g.fillRect(x + 8, 68, 94, 124);
    g.fillStyle = "rgba(220,200,170,0.22)"; g.beginPath(); g.ellipse(x + 55, 120, 22, 30, 0, 0, Math.PI * 2); g.fill();
  }
  // arched doors (dark wood, brass knob)
  for (const x of [880, 1900]) {
    g.fillStyle = "#241a12"; g.beginPath();
    g.moveTo(x, 300); g.lineTo(x, 120); g.quadraticCurveTo(x + 90, 40, x + 180, 120); g.lineTo(x + 180, 300); g.closePath(); g.fill();
    g.strokeStyle = "#3a2c1c"; g.lineWidth = 4; g.strokeRect(x + 22, 150, 56, 120); g.strokeRect(x + 102, 150, 56, 120);
    g.fillStyle = "#c9a45a"; g.beginPath(); g.arc(x + 158, 235, 6, 0, Math.PI * 2); g.fill();
  }
  // wall lamps: brass fixture + tight warm glow
  for (const x of [300, 1180]) {
    const glow = g.createRadialGradient(x, 110, 4, x, 110, 80);
    glow.addColorStop(0, "rgba(255,190,110,0.35)"); glow.addColorStop(1, "rgba(255,190,110,0)");
    g.fillStyle = glow; g.fillRect(x - 80, 30, 160, 160);
    g.fillStyle = "#8a6a3a"; g.fillRect(x - 14, 96, 28, 26);
    g.fillStyle = "#ffca7a"; g.beginPath(); g.ellipse(x, 92, 20, 12, 0, 0, Math.PI * 2); g.fill();
  }
  // cobwebs in the top corners
  g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 1.5;
  for (const cx of [0, 2048]) for (let i = 1; i <= 4; i++) {
    g.beginPath(); g.arc(cx, 0, i * 22, 0, Math.PI / 2); g.stroke();
  }
  // wainscot
  g.fillStyle = "#241b12"; g.fillRect(0, 216, 2048, 84);
  g.fillStyle = "#3a2c1e"; g.fillRect(0, 216, 2048, 5);
  g.strokeStyle = "#3a2c1e"; g.lineWidth = 3;
  for (let x = 0; x < 2048; x += 128) { g.beginPath(); g.moveTo(x, 224); g.lineTo(x, 296); g.stroke(); }
});

const endWallTex = () => ctex("ghost-endwall", 1024, 580, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 580);
  grad.addColorStop(0, "#18222f"); grad.addColorStop(1, "#0c141d");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 580);
  g.fillStyle = "#2a3442"; g.fillRect(0, 50, 1024, 6);
  // tall arched double door, centre
  g.fillStyle = "#241a12"; g.beginPath();
  g.moveTo(352, 580); g.lineTo(352, 210); g.quadraticCurveTo(512, 90, 672, 210); g.lineTo(672, 580); g.closePath(); g.fill();
  g.strokeStyle = "#3a2c1c"; g.lineWidth = 5;
  g.strokeRect(380, 260, 110, 280); g.strokeRect(534, 260, 110, 280);
  g.fillStyle = "#c9a45a";
  g.beginPath(); g.arc(496, 430, 8, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(528, 430, 8, 0, Math.PI * 2); g.fill();
  // small high window with moonlight, top right
  const glow = g.createRadialGradient(880, 130, 4, 880, 130, 110);
  glow.addColorStop(0, "rgba(190,210,240,0.6)"); glow.addColorStop(1, "rgba(190,210,240,0)");
  g.fillStyle = glow; g.fillRect(770, 20, 220, 220);
  g.fillStyle = "#bcd3ee"; g.fillRect(830, 80, 100, 110);
  g.fillStyle = "#18222f"; g.fillRect(876, 80, 8, 110); g.fillRect(830, 130, 100, 8);
  // portrait, left
  g.fillStyle = "#2a2118"; g.fillRect(120, 180, 130, 170);
  g.fillStyle = "#33291f"; g.fillRect(130, 190, 110, 150);
  g.fillStyle = "rgba(220,200,170,0.2)"; g.beginPath(); g.ellipse(185, 250, 26, 36, 0, 0, Math.PI * 2); g.fill();
  // wainscot
  g.fillStyle = "#1c150f"; g.fillRect(0, 470, 1024, 110);
});

const ceilingTex = () => ctex("ghost-ceiling", 512, 512, (g) => {
  g.fillStyle = "#0b0e14"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#080a0f";
  for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 18, 512);
});

const carpetTex = () => ctex("ghost-carpet", 256, 1024, (g) => {
  g.fillStyle = "#3a1a1a"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#6a4a2a"; g.fillRect(14, 0, 6, 1024); g.fillRect(236, 0, 6, 1024);
  g.strokeStyle = "#6a2f2f"; g.lineWidth = 4;
  for (let y = 64; y < 1024; y += 128) {
    g.beginPath(); g.moveTo(128, y - 34); g.lineTo(162, y); g.lineTo(128, y + 34); g.lineTo(94, y); g.closePath(); g.stroke();
  }
});

// ---------------- hallway set ----------------
const buildHallway = (): THREE.Group => {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 24),
    new THREE.MeshLambertMaterial({ map: rep(floorTex(), 2, 8) }),
  );
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -4); g.add(floor);
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 24),
    new THREE.MeshLambertMaterial({ map: rep(carpetTex(), 1, 6) }),
  );
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.01, -4); g.add(carpet);
  const wallMat = new THREE.MeshLambertMaterial({ map: sideWallTex() });
  const left = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.4), wallMat);
  left.rotation.y = Math.PI / 2; left.position.set(-3, 1.7, -4); g.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.4), wallMat);
  right.rotation.y = -Math.PI / 2; right.position.set(3, 1.7, -4); g.add(right);
  const end = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshLambertMaterial({ map: endWallTex() }));
  end.position.set(0, 1.7, -16); g.add(end);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 24), new THREE.MeshBasicMaterial({ map: ceilingTex() }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.4, -4); g.add(ceil);
  return g;
};

// ---------------- effect drawings ----------------
const drawGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0, "rgba(220,240,255,0.85)"); gr.addColorStop(0.4, "rgba(180,220,240,0.35)"); gr.addColorStop(1, "rgba(180,220,240,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
};
const drawBeam = (p: Pen) => {
  const g = p.g;
  g.filter = "blur(7px)";
  const gr = g.createLinearGradient(0, 880, 0, 40);
  gr.addColorStop(0, "rgba(255,240,190,0.95)"); gr.addColorStop(1, "rgba(255,240,190,0.10)");
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(150, 880); g.lineTo(30, 60); g.lineTo(270, 60); g.closePath(); g.fill();
  g.filter = "none";
  const core = g.createLinearGradient(0, 880, 0, 120);
  core.addColorStop(0, "rgba(255,250,220,0.9)"); core.addColorStop(1, "rgba(255,250,220,0)");
  g.fillStyle = core;
  g.beginPath(); g.moveTo(150, 880); g.lineTo(110, 140); g.lineTo(190, 140); g.closePath(); g.fill();
};

// ---------------- per-frame pose ----------------
type GhostActors = { tuan: Actor; lan: Actor; halo: Fx; beam: Fx; beamGlow: Fx };

const poseGhost = (f: number, cam: THREE.PerspectiveCamera, pool: Pool, A: GhostActors) => {
  const t = f / FPS;
  const target = new THREE.Vector3();
  const setCam = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number) => {
    cam.position.set(px, py, pz);
    target.set(tx, ty, tz);
    cam.lookAt(target);
    cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  const placeActor = (a: Actor, key: string, draw: (p: Pen) => void, x: number, z: number, scale: number, mirror = false) => {
    a.r = pool.req(key, 600, 1000, 1, draw);
    a.mesh.visible = true;
    a.mesh.position.set(x, 0, z);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0);
    a.mesh.scale.set(mirror ? -scale : scale, scale, scale);
  };
  const placeFx = (e: Fx, key: string, draw: (p: Pen) => void, cw: number, ch: number, x: number, y: number, z: number, w: number, h: number, rot = 0, op = 1) => {
    e.r = pool.req(key, cw, ch, 1, draw);
    e.mesh.visible = true;
    e.mesh.position.set(x, y, z);
    e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(rot);
    e.mesh.scale.set(w, h, 1);
    e.soft.opacity = op;
  };
  const hide = (o: { mesh: THREE.Mesh }) => { o.mesh.visible = false; };

  if (f < 150) {
    // SHOT 1 (p01): side view — TRACKING shot following Tuan as he patrols; Tieu Lan walks ahead of him.
    // The camera sits outside the right wall (culled from behind: dollhouse set) and tracks Tuan's z.
    const dT = 1.0 * t, zT = 2.5 - dT, phT = (dT / 1.6) % 1;
    setCam(4.8, 1.6, zT + 2.0, -1.8, 1.3, zT - 2.0, 38);
    placeActor(A.tuan, `tuan-s1-${Math.round(phT * 120)}`, (p) => bodySide(p, TUAN, { mode: "march", phase: phT, expr: "neutral", seed: 3 }), -2.2, zT, 0.9);
    const dL = 0.7 * t, zL = -6 - dL, phL = (dL / 1.6) % 1;
    placeActor(A.lan, `lan-s1-${Math.round(phL * 120)}`, (p) => {
      bodySide(p, TIEU_LAN, { mode: "march", phase: phL, expr: "neutral", hairVeil: true, seed: 5 });
      // ao dai skirt: wide flowing shape from waist to above the ankles; the stepping feet stay visible below the hem
      const sway = 12 * Math.sin(phL * Math.PI * 2);
      p.poly([[252, 640], [348, 640], [380 + sway, 940], [220 + sway, 940]], "#f5f2ea", 5);
      p.stroke([[300, 660], [300 + sway, 930]], 2, "rgba(60,50,40,0.35)");
    }, -2.2, zL, 0.85);
    A.lan.mat.opacity = 1;
    placeFx(A.halo, "halo", drawGlow, 512, 512, -2.2, 0.15, zL - 0.3, 2.2, 2.6, 0, 0.18);
    hide(A.beam); hide(A.beamGlow);
  } else if (f < 273) {
    // SHOT 2 (p02): front view down the hall — Tuan has turned to camera (nervous), Tieu Lan glides closer behind him.
    const u = (f - 150) / 123;
    setCam(0, 1.6, lerp(2.2, 1.6, u), 0, 1.35, -10, 42);
    const look = lerp(-0.9, -0.5, smooth((f - 150) / 10)), ht = lerp(-10, -3, smooth((f - 150) / 10));
    placeActor(A.tuan, `tuan-s2-${Math.round(look * 20)}-${Math.round(ht)}`, (p) =>
      bodyFront(p, TUAN, { mode: "stand", expr: "nervous", look, headTilt: ht, seed: 3 }), 0.7, -2.5, 0.81);
    const t2 = (f - 150) / FPS, zL = -8 + 2.5 * Math.min(1, t2 / 4.1), phL = (t2 * 0.6) % 1;
    placeActor(A.lan, `lan-s2-${Math.round(phL * 120)}`, (p) =>
      bodyFront(p, TIEU_LAN, { mode: "march", phase: phL, expr: "neutral", hairVeil: true, seed: 5 }), -0.9, zL, 0.78);
    A.lan.mat.opacity = 1;
    placeFx(A.halo, "halo", drawGlow, 512, 512, -0.9, 0.1, zL - 0.3, 2.4, 2.8, 0, 0.22);
    hide(A.beam); hide(A.beamGlow);
  } else if (f < 397) {
    // SHOT 3 (p03): front view — Tuan RAISES the flashlight, beam hits Tieu Lan; she glides closer, then vanishes.
    setCam(0.2, 1.55, 3.2, -0.2, 1.3, -8, 42);
    const t3 = (f - 273) / FPS, raise = smooth((f - 273) / 22);
    placeActor(A.tuan, `tuan-s3-${Math.round(raise * 100)}`, (p) =>
      bodyFront(p, TUAN, { mode: "stand", expr: "shock", look: -0.5, headTilt: -2, prop: ["flashlight", raise], seed: 3 }), 0.7, -2.2, 0.81);
    const zL = -5.5 + 1.2 * Math.min(1, t3 / 2.4), phL = (t3 * 0.6) % 1;
    const op = t3 < 2.4 ? 1 : lerp(1, 0.15, smooth((t3 - 2.4) / 1.7));
    placeActor(A.lan, `lan-s3-${Math.round(phL * 120)}`, (p) =>
      bodyFront(p, TIEU_LAN, { mode: "march", phase: phL, expr: "neutral", hairVeil: true, seed: 5 }), -0.9, zL, 0.78);
    A.lan.mat.opacity = op;
    placeFx(A.halo, "halo", drawGlow, 512, 512, -0.9, 0.1, zL - 0.3, 2.4, 2.8, 0, 0.12);
    if (raise > 0.05) {
      // beam: billboard cone from the raised hand toward her, sized by the on-screen hand->her distance.
      const hand = new THREE.Vector3(1.2, 1.25, -2.2), her = new THREE.Vector3(-0.9, 1.2, zL);
      const hn = hand.clone().project(cam), en = her.clone().project(cam);
      const aspect = 16 / 9, sx = (en.x - hn.x) * aspect, sy = en.y - hn.y;
      const dist = cam.position.distanceTo(hand);
      const visH = 2 * dist * Math.tan((cam.fov / 2) * Math.PI / 180);
      const L = Math.max(0.6, Math.hypot(sx, sy) * (visH / 2));
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      const dir = right.multiplyScalar(sx).add(up.multiplyScalar(sy)).normalize();
      const centre = hand.clone().addScaledVector(dir, L / 2);
      placeFx(A.beam, "beam", drawBeam, 300, 900, centre.x, centre.y, centre.z, L / 3, L, Math.atan2(-sx, sy), 0.9 * raise);
      placeFx(A.beamGlow, "halo", drawGlow, 512, 512, -0.9, 0.1, zL - 0.2, 1.8, 2.2, 0, 0.5 * raise);
    } else { hide(A.beam); hide(A.beamGlow); }
  } else {
    // SHOT 4 (p04): close-up — Tieu Lan, hair over her face, slow sway, camera pushes in.
    const t4 = (f - 397) / FPS, u = (f - 397) / 98;
    setCam(0, 1.55, lerp(-0.8, -1.9, u), 0, 1.45, -6, 40);
    const phL = (t4 * 0.5) % 1, tilt = 2.5 * Math.sin(t4 * 2.2), drift = 0.18 * Math.sin(t4 * 1.4);
    placeActor(A.lan, `lan-s4-${Math.round(phL * 120)}-${Math.round(tilt * 10)}-${Math.round(drift * 100)}`, (p) =>
      bodyFront(p, TIEU_LAN, { mode: "march", phase: phL, expr: "dazed", hairVeil: true, tilt, seed: 5 }), drift, -6, 1.0);
    A.lan.mat.opacity = 1;
    placeFx(A.halo, "halo", drawGlow, 512, 512, 0, 0.2, -6.3, 2.6, 3.0, 0, 0.3);
    hide(A.tuan); hide(A.beam); hide(A.beamGlow);
  }
  pool.flush();
  A.tuan.bind(); A.lan.bind(); A.halo.bind(); A.beam.bind(); A.beamGlow.bind();
};

// ---------------- composition ----------------
const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const group = useMemo(() => buildHallway(), []);
  const pool = useMemo(() => new Pool(), []);
  const actors = useMemo(() => {
    const tuan = new Actor(group);
    const lan = new Actor(group);
    // Tieu Lan fades out in shot 3: needs real opacity (no alphaTest cut-off)
    lan.mat.transparent = true; lan.mat.alphaTest = 0; lan.mat.needsUpdate = true;
    const halo = new Fx(group); halo.use(true); halo.soft.blending = THREE.AdditiveBlending;
    const beam = new Fx(group); beam.use(true); beam.soft.blending = THREE.AdditiveBlending;
    const beamGlow = new Fx(group); beamGlow.use(true); beamGlow.soft.blending = THREE.AdditiveBlending;
    return { tuan, lan, halo, beam, beamGlow };
  }, [group]);
  const fog = useMemo(() => new THREE.Fog(0x070a12, 12, 30), []);
  const bg = useMemo(() => new THREE.Color(0x070a12), []);
  scene.fog = fog; scene.background = bg;
  const cam = camera as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK); // without this, actors + fx on the NOINK layer are culled
  poseGhost(f, cam, pool, actors);
  return <primitive object={group} dispose={null} />;
};

export const GhostDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#070a12" }}>
    <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.1, far: 100 }}>
      <hemisphereLight args={["#33415e", "#14100c", 0.95]} />
      <directionalLight position={[1.5, 5, -15]} intensity={0.8} color="#8fb0d8" />
      <pointLight position={[-2.8, 2.5, -4]} intensity={14} distance={9} decay={2} color="#ffb46b" />
      <pointLight position={[2.8, 2.5, -11]} intensity={14} distance={9} decay={2} color="#ffb46b" />
      <pointLight position={[0, 2.2, -15]} intensity={10} distance={8} decay={2} color="#9db8dd" />
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
