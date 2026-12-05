// Small functional interiors for the campus facilities (Issue #3, double-click on a building).
// Each room has its own equipment and a live status display bound to the shared demo state.
// Educational diagrams only: not real plant, switchgear, UPS or network designs.
import * as THREE from 'three';
import { coolingView, powerView, upsView, networkView } from './facility-ops.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MODE_COLOR = { on: 0x6fe7d2, off: 0x56636e, warn: 0xffad5c };

export const ROOM_POSES = Object.freeze({
  COOLING: { eye: [9.5, 7.5, 10.5], target: [-.3, 1.2, -1] },
  POWER: { eye: [8.5, 7, 10.5], target: [-.5, 1.3, -1.5] },
  UPS: { eye: [9, 7.2, 10], target: [-.5, 1.1, -1] },
  NETWORK: { eye: [8.5, 6.8, 10], target: [-.5, 1.4, -1.5] },
});
export const ROOM_TITLES = Object.freeze({ COOLING: '보조 냉각 펌프실 · AUX-C1', POWER: '배전실 · A/B 수전', UPS: 'UPS · 배터리실', NETWORK: '네트워크 MMR · 업링크' });

function canvasPanel(w, h) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return { canvas, texture, ctx: canvas.getContext('2d') };
}
function signTexture(text, sub, color = '#b9d8ff') {
  const p = canvasPanel(512, 128), c = p.ctx; c.fillStyle = '#0c1928'; c.fillRect(0, 0, 512, 128); c.fillStyle = color; c.fillRect(0, 0, 6, 128);
  c.font = '600 44px Consolas, "Malgun Gothic", monospace'; c.fillText(text, 22, 56); c.font = '26px "Malgun Gothic", sans-serif'; c.fillStyle = '#a9bccb'; c.fillText(sub, 24, 102); return p.texture;
}

