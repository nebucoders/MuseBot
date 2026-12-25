import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* Two visitors who follow MuseBot round the tour: a university student and a toddler.
   Each one is a point mass steered along the route behind the robot (seek + arrive, separation,
   collision with the furniture), and the body is posed from that motion every frame: stride length
   and cadence come from speed, lean comes from acceleration, the head tracks what they look at.
   The student's ponytail and the toddler's balloon are verlet chains; the backpack is a spring. */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const G = 9.81;
const UP = V(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- the two people (metres, m/s) ---------- */
const STUDENT = {
  id: 'student', name: 'Student', note: 'university freshman', color: '#ffb45e',
  thigh: 0.41, shin: 0.39, ankle: 0.065, torso: 0.5, neck: 0.075, headR: 0.108,
  hipW: 0.085, shW: 0.17, upper: 0.29, fore: 0.25,
  limbR: { thigh: [0.068, 0.05], shin: [0.048, 0.036], upper: [0.042, 0.034], fore: [0.034, 0.027] },
  foot: [0.085, 0.24],
  torsoProfile: [[0, -0.03], [0.15, -0.01], [0.155, 0.08], [0.128, 0.2], [0.148, 0.33], [0.156, 0.42], [0.12, 0.485], [0.05, 0.5], [0, 0.5]],
  torsoDepth: 0.64,
  skin: 0xb27a57, top: 0x55806f, bottom: 0x2d3a56, shoe: 0xefece6, hair: 0x1e130d,
  shinMat: 'bottom', foreMat: 'top',
  stride: 1.38, sway: 0.016, waddle: 0.045, lurch: 1, armOut: 0.07, armSwing: 1, toe: 1,
  radius: 0.24, vmax: 2.1, accel: 3.2, follow: 1.5,
  gap: 1.75, lateral: -0.2, view: { along: 1.15, toward: 0.3 },
};
const TODDLER = {
  id: 'toddler', name: 'Toddler', note: 'about two years old', color: '#3fd8ff',
  thigh: 0.165, shin: 0.15, ankle: 0.045, torso: 0.28, neck: 0.03, headR: 0.09,
  hipW: 0.055, shW: 0.105, upper: 0.13, fore: 0.115,
  limbR: { thigh: [0.047, 0.037], shin: [0.036, 0.029], upper: [0.031, 0.026], fore: [0.027, 0.023] },
  foot: [0.062, 0.125],
  torsoProfile: [[0, -0.03], [0.1, -0.01], [0.118, 0.08], [0.123, 0.17], [0.106, 0.245], [0.05, 0.275], [0, 0.28]],
  torsoDepth: 0.86,
  skin: 0xc08a64, top: 0xf2c14e, bottom: 0x3f6fb5, shoe: 0xc8343a, hair: 0x33210f,
  shinMat: 'skin', foreMat: 'skin',
  stride: 1.2, sway: 0.024, waddle: 0.1, lurch: 2.1, armOut: 0.3, armSwing: 0.55, toe: 0.3,
  radius: 0.17, vmax: 1.45, accel: 2.4, follow: 1.25,
  gap: 2.05, lateral: 0.45, view: { along: 0.35, toward: 0.85 },
};
// where people look at each exhibit
const LOOK_Y = { daruma: 1.45, matryoshka: 1.25, kantha: 2.0 };

/* ---------- rig ---------- */
const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
function limb(parent, len, r0, r1, material, x, y, z, topCap) {
  const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j);
  const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 14), material)); m.position.y = -len / 2; j.add(m);
  const end = shadow(new THREE.Mesh(new THREE.SphereGeometry(r1, 14, 10), material)); end.position.y = -len; j.add(end);
  if (topCap) j.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(r0, 14, 10), material)));
  return j;
}

function buildRig(P, scene) {
  const M = {
    skin: new THREE.MeshStandardMaterial({ color: P.skin, roughness: 0.6 }),
    top: new THREE.MeshStandardMaterial({ color: P.top, roughness: 0.85 }),
    bottom: new THREE.MeshStandardMaterial({ color: P.bottom, roughness: 0.8 }),
    shoe: new THREE.MeshStandardMaterial({ color: P.shoe, roughness: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ color: P.hair, roughness: 0.5 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x15100c, roughness: 0.3 }),
  };
  const hipH = P.thigh + P.shin + P.ankle;
  const root = new THREE.Group(); scene.add(root);
  const tilt = new THREE.Group(); root.add(tilt);
  const pelvis = new THREE.Group(); pelvis.position.y = hipH; tilt.add(pelvis);
  const hipR = P.torsoProfile[1][0];
  const hips = shadow(new THREE.Mesh(new THREE.SphereGeometry(hipR, 20, 14), M.bottom)); hips.scale.set(1, 0.72, P.torsoDepth * 1.12); pelvis.add(hips);
  const spine = new THREE.Group(); pelvis.add(spine);
  const torso = shadow(new THREE.Mesh(new THREE.LatheGeometry(P.torsoProfile.map(([r, y]) => new THREE.Vector2(r, y)), 28), M.top));
  torso.scale.z = P.torsoDepth; spine.add(torso);
  const neck = new THREE.Group(); neck.position.y = P.torso - 0.01; neck.rotation.order = 'YXZ'; spine.add(neck);
  const neckM = shadow(new THREE.Mesh(new THREE.CylinderGeometry(P.headR * 0.36, P.headR * 0.4, P.neck + 0.04, 14), M.skin)); neckM.position.y = P.neck / 2; neck.add(neckM);
  const head = new THREE.Group(); head.position.y = P.neck + P.headR * 0.88; head.rotation.order = 'YXZ'; neck.add(head);
  const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(P.headR, 28, 20), M.skin)); skull.scale.set(0.93, 1.04, 0.98); head.add(skull);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(P.headR * 0.085, 10, 8), M.eye);
    e.position.set(s * P.headR * 0.34, P.headR * 0.06, P.headR * 0.9); head.add(e);
    const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(P.headR * 0.2, 10, 8), M.skin));
    ear.scale.set(0.5, 1, 0.8); ear.position.set(s * P.headR * 0.92, 0, 0); head.add(ear);
  }
  const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(P.headR * 1.07, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), M.hair));
  cap.rotation.x = -0.42; cap.position.y = P.headR * 0.04; head.add(cap);

  const arms = [], legs = [];
  for (const s of [1, -1]) { // +x is the person's left
    const r = P.limbR;
    const shoulder = limb(spine, P.upper, r.upper[0], r.upper[1], M.top, s * P.shW, P.torso - 0.045, 0, true);
    const elbow = limb(shoulder, P.fore, r.fore[0], r.fore[1], M[P.foreMat], 0, -P.upper, 0);
    const hand = shadow(new THREE.Mesh(new THREE.SphereGeometry(r.fore[1] * 1.35, 12, 10), M.skin));
    hand.scale.set(0.8, 1.1, 1); hand.position.y = -P.fore - r.fore[1] * 1.1; elbow.add(hand);
    arms.push({ shoulder, elbow, hand, s });
    const hip = limb(pelvis, P.thigh, r.thigh[0], r.thigh[1], M.bottom, s * P.hipW, -0.01, 0);
    const knee = limb(hip, P.shin, r.shin[0], r.shin[1], M[P.shinMat], 0, -P.thigh, 0);
    const ankle = new THREE.Group(); ankle.position.y = -P.shin; knee.add(ankle);
    const shoe = shadow(new THREE.Mesh(new RoundedBoxGeometry(P.foot[0], P.ankle + 0.01, P.foot[1], 2, 0.02), M.shoe));
    shoe.position.set(0, -P.ankle / 2 + 0.004, P.foot[1] * 0.27); ankle.add(shoe);
    legs.push({ hip, knee, ankle, s });
  }
  return { root, tilt, pelvis, spine, neck, head, arms, legs, M, hipH };
}