export function createInteriors() {
  const root = new THREE.Group(), rooms = {}, anim = { cooling: { rotors: [], dots: [], curves: [], beacon: null, dotMat: null }, ups: {}, network: {}, power: {} };
  const mat = {
    floor: new THREE.MeshStandardMaterial({ color: 0x8d96a2, metalness: .05, roughness: .85 }), slab: new THREE.MeshStandardMaterial({ color: 0x525965, metalness: .35, roughness: .6 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xc1c5cc, metalness: .05, roughness: .85 }), dark: new THREE.MeshStandardMaterial({ color: 0x282e39, metalness: .6, roughness: .4 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x99a6b8, metalness: .8, roughness: .35 }), blue: new THREE.MeshStandardMaterial({ color: 0x3467a0, metalness: .5, roughness: .4 }),
    supply: new THREE.MeshStandardMaterial({ color: 0x9aafc5, metalness: .4, roughness: .45 }), ret: new THREE.MeshStandardMaterial({ color: 0xaeb4bc, metalness: .6, roughness: .4 }),
    cabinet: new THREE.MeshStandardMaterial({ color: 0xa8b1be, metalness: .45, roughness: .55 }), fiber: new THREE.MeshStandardMaterial({ color: 0xe3b841, metalness: .3, roughness: .5 }),
    guard: new THREE.MeshStandardMaterial({ color: 0xe9b632, metalness: .25, roughness: .5 }),
    coldBand: new THREE.MeshStandardMaterial({ color: 0x397bc1, metalness: .25, roughness: .5 }),
    warmBand: new THREE.MeshStandardMaterial({ color: 0xce7145, metalness: .25, roughness: .5 }),
  };
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const box = (g, m, x, y, z, w, h, d) => { const mesh = new THREE.Mesh(boxGeo, m); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
  const sign = (g, text, sub, x, y, z, w = 2.4, rotY = 0, color) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTexture(text, sub, color), toneMapped: false })); s.position.set(x, y, z); s.rotation.y = rotY; g.add(s); return s; };
  const tube = (g, pts, m, r = .14) => { const curve = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) curve.add(new THREE.LineCurve3(V(...pts[i - 1]), V(...pts[i]))); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 10, false), m)); return curve; };
  // Issue #11 P4: shared geometries + instancing for the denser facility detail (one draw call per kind).
  const cylGeo = new THREE.CylinderGeometry(.5, .5, 1, 16), torusGeo = new THREE.TorusGeometry(.22, .035, 8, 20), discGeo = new THREE.CylinderGeometry(.5, .5, .06, 20);
  const faceMat = new THREE.MeshBasicMaterial({ color: 0xe8eef2, toneMapped: false }), redMat = new THREE.MeshStandardMaterial({ color: 0xb0423f, metalness: .4, roughness: .5 });
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  function inst(g, geo, m, list) { // list: [x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0]
    const mesh = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0], i) => mesh.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y, z), Q.clone().setFromEuler(E.set(rx, ry, rz)), V(sx, sy, sz))));
    mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh;
  }
  // Each plant room keeps its own floor and wall finish (sealed concrete, raised floor, painted block) with a
  // dark base band, so the rooms are not one white box and pale metal equipment separates from the walls.
  const LOOK = {
    COOLING: { floor: 0x666b71, wall: 0xa3a9b0, base: 0x454b53 },
    POWER: { floor: 0x63666b, wall: 0xaeafb2, base: 0x4c5056 },
    UPS: { floor: 0x606469, wall: 0xa8adb4, base: 0x464b52 },
    NETWORK: { floor: 0x5e646c, wall: 0xa6abb2, base: 0x343941 },
  };
  function shell(g, id) {
    const look = LOOK[id], floor = mat.floor.clone(), wall = mat.wall.clone(), base = mat.dark.clone();
    floor.color.setHex(look.floor); wall.color.setHex(look.wall); base.color.setHex(look.base); base.metalness = .2; base.roughness = .7;
    box(g, mat.slab, 0, -.3, 0, 15, .5, 11); box(g, floor, 0, -.02, 0, 14.6, .06, 10.6);
    for (let x = -7; x <= 7; x += 1) box(g, mat.slab, x, .015, 0, .012, .01, 10.6);
    box(g, wall, 0, 2, -5.3, 14.6, 4, .15); box(g, wall, -7.3, 2, 0, .15, 4, 10.6);
    box(g, base, 0, .45, -5.215, 14.6, .9, .02); box(g, base, -7.215, .45, 0, .02, .9, 10.6);
    const luminaire=new THREE.MeshBasicMaterial({color:0xf4f7ff,toneMapped:false});
    inst(g,boxGeo,mat.metal,[-4.8,0,4.8].map(x=>[x,4.0,-4.6,3.5,.1,.25]));
    inst(g,boxGeo,luminaire,[-4.8,0,4.8].map(x=>[x,3.94,-4.6,3.3,.025,.18]));
    // Ceiling edges stay cut away for an unobstructed camera; the work lights in scene.js illuminate below them.
    inst(g,boxGeo,mat.metal,[[-6.8,3.85,-1.6,.3,.12,5.8]]);
    inst(g,boxGeo,luminaire,[[-6.8,3.77,-1.6,.2,.025,5.6]]);
    // Marked maintenance walkway, floor drains and wall-mounted electrical conduit.
    inst(g,boxGeo,mat.fiber,[[-.6,.025,1, .04,.015,7.8],[1.2,.025,1,.04,.015,7.8]]);
    inst(g,boxGeo,mat.dark,Array.from({length:30},(_,i)=>[-6.8+i*.45,.02,-4.7,.25,.015,.15]));
    inst(g,boxGeo,mat.metal,[[0,3.25,-5.18,14,.035,.045],[-6.8,1.65,-5.18,.04,3.2,.04]]);
  }
  function display(g, x, y, z, w, h, rotY = 0) {
    const p = canvasPanel(1024, Math.round(1024 * h / w)); box(g, mat.dark, x, y, z - .05, w + .15, h + .15, .08);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: p.texture, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return p;
  }

  // ---- Cooling pump room ----
  { const g = new THREE.Group(); shell(g, 'COOLING'); rooms.COOLING = g;
    for (const [i, z] of [[0, 1.4], [1, -1.4], [2, 3.9]]) {
      box(g, mat.dark, -3.5, .2, z, 3, .3, 1.4);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 1.3, 24), mat.blue); motor.rotation.z = Math.PI / 2; motor.position.set(-4.3, .85, z); motor.castShadow = true; g.add(motor);
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .5, 24), mat.metal); volute.rotation.x = Math.PI / 2; volute.position.set(-2.8, .9, z); g.add(volute);
      // Yellow coupling guard, blue motor paint, bare metal housing: mechanical parts keep distinct materials.
      box(g, mat.guard, -3.45, .84, z, .4, .67, .74);
      const rotor = new THREE.Group(); rotor.position.set(-5.02, .85, z); g.add(rotor); anim.cooling.rotors.push(rotor);
      for (let b = 0; b < 4; b++) { const blade = new THREE.Mesh(boxGeo, mat.metal); blade.scale.set(.04, .7, .1); blade.rotation.x = b * Math.PI / 4; rotor.add(blade); }
      sign(g, `PUMP P-${i + 1}`, i === 2 ? '예비 펌프 (대기)' : '순환 펌프', -3.5, 1.9, z + .75, 1.8, 0, i === 2 ? '#e0b067' : undefined);
    }
    // Pump discharge valves (red handwheels), pressure gauges and the standby branch tying P-3 into the header.
    tube(g, [[-2.2, .9, 3.9], [-.6, .9, 3.9], [-.6, .9, 1.4]], mat.supply, .12);
    inst(g, torusGeo, redMat, [[-1.7, 1.35, 1.4, 1, 1, 1, 0, Math.PI / 2], [-1.7, 1.35, -1.4, 1, 1, 1, 0, Math.PI / 2], [-1.2, 1.35, 3.9, 1, 1, 1, 0, Math.PI / 2], [1.4, 1.45, -.6, 1, 1, 1], [-1.4, 1.45, -3.1, 1, 1, 1]]);
    inst(g, cylGeo, mat.metal, [[-1.7, 1.12, 1.4, .05, .45, .05], [-1.7, 1.12, -1.4, .05, .45, .05], [-1.2, 1.12, 3.9, .05, .45, .05], [1.4, 1.2, -.6, .05, .5, .05], [-1.4, 1.2, -3.1, .05, .5, .05]]);
    const gauges = [[-2.5, 1.6, 1.4], [-2.5, 1.6, -1.4], [-2.5, 1.6, 3.9], [3.6, 1.8, -1.1], [3.6, 1.8, -2.6]];
    inst(g, discGeo, mat.dark, gauges.map(([x, y, z]) => [x, y, z, .34, 1, .34, Math.PI / 2]));
    inst(g, discGeo, faceMat, gauges.map(([x, y, z]) => [x, y, z + .035, .28, .4, .28, Math.PI / 2]));
    inst(g, cylGeo, mat.metal, gauges.map(([x, y, z]) => [x, (y + .9) / 2, z, .03, y - .9, .03]));
    // Temperature sensors (TT) on supply/return headers
    inst(g, cylGeo, mat.fiber, [[0, 1.15, .4, .06, .3, .06], [3.5, 2.25, -1.8, .06, .3, .06], [3.5, 2.65, -3.6, .06, .3, .06], [-2.2, 1.15, -2.4, .06, .3, .06]]);
    sign(g, 'TT-01 공급 / TT-02 환수', '온도 센서 (모식)', 3.5, 3.1, -1.5, 2, 0, '#c9a443');
    // Pipe supports under the overhead headers
    inst(g, boxGeo, mat.dark, [[2.5, 1, -1.8, .08, 2, .08], [4.5, 1, -1.8, .08, 2, .08], [2.5, 1.2, -3.6, .08, 2.4, .08], [4.5, 1.2, -3.6, .08, 2.4, .08], [0, .45, -.6, .08, .9, .08], [-1, .45, -3.1, .08, .9, .08]]);
    // Two air-cooled chiller modules feeding the loop, with fan discs (rotate with the pumps' demo state)
    for (const [k, z] of [[1, 1.7], [2, 3.8]]) { box(g, mat.cabinet, 4.6, .8, z, 3, 1.6, 1.6); box(g, mat.dark, 4.6, .8, z + .81, 2.6, 1.1, .02);
      sign(g, `CHILLER CH-${k}`, '공랭 칠러 (모식)', 4.6, 2.35, z + .4, 1.9); }
    inst(g, discGeo, mat.metal, [[3.7, 1.64, 1.7, .8, 1, .8], [5.5, 1.64, 1.7, .8, 1, .8], [3.7, 1.64, 3.8, .8, 1, .8], [5.5, 1.64, 3.8, .8, 1, .8]]);
    tube(g, [[3.1, .6, 1.7], [1.4, .6, 1.7], [1.4, .6, -.6]], mat.supply, .1); tube(g, [[3.1, .6, 3.8], [.6, .6, 3.8], [.6, .6, 1.4], [0, .6, 1.4]], mat.ret, .1);
    // Expansion tank and make-up water line
    const tank = new THREE.Mesh(cylGeo, mat.blue); tank.position.set(-.4, 1.3, -4.4); tank.scale.set(.9, 2.6, .9); tank.castShadow = true; g.add(tank);
    sign(g, 'EXPANSION TANK', '팽창 탱크', -.4, 2.95, -3.9, 1.6);
    // Overhead cable tray along the back wall (instanced rungs)
    inst(g, boxGeo, mat.metal, [[0, 3.55, -4.8, 13.6, .04, .04], [0, 3.55, -4.35, 13.6, .04, .04], ...Array.from({ length: 28 }, (_, k) => [-6.6 + k * .49, 3.55, -4.58, .03, .03, .45])]);
    // plate heat exchanger
    box(g, mat.metal, 2.4, 1.2, -2.6, 1.8, 2.4, .2); box(g, mat.metal, 2.4, 1.2, -1.1, 1.8, 2.4, .2);
    const plates = new THREE.InstancedMesh(boxGeo, mat.blue, 24); for (let k = 0; k < 24; k++) plates.setMatrixAt(k, new THREE.Matrix4().compose(V(2.4, 1.2, -2.45 + k * .055), new THREE.Quaternion(), V(1.6, 2.2, .03))); g.add(plates);
    // Heat-exchanger tie rods, pump motor cooling fins and gauge needles (all instanced).
    inst(g,cylGeo,mat.metal,[-.05,.55,1.15,1.75].flatMap(y=>[1.65,3.15].map(x=>[x,y+.35,-1.9,.04,1.85,.04,Math.PI/2])));
    inst(g,torusGeo,mat.metal,[1.4,-1.4,3.9].flatMap(z=>Array.from({length:9},(_,i)=>[-4.82+i*.12,.85,z,2,2,2,0,Math.PI/2])));
    inst(g,boxGeo,redMat,gauges.map(([x,y,z])=>[x+.025,y+.035,z+.061,.025,.12,.014,0,0,-.55]));
    box(g,mat.cabinet,-6.7,1.25,-3.4,.7,2.3,1.15);
    sign(g,'MCC / PUMP','전동기 제어반 · 시설팀',-6.32,2.55,-3.4,1.6,Math.PI/2);
    sign(g, 'HEAT EXCHANGER', '판형 열교환기', 2.4, 2.75, -1, 2.2);
    const sup = tube(g, [[-2.2, .9, 1.4], [0, .9, 1.4], [0, .9, -.6], [1.4, .9, -.6], [1.4, 2.0, -1.8], [6.6, 2.0, -1.8], [6.6, 3.4, -1.8]], mat.supply);
    const ret = tube(g, [[6.2, 3.4, -3.6], [6.2, 2.4, -3.6], [1.4, 2.4, -3.6], [1.4, .9, -3.1], [-2.2, .9, -3.1], [-2.2, .9, -1.4]], mat.ret);
    // Coloured identification bands on silver supply/return pipes, not a colour wash over the entire room.
    inst(g,cylGeo,mat.coldBand,[2.8,4.3,5.8].map(x=>[x,2,-1.8,.31,.14,.31,0,0,Math.PI/2]));
    inst(g,cylGeo,mat.warmBand,[2.8,4.3,5.8].map(x=>[x,2.4,-3.6,.31,.14,.31,0,0,Math.PI/2]));
    sign(g,'SUPPLY →','공급 · 파랑 식별띠',5.1,2.3,-1.55,1.6,0,'#9bcaff');
    sign(g,'← RETURN','환수 · 주황 식별띠',4.6,2.9,-3.35,1.6,0,'#f0b68e');
    anim.cooling.curves = [sup, ret]; anim.cooling.dotMat = new THREE.MeshBasicMaterial({ color: 0x6fe7d2, toneMapped: false });
    for (let c = 0; c < 2; c++) for (let k = 0; k < 10; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), anim.cooling.dotMat); g.add(d); anim.cooling.dots.push({ d, c, offset: k / 10 }); }
    sign(g, '→ 서버동 01', '공급 (차가운 물)', 6, 3.7, -1.2, 2.2, 0, '#6fe7d2'); sign(g, '← 환수', '서버동에서 돌아온 물', 5.6, 3.7, -3.2, 2.2, 0, '#e0b067');
    anim.cooling.beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshBasicMaterial({ color: MODE_COLOR.on, toneMapped: false })); anim.cooling.beacon.position.set(-1.2, 3.5, -5); g.add(anim.cooling.beacon);
    anim.cooling.display = display(g, -3.4, 2.5, -5.15, 4.4, 2.2);
  }
  // ---- Power distribution room ----
  { const g = new THREE.Group(); shell(g, 'POWER'); rooms.POWER = g; anim.power.leds = [];
    for (let k = 0; k < 8; k++) { const x = -5.4 + k * 1.15; box(g, mat.cabinet, x, 1.1, -4.4, 1.05, 2.2, 1.1); box(g, mat.dark, x, 1.5, -3.84, .6, .35, .02);
      const led = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x6fe7d2, toneMapped: false })); led.position.set(x + .3, 1.9, -3.83); led.scale.set(.12, .12, .02); g.add(led); anim.power.leds.push(led); }
    box(g, mat.dark, -5.4, .9, 1.5, 2, 1.8, 2.4); for (let f = 0; f < 9; f++) box(g, mat.metal, -6.45, .9, .5 + f * .25, .06, 1.6, .12);
    sign(g, 'TRANSFORMER', '변압기 (모식)', -5.4, 2.3, 2.75, 2.2);
    tube(g, [[-6.8, 3.2, -3.3], [6.5, 3.2, -3.3]], new THREE.MeshStandardMaterial({ color: 0xc79c55, metalness: .7, roughness: .35 }), .09);
    tube(g, [[-6.8, 2.9, -3], [6.5, 2.9, -3]], new THREE.MeshStandardMaterial({ color: 0x4a9fb0, metalness: .7, roughness: .35 }), .09);
    sign(g, 'FEED A', 'A 수전 (상용)', 4.6, 3.55, -3.3, 1.8, 0, '#e4bf7d'); sign(g, 'FEED B', 'B 수전 (이중화)', 4.6, 2.5, -2.9, 1.8, 0, '#7fd3e0');
    anim.power.display = display(g, 2.8, 1.6, -5.15, 4, 2);
  }
  // ---- UPS / battery room ----
  { const g = new THREE.Group(); shell(g, 'UPS'); rooms.UPS = g; anim.ups.bars = [];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) { const x = -4.2 + k * 1, z = -2.6 + row * 2.2; box(g, mat.cabinet, x, .95, z, .85, 1.9, .9);
      const bar = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x6fe7d2, toneMapped: false })); bar.position.set(x, .95, z + .46); bar.scale.set(.08, 1.4, .02); g.add(bar); anim.ups.bars.push(bar); }
    sign(g, 'BATTERY STRINGS', '배터리 랙 (모식)', -1.7, 2.4, 2.3, 2.6);
    for (const x of [3.4, 4.6]) { box(g, mat.blue, x, 1.1, -4.2, 1.1, 2.2, 1.2); box(g, mat.dark, x, 1.6, -3.58, .7, .4, .02); }
    sign(g, 'UPS MODULE', '무정전 전원장치', 4, 2.6, -3.55, 2.2);
    anim.ups.display = display(g, -3.6, 2.6, -5.15, 3.8, 1.8);
  }
  // ---- Network meet-me room ----
  { const g = new THREE.Group(); shell(g, 'NETWORK'); rooms.NETWORK = g; anim.network.ports = [];
    for (let k = 0; k < 5; k++) { const x = -4.6 + k * 1.4; box(g, mat.dark, x, 1.15, -3.2, 1, 2.3, 1);
      for (let p = 0; p < 24; p++) { const led = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0x6fe7d2, toneMapped: false })); led.position.set(x - .4 + (p % 8) * .11, .8 + Math.floor(p / 8) * .45, -2.69); led.scale.set(.05, .04, .02); g.add(led); anim.network.ports.push({ led, uplink: k === 2 && p < 8 }); } }
    sign(g, 'UPLINK · HALL 01', '서버동 01 업링크 (D-06 ToR 포함)', -1.8, 2.75, -2.68, 2.6);
    tube(g, [[-6.8, 3.4, -3.2], [6.6, 3.4, -3.2]], mat.fiber, .12); tube(g, [[6.6, 3.4, -3.2], [6.6, 3.4, 3.5]], mat.fiber, .12);
    sign(g, '국제 가상 회선 →', '부산 권역 육양국 · 국내망 (가상)', 4.2, 3.75, -3.1, 2.6, 0, '#c9a443');
    box(g, mat.blue, 4, .9, 1.5, 1.6, 1.8, 1.2); sign(g, 'CORE ROUTER', '코어 라우터 (모식)', 4, 2.1, 2.15, 2);
    // Issue #11 P4: patch panels (dark port jacks) above the uplink LEDs in every cabinet
    const jacks = []; for (let k = 0; k < 5; k++) for (let row = 0; row < 2; row++) for (let p = 0; p < 12; p++) jacks.push([-4.6 + k * 1.4 - .42 + p * .077, 2.05 + row * .12, -2.69, .05, .07, .02]);
    inst(g, boxGeo, mat.metal, Array.from({ length: 10 }, (_, i) => [-4.6 + Math.floor(i / 2) * 1.4, 2.05 + (i % 2) * .12, -2.7, .96, .11, .01]));
    inst(g, boxGeo, new THREE.MeshStandardMaterial({ color: 0x0b1118, metalness: .2, roughness: .7 }), jacks);
    // Optical distribution frame (ODF) on the left wall with yellow fiber jumpers
    box(g, mat.cabinet, -6.7, 1.3, 1, .6, 2.6, 3); sign(g, 'ODF', '광 분배반 (모식)', -6.38, 2.85, 1, 1.4, Math.PI / 2, '#c9a443');
    inst(g, cylGeo, mat.fiber, Array.from({ length: 36 }, (_, i) => [-6.38, .6 + (i % 12) * .16, -.25 + Math.floor(i / 12) * .9 + (i % 3) * .12, .018, .5, .018, 0, 0, Math.PI / 2 * .9]));
    // Ladder tray from the ODF to the cabinets with fiber (yellow) and copper (blue) bundles
    inst(g, boxGeo, mat.metal, [[-1, 3.05, -1.6, 12, .04, .04], [-1, 3.05, -1, 12, .04, .04], ...Array.from({ length: 30 }, (_, k) => [-6.8 + k * .4, 3.05, -1.3, .03, .03, .6])]);
    tube(g, [[-6.4, 2.6, 1], [-6.4, 3.12, -1.2], [4.6, 3.12, -1.2], [4.6, 2.3, -2.4]], mat.fiber, .07);
    tube(g, [[-6.4, 2.6, .8], [-6.4, 3.12, -1.42], [3.2, 3.12, -1.42], [3.2, 2.3, -2.4]], new THREE.MeshStandardMaterial({ color: 0x3a6fb0, metalness: .2, roughness: .6 }), .07);
    // Spine / border switch row (front), activity LEDs as one instanced mesh with per-instance colour
    for (let k = 0; k < 3; k++) box(g, mat.dark, -3.8 + k * 1.3, 1, 2.6, 1, 2, 1);
    ['SPINE-1', 'SPINE-2', 'BORDER'].forEach((t, k) => sign(g, t, '스위치 (모식)', -3.8 + k * 1.3, 2.25, 3.12, 1.1));
    const act = []; for (let k = 0; k < 3; k++) for (let p = 0; p < 32; p++) act.push([-3.8 + k * 1.3 - .4 + (p % 8) * .11, .55 + Math.floor(p / 8) * .32, 3.11, .045, .035, .02]);
    anim.network.activity = inst(g, boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), act);
    anim.network.activityColor = new THREE.Color();
    // The four explicitly labelled ToR uplinks follow the virtual switch's swp1..4 relationship.
    // Cables are explanatory geometry; state/port colours still come solely from the existing engine view.
    for(let i=0;i<4;i++){
      const x=-4.6+i*1.4;
      tube(g,[[x,2.25,-2.65],[x,3.12,-1.3],[5.3,3.12,-1.3],[5.3,3.12,2.3]],mat.fiber,.023);
      sign(g,`ToR-${'ABCD'[i]}`,`swp${i+1} · 서버 ${'ABCD'[i]}`,x,2.6,-2.63,1.15);
    }
    inst(g,boxGeo,mat.metal,Array.from({length:5},(_,k)=>[-4.6+k*1.4,1.46,-2.73,.94,1.85,.02]));
    inst(g,boxGeo,mat.dark,Array.from({length:5},(_,k)=>[-4.6+k*1.4,1.46,-2.72,.89,1.79,.02]));
    inst(g,boxGeo,mat.metal,Array.from({length:5},(_,k)=>Array.from({length:8},(_,j)=>[-4.6+k*1.4,.65+j*.2,-2.71,.86,.025,.025])).flat());
    // Short patch leads between the existing panel and switch rows. They are physical dressing, never state links.
    const patchBlue=new THREE.MeshStandardMaterial({color:0x367dce,roughness:.65});
    const patchOrange=new THREE.MeshStandardMaterial({color:0xdd8144,roughness:.65});
    for(let k=0;k<5;k++)for(let p=0;p<3;p++){
      const x=-4.6+k*1.4-.27+p*.24;
      tube(g,[[x,2.08,-2.65],[x,1.92,-2.48],[x+.1,1.76,-2.48],[x+.1,1.7,-2.65]],p===0?mat.fiber:p===1?patchBlue:patchOrange,.012);
    }
    anim.network.display = display(g, 3.2, 1.9, -5.15, 4, 2);
  }
  for (const [id, g] of Object.entries(rooms)) { g.visible = false; g.userData.room = id; root.add(g); }

  let keys = {}, current = null, visual = null, rotorAngle = 0, p2Angle = 0, flowPhase = 0;
  function draw(panel, lines, accent) {
    const c = panel.ctx, w = panel.canvas.width, h = panel.canvas.height; c.fillStyle = '#071423'; c.fillRect(0, 0, w, h); c.fillStyle = accent; c.fillRect(0, 0, w, 10);
    lines.forEach(([text, size, color], i) => { c.fillStyle = color || '#cfe3ee'; c.font = `${i === 0 ? 600 : 400} ${size}px "Malgun Gothic", Consolas, sans-serif`; c.fillText(text, 36, 40 + lines.slice(0, i + 1).reduce((s, l) => s + l[1] * 1.35, 0)); });
    panel.texture.needsUpdate = true;
  }
  // Phase 7: in an incident-response save the rooms draw the ENGINE's physical state (IncidentSession.facilities_view)
  // instead of the stand-alone demo values. Educational instruments only.
  function engineUpdate(time, f, dt) {
    const blink = Math.sin(time * 6) < 0;
    if (current === 'COOLING') {
      const zones = Object.entries(f.cooling), bad = zones.find(([, z]) => z.state !== 'ok'), z = bad?.[1];
      const p2 = z?.pumps['P-2'] ?? 'ON', standby = z?.pumps['P-3'] === 'ON';
      rotorAngle += 5 * dt; anim.cooling.rotors[0].rotation.x = rotorAngle;
      p2Angle += (p2 === 'WARN' ? 1.1 : 5) * dt; anim.cooling.rotors[1].rotation.x = p2Angle; if (standby) anim.cooling.rotors[2].rotation.x = rotorAngle;
      flowPhase += (z ? (standby ? .09 : .04) : .12) * dt;
      anim.cooling.dotMat.color.setHex(z && !standby ? 0xffad5c : 0x6fe7d2);
      for (const { d, c, offset } of anim.cooling.dots) { d.visible = true; d.position.copy(anim.cooling.curves[c].getPointAt((flowPhase + offset) % 1)); }
      anim.cooling.beacon.material.color.setHex(z ? (blink ? 0x6a3a1a : (standby ? 0xf8be68 : 0xffad5c)) : MODE_COLOR.on);
      const key = JSON.stringify(f.cooling); if (keys.COOLING !== key) { keys.COOLING = key;
        draw(anim.cooling.display, [[z ? `⚠ 냉각 구역 ${bad[0]} ${standby ? '예비 펌프 가동 · 회복 중' : '펌프 P-2 성능 저하'}` : '❄ 냉각 플랜트 정상', 52, z ? '#ffad5c' : '#6fe7d2'],
          ...zones.map(([n, c]) => [`${n} (${c.servers.join('·')}): P-1 ${c.pumps['P-1']} · P-2 ${c.pumps['P-2']} · P-3 ${c.pumps['P-3']}`, 32, c.state === 'ok' ? '#cfe3ee' : '#ffd2a6']),
          ...zones.map(([n, c]) => [`${n} 유량 ${c.flow} L/min · 서버 흡입 ${c.inlet} °C (가상)`, 30, '#a9bccb'])], z ? '#ffad5c' : '#6fe7d2'); }
      visual = { room: current, engine: true, zones: Object.fromEntries(zones.map(([n, c]) => [n, c.state])), pumpP2: p2, standby, pumpsSpinning: true, flowVisible: true, display: keys.COOLING };
    } else if (current === 'UPS') {
      const feeds = Object.entries(f.ups);
      anim.ups.bars.forEach((b, i) => { const u = feeds[i < 9 ? 0 : 1]?.[1]; const on = u?.mode === 'battery';
        b.material.color.setHex(on ? (blink ? 0x6a3a1a : 0xffad5c) : 0x6fe7d2); b.scale.y = 1.4 * (on ? Math.max(.08, u.battery / 100) : 1); });
      const key = JSON.stringify(f.ups); if (keys.UPS !== key) { keys.UPS = key; const bat = feeds.find(([, u]) => u.mode === 'battery');
        draw(anim.ups.display, [[bat ? `⚠ ${bat[0]} 배터리 운전` : '🔋 UPS 상용 전원 정상', 54, bat ? '#ffad5c' : '#6fe7d2'],
          ...feeds.map(([n, u]) => [`${n} (서버 ${u.servers.join('·')}): ${u.mode === 'battery' ? `배터리 ${u.battery}% · 보호 약 ${u.runtime}분` : '상용 전원'}`, 34, u.mode === 'battery' ? '#ffd2a6' : '#cfe3ee']),
          ['조작은 전원·시설팀 · 운영자는 요청·보고', 28, '#a9bccb']], bat ? '#ffad5c' : '#6fe7d2'); }
      visual = { room: current, engine: true, modes: Object.fromEntries(feeds.map(([n, u]) => [n, u.mode])), display: keys.UPS };
    } else if (current === 'NETWORK') {
      const order = [['A', 'P1'], ['A', 'P2'], ['B', 'P1'], ['B', 'P2'], ['C', 'P1'], ['D', 'P1']];
      let up = 0; const down = [];
      for (const { led, uplink } of anim.network.ports) {
        if (!uplink) { led.material.color.setHex(0x6fe7d2); continue; }
        const [rack, port] = order[up] ?? [null, null], idx = up++;
        if (rack) { const st = f.tor[rack]?.ports[port]; if (st === 'DOWN') down.push(`${rack}-${port}`); led.material.color.setHex(st === 'DOWN' ? (blink ? 0x3a1018 : 0xff657d) : 0x6fe7d2); }
        else led.material.color.setHex(f.edge.state === 'congested' ? (idx % 2 ? 0xffad5c : 0xf3c37b) : 0x6fe7d2);
      }
      const key = JSON.stringify([f.tor, f.edge, f.dns]); if (keys.NETWORK !== key) { keys.NETWORK = key;
        draw(anim.network.display, [[down.length ? `✕ ToR 업링크 DOWN ${down.join(', ')}` : f.edge.state === 'congested' ? '⚠ 엣지 링크 혼잡' : f.dns.state === 'fail' ? '⚠ DNS 리졸버 이상' : '네트워크 정상', 50, down.length ? '#ff8a9a' : f.edge.state === 'congested' || f.dns.state === 'fail' ? '#ffd2a6' : '#6fe7d2'],
          ...Object.values(f.tor).map(t => [`ToR-${t.rack}: ${Object.entries(t.ports).map(([p, s]) => `${p} ${s}`).join(' · ')}${t.dual ? '' : ' (단일)'}`, 30, Object.values(t.ports).includes('DOWN') ? '#ff8a9a' : '#cfe3ee']),
          [`엣지 E1 ${f.edge.E1}% · E2 ${f.edge.E2}%${f.edge.qos ? ' · QoS' : ''} · DNS ${f.dns.state === 'fail' ? '주 리졸버 응답 없음' : '정상'}`, 30, '#a9bccb']], down.length ? '#ff657d' : '#6fe7d2'); }
      visual = { room: current, engine: true, uplinkDown: down, edge: f.edge.state, dns: f.dns.state, faultPortsBlinking: down.length > 0, display: keys.NETWORK };
    } else if (current === 'POWER') {
      const bat = Object.entries(f.ups).filter(([, u]) => u.mode === 'battery');
      anim.power.leds.forEach((l, i) => l.material.color.setHex(bat.length && i >= 4 ? (blink ? 0x6a3a1a : 0xffad5c) : 0x6fe7d2));
      const key = JSON.stringify(f.ups); if (keys.POWER !== key) { keys.POWER = key;
        draw(anim.power.display, [['⚡ 배전 · UPS 계통 요약', 52, '#e4bf7d'], ['A/B 수전: 상용 입력 감시', 36], ...Object.entries(f.ups).map(([n, u]) => [`${n} → 서버 ${u.servers.join('·')}: ${u.mode === 'battery' ? '⚠ 입력 이상 · 배터리' : '정상'}`, 34, u.mode === 'battery' ? '#ffd2a6' : '#cfe3ee'])], '#e4bf7d'); }
      visual = { room: current, engine: true, battery: bat.map(([n]) => n), display: keys.POWER };
    }
  }
  function update(time, state, dt) {
    if (!current) return;
    // Decorative switch activity (spine/border row): steady dim teal flicker, never a fault colour (faults are the uplink LEDs).
    if (current === 'NETWORK' && anim.network.activity) { const m = anim.network.activity, c = anim.network.activityColor;
      for (let i = 0; i < m.count; i++) { const on = Math.sin(time * (3 + (i % 7)) + i * 1.7) > .2; m.setColorAt(i, c.setHex(on ? 0x6fe7d2 : 0x1d4a45)); }
      m.instanceColor.needsUpdate = true; }
    const f = state.game?.incident?.facilities;
    if (f) {
      // Phase 7: the engine sends a building's instruments only while the player stands in it. Until the reply to the
      // navigation arrives, keep the last drawn frame instead of reading a block that is not there yet.
      const need = { COOLING: 'cooling', UPS: 'ups', POWER: 'ups', NETWORK: 'edge' }[current];
      if (f[need]) engineUpdate(time, f, dt);
      return;
    }
    const cv = coolingView(state), pv = powerView(state), uv = upsView(state), nv = networkView(state), checks = state.ops.checks;
    if (current === 'COOLING') {
      const speed = cv.mode === 'on' ? 5 : cv.mode === 'warn' ? 12 : 0; rotorAngle += speed * dt; anim.cooling.rotors.forEach((r, i) => { if (i < 2) r.rotation.x = rotorAngle; });
      flowPhase += (cv.mode === 'on' ? .12 : cv.mode === 'warn' ? .03 : 0) * dt;
      anim.cooling.dotMat.color.setHex(cv.mode === 'warn' ? 0xffad5c : 0x6fe7d2);
      for (const { d, c, offset } of anim.cooling.dots) { d.visible = cv.mode !== 'off'; d.position.copy(anim.cooling.curves[c].getPointAt((flowPhase + offset) % 1)); }
      anim.cooling.beacon.material.color.setHex(cv.mode === 'warn' && Math.sin(time * 6) < 0 ? 0x6a3a1a : MODE_COLOR[cv.mode]);
      const key = `${cv.mode}`; if (keys.COOLING !== key) { keys.COOLING = key;
        draw(anim.cooling.display, [[`${cv.icon}  보조 냉각 ${cv.label}`, 64, cv.mode === 'on' ? '#6fe7d2' : cv.mode === 'warn' ? '#ffad5c' : '#9aa7b2'], [cv.summary, 34], [`냉각수 유량  ${cv.flow} L/min`, 40], [`공급 / 환수  ${cv.supply ?? '—'} / ${cv.ret ?? '—'} °C`, 40], [`펌프 ${cv.fan ? '운전' : '정지'} · 서버동 유입 ${cv.hallInlet} °C`, 34, '#a9bccb']], cv.mode === 'warn' ? '#ffad5c' : '#6fe7d2'); }
      visual = { room: current, mode: cv.mode, pumpsSpinning: speed > 0, flowVisible: cv.mode !== 'off', display: keys.COOLING };
    } else if (current === 'POWER') {
      const done = !!checks.power; anim.power.leds.forEach((l, i) => l.material.color.setHex(done ? 0x7ff5a6 : (Math.floor(time * 2) + i) % 8 === 0 ? 0xe4bf7d : 0x6fe7d2));
      const key = `${pv.totalKW}:${done}`; if (keys.POWER !== key) { keys.POWER = key;
        draw(anim.power.display, [['⚡ 배전 상태', 60, '#e4bf7d'], [pv.feeds, 40], [`부하 ${pv.totalKW} / ${pv.capacityKW} kW`, 44], [`IT ${pv.itLoadKW} kW · 보조 냉각 ${pv.coolingLoadKW} kW`, 34, '#a9bccb'], [done ? '✓ 전력 계통 점검 완료' : '점검 대기', 40, done ? '#7ff5a6' : '#a9bccb']], '#e4bf7d'); }
      visual = { room: current, checked: done, display: keys.POWER };
    } else if (current === 'UPS') {
      const done = !!checks.ups; anim.ups.bars.forEach(b => b.material.color.setHex(0x6fe7d2));
      const key = `${done}`; if (keys.UPS !== key) { keys.UPS = key;
        draw(anim.ups.display, [['🔋 배터리 ' + uv.battery + '%', 60, '#6fe7d2'], [uv.mode, 38], [`예비 시간 ${uv.runtime}`, 36], [done ? '✓ 자가진단 정상' : '자가진단 대기', 42, done ? '#7ff5a6' : '#a9bccb']], '#6fe7d2'); }
      visual = { room: current, checked: done, display: keys.UPS };
    } else if (current === 'NETWORK') {
      for (const { led, uplink } of anim.network.ports) led.material.color.setHex(uplink && nv.uplink !== '정상' ? 0x89baff : 0x6fe7d2);   // AIDC internal state only
      const c = checks.network, key = `${nv.uplink}:${nv.links.map(l => l.status).join(',')}:${c?.seq ?? 0}`; if (keys.NETWORK !== key) { keys.NETWORK = key;
        draw(anim.network.display, [[`AIDC 업링크 ${nv.uplink}`, 60, '#6fe7d2'], ...nv.links.map(l => [`${l.name}  ${l.latencyMs} ms  ${l.status}`, 34, l.cause && !['ok', 'rerouted', 'recovering'].includes(l.cause) ? '#ff8a9a' : l.active ? '#f4ca8d' : '#cfe3ee']), [c ? c.title : '원인 조회 대기', 36, c ? '#ffd2a6' : '#a9bccb']], nv.down ? '#f8be68' : '#6fe7d2'); }
      visual = { room: current, uplinkDown: false, transitDown: nv.down, faultPortsBlinking: false, display: keys.NETWORK };
    }
  }
  function show(id) { current = Object.hasOwn(rooms, id) ? id : null; for (const [k, g] of Object.entries(rooms)) g.visible = k === current; keys[current] = null; }
  return { root, show, update, visual: () => visual && current ? { ...visual } : null, pose: id => ROOM_POSES[id], current: () => current };
}