/* ---------- verlet chain (ponytail, balloon string) ---------- */
class Chain {
  constructor(n, seg, start) {
    this.seg = seg;
    this.p = Array.from({ length: n + 1 }, (_, i) => start.clone().add(V(0, -i * seg, 0)));
    this.q = this.p.map((v) => v.clone());
  }
  integrate(dt, accel, drag) {
    for (let i = 1; i < this.p.length; i++) {
      const p = this.p[i], q = this.q[i], a = accel(i);
      const vx = (p.x - q.x) * drag, vy = (p.y - q.y) * drag, vz = (p.z - q.z) * drag;
      q.copy(p);
      p.set(p.x + vx + a.x * dt * dt, p.y + vy + a.y * dt * dt, p.z + vz + a.z * dt * dt);
    }
  }
  // rigid = keep every link at full length; otherwise links may go slack (a string)
  solve(anchor, iters, rigid) {
    this.p[0].copy(anchor);
    const d = new THREE.Vector3();
    for (let k = 0; k < iters; k++) {
      for (let i = 1; i < this.p.length; i++) {
        const a = this.p[i - 1], b = this.p[i];
        d.subVectors(b, a);
        const len = d.length() || 1e-6;
        if (!rigid && len <= this.seg) continue;
        const corr = (len - this.seg) / len;
        if (i === 1) b.addScaledVector(d, -corr);
        else { a.addScaledVector(d, corr * 0.5); b.addScaledVector(d, -corr * 0.5); }
      }
    }
  }
}

/* ---------- module ---------- */
export function createVisitors({ scene, curve, L, stops, stopS, obstacles, bounds, hud }) {
  const fx = new THREE.Group(); scene.add(fx);
  let feedbackOn = true;

  // footstep rings
  const ringGeo = new THREE.RingGeometry(0.05, 0.08, 32).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 18 }, () => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.userData.t = 9; fx.add(m); return m;
  });
  let ringIdx = 0;
  function footRing(pos, color) {
    const m = rings[ringIdx++ % rings.length];
    m.position.set(pos.x, 0.021, pos.z); m.material.color.set(color); m.userData.t = 0; m.visible = true;
  }

  const shaftGeo = new THREE.PlaneGeometry(0.035, 1).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const headGeo = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.07, 0), new THREE.Vector2(0.07, 0), new THREE.Vector2(0, 0.12)])).rotateX(Math.PI / 2);
  const markGeo = new THREE.RingGeometry(0.07, 0.1, 28).rotateX(-Math.PI / 2);

  function makePerson(P) {
    const rig = buildRig(P, scene);
    const fxMat = new THREE.MeshBasicMaterial({ color: P.color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const arrow = new THREE.Group(); arrow.position.y = 0.022;
    const shaft = new THREE.Mesh(shaftGeo, fxMat), tip = new THREE.Mesh(headGeo, fxMat);
    arrow.add(shaft, tip); fx.add(arrow);
    const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: P.color, transparent: true, opacity: 0.45, depthWrite: false }));
    mark.position.y = 0.02; fx.add(mark);
    const sv = (((-P.gap) % L) + L) % L;
    const pos = routePoint(sv, P.lateral, new THREE.Vector3());
    const tan = curve.getTangentAt(sv / L);
    const views = stops.map((st, i) => {
      if (!st.pos) return null;
      const t = curve.getTangentAt(stopS[i] / L).setY(0).normalize();
      const e = st.pos.clone().sub(st.stop).setY(0).normalize();
      return st.stop.clone().addScaledVector(t, -P.view.along).addScaledVector(e, P.view.toward);
    });
    return {
      P, rig, arrow, shaft, tip, mark, views,
      leg: P.thigh + P.shin + P.ankle, eyeH: rig.hipH + P.torso + P.neck + P.headR * 0.9,
      sv, pos, vel: V(0, 0, 0), acc: V(0, 0, 0), carrot: pos.clone(), yaw: Math.atan2(tan.x, tan.z), yawRate: 0,
      speed: 0, phase: 0, amp: 0, w: 0, run: 0, lean: 0, roll: 0, lookY: 0, lookP: 0,
      lag: 0, prevCos: [1, -1], steps: [], lastStep: -9, glanceT: 0, glanceAt: 'bot', point: 0,
    };
  }
  function routePoint(sv, lateral, out) {
    const u = (((sv / L) % 1) + 1) % 1;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    return out.set(p.x + t.z * lateral, 0, p.z - t.x * lateral); // +lateral = left of the walking direction
  }

  const people = [makePerson(STUDENT), makePerson(TODDLER)];
  const [student, toddler] = people;

  /* student extras: ponytail (verlet) and backpack (spring) */
  const R0 = student.rig, Ps = STUDENT;
  const backTie = new THREE.Mesh(new THREE.SphereGeometry(Ps.headR * 0.42, 14, 10), R0.M.hair);
  backTie.scale.set(1, 0.9, 0.8); backTie.position.set(0, Ps.headR * 0.12, -Ps.headR * 0.78); R0.head.add(shadow(backTie));
  const tailAnchorLocal = V(0, Ps.headR * 0.4, -Ps.headR * 1.0);
  student.rig.root.updateMatrixWorld(true);
  const tail = new Chain(5, 0.05, R0.head.localToWorld(tailAnchorLocal.clone()));
  const tailMeshes = tail.p.slice(1).map((_, i) => {
    const r0 = 0.03 * (1 - i * 0.14), r1 = 0.03 * (1 - (i + 1) * 0.14);
    const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(r0, Math.max(r1, 0.008), 1, 10), R0.M.hair));
    scene.add(m); return m;
  });
  const pack = new THREE.Group(); pack.position.set(0, Ps.torso - 0.07, -0.098); R0.spine.add(pack);
  const packM = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.27, 0.33, 0.13, 3, 0.035), new THREE.MeshStandardMaterial({ color: 0x8c3a2b, roughness: 0.8 })));
  packM.position.set(0, -0.17, -0.06); pack.add(packM);
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.8 });
  for (const s of [-1, 1]) {
    const st = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.012), strapMat));
    st.position.set(s * 0.075, Ps.torso - 0.15, 0.094); st.rotation.x = 0.12; R0.spine.add(st);
  }
  const packSpring = { x: 0, vx: 0, z: 0, vz: 0 };

  /* toddler extra: a helium balloon on a string tied to the right hand */
  const R1 = toddler.rig;
  const hand = R1.arms[1].hand;
  toddler.rig.root.updateMatrixWorld(true);
  const string = new Chain(11, 0.07, hand.getWorldPosition(new THREE.Vector3()));
  string.p.forEach((p, i) => { p.y += i * 0.14; string.q[i].copy(p); });
  const stringGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(string.p.length * 3), 3));
  const stringLine = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xe9e4da }));
  stringLine.frustumCulled = false; scene.add(stringLine);
  const balloon = new THREE.Group(); scene.add(balloon);
  const balloonMat = new THREE.MeshPhysicalMaterial({ color: 0xd8343c, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const bBody = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), balloonMat)); bBody.scale.set(1, 1.17, 1); bBody.position.y = 0.19; balloon.add(bBody);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.035, 10), balloonMat); knot.position.y = 0.018; balloon.add(knot);

  /* ---------- simulation step ---------- */
  const tmp = V(0, 0, 0), des = V(0, 0, 0), force = V(0, 0, 0), prevVel = V(0, 0, 0);
  const wrapS = (d) => { d %= L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };

  function lookPoint(a, ctx, out) {
    const st = stops[ctx.cur];
    if (ctx.state === 'paused' && st.pos && a.lag < 1.5) return out.copy(st.pos).setY(LOOK_Y[st.id] ?? 1.2);
    if (a === toddler && a.glanceAt === 'balloon') return out.copy(balloon.position).add(V(0, 0.2, 0));
    return out.copy(ctx.botPos).setY(ctx.botHeight * 0.8);
  }

  function physics(a, dt, ctx) {
    const P = a.P, st = stops[ctx.cur];
    const atExhibit = ctx.state === 'paused' && !!st.pos;
    const goal = atExhibit ? stopS[ctx.cur] - P.view.along : ctx.s - P.gap;
    // the carrot runs along the taped route ahead of the person, held on a leash
    const d = wrapS(goal - a.sv);
    const leash = a.pos.distanceTo(a.carrot);
    a.sv += clamp(d * 2.5, -P.vmax, P.vmax) * clamp(1 - (leash - 0.7) / 0.7, 0, 1) * dt;
    routePoint(a.sv, P.lateral, a.carrot);
    if (atExhibit) a.carrot.lerp(a.views[ctx.cur], smooth(1.4, 0.2, Math.abs(d)));
    a.lag = Math.abs(d) + leash;

    // seek + arrive
    tmp.subVectors(a.carrot, a.pos).setY(0);
    const dist = tmp.length();
    des.copy(tmp).multiplyScalar(dist > 1e-4 ? Math.min(P.vmax, dist * P.follow) / dist : 0);
    force.subVectors(des, a.vel).multiplyScalar(4);
    if (force.length() > P.accel) force.setLength(P.accel);
    // personal space: the other visitor and the robot
    for (const b of people) {
      if (b === a) continue;
      tmp.subVectors(a.pos, b.pos).setY(0);
      const dd = tmp.length(), min = P.radius + b.P.radius + 0.18;
      if (dd < min && dd > 1e-5) force.addScaledVector(tmp, ((min - dd) / dd) * 14);
    }
    tmp.subVectors(a.pos, ctx.botPos).setY(0);
    const db = tmp.length(), minB = P.radius + ctx.botRadius + 0.25;
    if (db < minB && db > 1e-5) force.addScaledVector(tmp, ((minB - db) / db) * 16);

    prevVel.copy(a.vel);
    a.vel.addScaledVector(force, dt);
    a.pos.addScaledVector(a.vel, dt);
    // hard contacts: plinths, bench, the kantha frame, walls, the robot
    const solid = (cx, cz, r) => {
      tmp.set(a.pos.x - cx, 0, a.pos.z - cz);
      const dd = tmp.length(), rr = r + P.radius;
      if (dd >= rr || dd < 1e-6) return;
      tmp.divideScalar(dd);
      a.pos.set(cx + tmp.x * rr, 0, cz + tmp.z * rr);
      const vn = a.vel.dot(tmp);
      if (vn < 0) a.vel.addScaledVector(tmp, -vn);
    };
    for (const o of obstacles) solid(o.x, o.z, o.r);
    solid(ctx.botPos.x, ctx.botPos.z, ctx.botRadius);
    const bx = bounds.x - P.radius, bz0 = bounds.z0 + P.radius, bz1 = bounds.z1 - P.radius;
    if (Math.abs(a.pos.x) > bx) { a.pos.x = Math.sign(a.pos.x) * bx; a.vel.x = 0; }
    if (a.pos.z < bz0) { a.pos.z = bz0; a.vel.z = Math.max(a.vel.z, 0); }
    if (a.pos.z > bz1) { a.pos.z = bz1; a.vel.z = Math.min(a.vel.z, 0); }

    tmp.subVectors(a.vel, prevVel).divideScalar(dt);
    a.acc.x = damp(a.acc.x, tmp.x, 10, dt); a.acc.z = damp(a.acc.z, tmp.z, 10, dt);
    a.speed = Math.hypot(a.vel.x, a.vel.z);

    // heading: face the way they walk; when standing, turn towards what they are looking at
    let want = a.yaw;
    if (a.speed > 0.12) want = Math.atan2(a.vel.x, a.vel.z);
    else { lookPoint(a, ctx, tmp); want = Math.atan2(tmp.x - a.pos.x, tmp.z - a.pos.z); }
    const k = a.speed > 0.12 ? 7 : 2.5;
    const dy = wrapAngle(want - a.yaw) * (1 - Math.exp(-k * dt));
    a.yaw = wrapAngle(a.yaw + dy);
    a.yawRate = damp(a.yawRate, dy / dt, 10, dt);

    // gait: stride from the Froude number, half a cycle per step
    const vh = a.speed / Math.sqrt(G * a.leg);
    const stepLen = a.leg * P.stride * Math.pow(vh, 0.6);
    a.amp = Math.asin(Math.min(stepLen / (2 * a.leg), 0.6)) * (1 + 0.25 * a.run);
    a.phase += (Math.PI * a.speed / Math.max(stepLen, 0.06 * a.leg)) * dt;
    a.w = damp(a.w, smooth(0.04, 0.3, a.speed), 8, dt);
    a.run = damp(a.run, smooth(0.5, 0.78, vh), 6, dt);
  }

  function pose(a, dt, time, ctx) {
    const P = a.P, R = a.rig, W = a.w, Rn = a.run, A = a.amp, ph = a.phase;
    const still = 1 - W;
    R.root.position.copy(a.pos);
    R.root.rotation.y = a.yaw;

    // legs
    R.legs.forEach((lg, k) => {
      const q = ph + k * Math.PI, sn = Math.sin(q), cs = Math.cos(q);
      const th = (-A * sn - 0.1 * Rn) * W;
      const kn = 0.05 + W * (A * (1.1 + 0.9 * Rn) * Math.max(0, cs) + 0.3 * Rn * Math.max(0, -cs) + 0.04);
      lg.hip.rotation.x = th;
      lg.knee.rotation.x = kn + (a === toddler ? still * 0.06 * Math.max(0, Math.sin(time * 3.4)) : 0);
      lg.ankle.rotation.x = -(th + kn) + W * A * 0.7 * P.toe * Math.max(0, -sn) * Math.max(0, -cs);
      lg.hip.rotation.z = lg.s * 0.02;
      // footstep: the swing ends (heel strike) when cos(q) turns negative
      if (a.prevCos[k] > 0 && cs <= 0 && W > 0.35) {
        lg.ankle.getWorldPosition(tmp);
        if (feedbackOn) footRing(tmp, P.color);
        a.steps.push(time); if (a.steps.length > 6) a.steps.shift();
        a.lastStep = time;
      }
      a.prevCos[k] = cs;
    });

    // pelvis: vault over the stance leg, sway towards it, drop on the swing side
    const drop = a.leg * (1 - Math.cos(A)) * 0.6 * W + Rn * a.leg * 0.06;
    const bob = W * a.leg * 0.028 * Math.cos(2 * ph) * (1 - 1.7 * Rn);
    R.pelvis.position.y = R.hipH - drop + bob - (a === toddler ? still * 0.008 * Math.max(0, Math.sin(time * 3.4)) : 0);
    R.pelvis.position.x = -P.sway * Math.cos(ph) * W + still * 0.012 * Math.sin(time * 0.55 + (a === toddler ? 2 : 0));
    R.pelvis.rotation.z = -P.waddle * Math.cos(ph) * W;
    R.pelvis.rotation.y = -0.22 * A * Math.sin(ph) * W;
    R.spine.rotation.z = P.waddle * P.lurch * Math.cos(ph) * W;
    R.spine.rotation.y = 0.4 * A * Math.sin(ph) * W;
    R.spine.rotation.x = 0.018 * Math.sin(time * 1.7) + 0.05 * Rn;

    // arms swing against the legs
    R.arms.forEach((am, k) => {
      const q = ph + k * Math.PI;
      am.shoulder.rotation.x = A * (1 + 0.5 * Rn) * P.armSwing * Math.sin(q) * W;
      am.shoulder.rotation.z = am.s * (P.armOut + 0.06 * Rn);
      am.elbow.rotation.x = -(0.12 + 0.18 * W + 1.15 * Rn) - 0.3 * A * W * Math.max(0, -Math.sin(q));
    });
    if (a === toddler) {
      // right hand up, holding the balloon string
      const r = R.arms[1];
      r.shoulder.rotation.x = -0.55 + 0.15 * A * Math.sin(ph) * W;
      r.shoulder.rotation.z = -0.18;
      r.elbow.rotation.x = -0.75;
      // left hand points at the exhibit now and then
      const st = stops[ctx.cur];
      const wantPoint = ctx.state === 'paused' && st.pos && a.speed < 0.2 && (time % 6.5) < 2.6 ? 1 : 0;
      a.point = damp(a.point, wantPoint, 5, dt);
      const l = R.arms[0];
      l.shoulder.rotation.x = THREE.MathUtils.lerp(l.shoulder.rotation.x, -1.75, a.point);
      l.shoulder.rotation.z = THREE.MathUtils.lerp(l.shoulder.rotation.z, 0.12, a.point);
      l.elbow.rotation.x = THREE.MathUtils.lerp(l.elbow.rotation.x, -0.08, a.point);
    }

    // whole-body lean: forward into acceleration and speed, sideways into turns
    const fwdX = Math.sin(a.yaw), fwdZ = Math.cos(a.yaw);
    const aF = a.acc.x * fwdX + a.acc.z * fwdZ, aL = a.acc.x * fwdZ - a.acc.z * fwdX;
    a.lean = damp(a.lean, clamp(aF * 0.045 + Rn * 0.13 + W * 0.03, -0.16, 0.3), 8, dt);
    a.roll = damp(a.roll, clamp(-aL * 0.05, -0.22, 0.22), 8, dt);
    R.tilt.rotation.x = a.lean;
    R.tilt.rotation.z = a.roll;

    // head tracks what they are looking at
    if (a === toddler && (a.glanceT -= dt) < 0) { a.glanceAt = a.glanceAt === 'bot' ? 'balloon' : 'bot'; a.glanceT = a.glanceAt === 'bot' ? 3 + Math.random() * 3 : 1.2 + Math.random(); }
    lookPoint(a, ctx, tmp);
    const dx = tmp.x - a.pos.x, dz = tmp.z - a.pos.z, dyH = tmp.y - (a.eyeH + R.pelvis.position.y - R.hipH);
    const yawRel = clamp(wrapAngle(Math.atan2(dx, dz) - a.yaw), -1.15, 1.15);
    const pitch = clamp(Math.atan2(dyH, Math.hypot(dx, dz)), -0.55, 0.6);
    a.lookY = damp(a.lookY, yawRel, 5, dt); a.lookP = damp(a.lookP, pitch, 5, dt);
    R.neck.rotation.y = a.lookY * 0.45 - R.spine.rotation.y - R.pelvis.rotation.y;
    R.head.rotation.y = a.lookY * 0.55;
    R.neck.rotation.x = -a.lookP * 0.3;
    R.head.rotation.x = -a.lookP * 0.7 - a.lean * 0.6 - R.spine.rotation.x;
    R.head.rotation.z = -a.roll * 0.5 - R.spine.rotation.z;

    // feedback overlays
    a.arrow.visible = feedbackOn && a.speed > 0.05;
    if (a.arrow.visible) {
      const len = 0.15 + a.speed * 0.55;
      a.arrow.position.set(a.pos.x, 0.022, a.pos.z);
      a.arrow.rotation.y = Math.atan2(a.vel.x, a.vel.z);
      a.shaft.scale.z = len; a.tip.position.z = len;
    }
    a.mark.visible = feedbackOn;
    a.mark.position.set(a.carrot.x, 0.02, a.carrot.z);
  }

  function secondary(dt, time) {
    // backpack: a damped spring driven by the student's acceleration and turning
    const a = student;
    const fwdX = Math.sin(a.yaw), fwdZ = Math.cos(a.yaw);
    const aF = a.acc.x * fwdX + a.acc.z * fwdZ, aL = a.acc.x * fwdZ - a.acc.z * fwdX;
    const S = packSpring;
    S.vx += (-55 * S.x - 6 * S.vx + aF * 0.9 + a.w * 0.35 * Math.sin(2 * a.phase) * a.speed) * dt; S.x += S.vx * dt;
    S.vz += (-55 * S.z - 6 * S.vz - aL * 0.6) * dt; S.z += S.vz * dt;
    pack.rotation.x = clamp(S.x, -0.4, 0.4) - 0.05;
    pack.rotation.z = clamp(S.z, -0.3, 0.3);

    // ponytail: rigid verlet links, gravity, a little bending stiffness, kept outside the head
    R0.root.updateMatrixWorld(true);
    const anchor = R0.head.localToWorld(tailAnchorLocal.clone());
    const headC = R0.head.getWorldPosition(new THREE.Vector3());
    const g = V(0, -G, 0);
    tail.integrate(dt, () => g, 0.9);
    // rest shape hangs with gravity, kicked out slightly behind the head
    const back = R0.head.localToWorld(V(0, 0, -1)).sub(headC).setY(0).normalize();
    for (let i = 1; i < tail.p.length; i++) {
      tail.p[i].lerp(tmp.copy(anchor).addScaledVector(back, 0.02 * i).add(V(0, -0.045 * i, 0)), 0.03);
    }
    tail.solve(anchor, 4, true);
    for (let i = 2; i < tail.p.length; i++) {
      const d = tail.p[i].clone().sub(headC), min = Ps.headR * 1.1;
      if (d.length() < min) tail.p[i].copy(headC).addScaledVector(d.normalize(), min);
    }
    tailMeshes.forEach((m, i) => {
      const p0 = tail.p[i], p1 = tail.p[i + 1];
      tmp.subVectors(p0, p1); const len = tmp.length() || 1e-4;
      m.position.addVectors(p0, p1).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len));
      m.scale.set(1, len * 1.2, 1);
    });

    // balloon: buoyant end, light string, air drag; the string can go slack
    R1.root.updateMatrixWorld(true);
    const h = hand.getWorldPosition(new THREE.Vector3());
    const last = string.p.length - 1;
    const sway = V(Math.sin(time * 0.7) * 0.25, 0, Math.cos(time * 0.53) * 0.25);
    const lift = V(0, 3.2, 0).add(sway), strG = V(0, -1.2, 0);
    string.integrate(dt, (i) => (i === last ? lift : strG), 0.985);
    string.solve(h, 8, false);
    const top = bounds.h - 0.4;
    for (const p of string.p) {
      p.x = clamp(p.x, -bounds.x + 0.2, bounds.x - 0.2); p.z = clamp(p.z, bounds.z0 + 0.2, bounds.z1); if (p.y > top) p.y = top;
    }
    const arr = stringGeo.attributes.position.array;
    string.p.forEach((p, i) => { arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z; });
    stringGeo.attributes.position.needsUpdate = true;
    balloon.position.copy(string.p[last]);
    tmp.subVectors(string.p[last], string.p[last - 1]).normalize();
    balloon.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(UP, tmp), 1 - Math.exp(-8 * dt));
  }

  /* ---------- live HUD ---------- */
  const rows = people.map((a) => {
    const row = document.createElement('div'); row.className = 'mrow';
    row.style.setProperty('--c', a.P.color);
    row.innerHTML = `<span class="mdot"></span><span class="mname">${a.P.name} <small>${a.P.note}</small></span>`
      + '<span class="mstate"></span><span class="mbar"><i></i></span><span class="mnums"></span>';
    hud.list.append(row);
    return { dot: row.querySelector('.mdot'), state: row.querySelector('.mstate'), bar: row.querySelector('.mbar i'), nums: row.querySelector('.mnums') };
  });
  let hudT = 0;
  function updateHud(dt, time, ctx) {
    people.forEach((a, i) => { rows[i].dot.style.transform = `scale(${1 + 0.8 * Math.max(0, 1 - (time - a.lastStep) / 0.25)})`; });
    if ((hudT -= dt) > 0) return;
    hudT = 0.12;
    people.forEach((a, i) => {
      const st = stops[ctx.cur];
      const recent = a.steps.filter((t) => time - t < 3);
      const cadence = recent.length > 2 ? ((recent.length - 1) / (recent.at(-1) - recent[0])) * 60 : 0;
      const toBot = Math.max(0, Math.hypot(a.pos.x - ctx.botPos.x, a.pos.z - ctx.botPos.z) - ctx.botRadius - a.P.radius);
      let label = 'Standing';
      if (a.speed < 0.1) label = ctx.state === 'paused' && st.pos && a.lag < 1.5 ? `Looking at ${st.name}` : 'Standing';
      else if (a.run > 0.5) label = a.lag > 1.2 ? 'Running to catch up' : 'Running';
      else label = a.lag > 1.5 ? 'Catching up' : a.speed < 0.45 ? 'Strolling' : 'Walking';
      rows[i].state.textContent = label;
      rows[i].bar.style.width = `${Math.min(100, (a.speed / a.P.vmax) * 100).toFixed(0)}%`;
      rows[i].nums.textContent = `${a.speed.toFixed(2)} m/s · ${Math.round(cadence)} steps/min · ${toBot.toFixed(1)} m from MuseBot`;
    });
    hud.bot.textContent = `MuseBot: ${ctx.botMsg}`;
  }

  return {
    people,
    setFeedback(on) { feedbackOn = on; hud.root.hidden = !on; if (!on) rings.forEach((r) => { r.visible = false; }); },
    update(frameDt, realDt, ctx) {
      // fixed sub-steps keep the springs and chains stable at 2x speed
      const n = Math.max(1, Math.ceil(frameDt / (1 / 90)));
      const h = frameDt / n;
      for (let k = 0; k < n; k++) {
        for (const a of people) physics(a, h, ctx);
        secondary(h, ctx.time);
      }
      for (const a of people) pose(a, frameDt, ctx.time, ctx);
      for (const r of rings) {
        if (!r.visible) continue;
        r.userData.t += realDt;
        const t = r.userData.t / 0.9;
        r.scale.setScalar(1 + t * 2.4);
        r.material.opacity = 0.85 * (1 - t);
        if (t >= 1) r.visible = false;
      }
      if (feedbackOn) updateHud(realDt, ctx.time, ctx);
      const lag = Math.max(...people.map((a) => a.lag));
      const ready = people.every((a) => a.lag < 0.45 && a.speed < 0.3);
      return { lag, ready };
    },
  };
}
