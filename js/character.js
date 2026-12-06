// Kapya öğretmen: tamamen kodla üretilmiş, sevimli 3B karakter (Lara'dan türetildi).
// Yüz detayları (göz, kaş, ağız) yüzeye oturtulmuş düz "şerit" geometrilerdir;
// her karede yeniden şekillenirler. Göz ve ağız içi stencil ile maskelenir.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- duygular
const EMOTIONS = {
  neutral:   { brow: 0.05, tilt: 0.0,  angry: 0,   open: 0.93, squint: 0.12, smile: 0.30, blush: 0.30, headTilt: 0.00,  pitch: 0.00, mouthO: 0.00, gazeX: 0,    gazeY: 0 },
  happy:     { brow: 0.30, tilt: 0.0,  angry: 0,   open: 0.88, squint: 0.55, smile: 1.00, blush: 0.55, headTilt: 0.07,  pitch: -0.03, mouthO: 0.10, gazeX: 0,    gazeY: 0 },
  sad:       { brow: 0.10, tilt: 0.9,  angry: 0,   open: 0.72, squint: 0.10, smile: -0.70, blush: 0.15, headTilt: -0.04, pitch: 0.10, mouthO: 0.00, gazeX: 0,    gazeY: -0.5 },
  surprised: { brow: 1.00, tilt: 0.15, angry: 0,   open: 1.05, squint: 0.00, smile: 0.05, blush: 0.25, headTilt: 0.00,  pitch: -0.06, mouthO: 0.5, gazeX: 0,    gazeY: 0.1 },
  shy:       { brow: 0.15, tilt: 0.45, angry: 0,   open: 0.70, squint: 0.40, smile: 0.55, blush: 1.00, headTilt: 0.13,  pitch: 0.08, mouthO: 0.00, gazeX: -0.6, gazeY: -0.5 },
  thinking:  { brow: 0.35, tilt: -0.2, angry: 0,   open: 0.86, squint: 0.20, smile: 0.10, blush: 0.25, headTilt: -0.09, pitch: -0.05, mouthO: 0.00, gazeX: 0.6,  gazeY: 0.7 },
  angry:     { brow: 0.00, tilt: 0.0,  angry: 1.0, open: 0.86, squint: 0.35, smile: -0.45, blush: 0.45, headTilt: 0.03,  pitch: 0.03, mouthO: 0.00, gazeX: 0,    gazeY: 0 },
  listening: { brow: 0.20, tilt: 0.1,  angry: 0,   open: 0.97, squint: 0.15, smile: 0.40, blush: 0.32, headTilt: 0.10,  pitch: 0.00, mouthO: 0.00, gazeX: 0,    gazeY: 0 },
};

// ---------------------------------------------------------------- renkler
const C = {
  skin: 0xffdccd,
  hair: 0x5a3324,
  brow: 0x6a3a2b,
  lash: 0x2a1714,
  sclera: 0xfffbf8,
  mouth: 0x6a2232,
  teeth: 0xfdf8f4,
  tongue: 0xe07a86,
  lip: 0xf0a0a6,
  sweater: 0xff8a65,
  collar: 0xb39ee6,
  bow: 0xffca28,
};

// ---------------------------------------------------------------- yardımcılar
// Güncellenebilir şerit: alt ve üst kenarı her karede yeniden verilen bant
function makeBand(n, material, renderOrder = 0) {
  const pos = new Float32Array((n + 1) * 2 * 3);
  const nor = new Float32Array((n + 1) * 2 * 3);
  for (let i = 0; i < nor.length; i += 3) nor[i + 2] = 1;
  const idx = [];
  for (let i = 0; i < n; i++) {
    const a = 2 * i, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = renderOrder;
  return {
    mesh, n,
    // fn(i/n) -> [x, yBottom, yTop]
    set(fn, z = 0) {
      for (let i = 0; i <= n; i++) {
        const [x, y0, y1] = fn(i / n);
        const k = i * 6;
        pos[k] = x; pos[k + 1] = y0; pos[k + 2] = z;
        pos[k + 3] = x; pos[k + 4] = Math.max(y1, y0); pos[k + 5] = z;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function stencilWriter(color, ref, extra = {}) {
  return new THREE.MeshBasicMaterial({
    color, side: THREE.DoubleSide, toneMapped: false,
    stencilWrite: true, stencilRef: ref,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    ...extra,
  });
}
function stencilReader(mat, ref) {
  mat.stencilWrite = true;
  mat.stencilRef = ref;
  mat.stencilFunc = THREE.EqualStencilFunc;
  mat.stencilFail = THREE.KeepStencilOp;
  mat.stencilZFail = THREE.KeepStencilOp;
  mat.stencilZPass = THREE.KeepStencilOp;
  mat.side = THREE.DoubleSide;
  return mat;
}

function canvasTexture(size, draw) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Kafa şekli: küre -> yumuşak, küçük çeneli sevimli yüz
function deformHead(v, r = 1) {
  const x = v.x / r, y = v.y / r, z = v.z / r;
  let nx = x * 0.95, ny = y * 0.97, nz = z * 0.93;
  if (y < 0) {
    const s = -y;
    nx *= 1 - 0.2 * s * s * s;
    nz *= 1 - 0.1 * s * s;
    ny *= 1.0;
  } else {
    nx *= 1 + 0.03 * y; // alın biraz geniş
  }
  if (z < 0) nz *= 1.06;
  v.set(nx * r, ny * r, nz * r);
}

// ================================================================ Lara
export class Kapya {
  constructor(scene) {
    this.root = new THREE.Group();
    scene.add(this.root);

    this.body = new THREE.Group();
    this.head = new THREE.Group();
    this.head.position.y = 0.05;
    this.root.add(this.body, this.head);

    this.mats = {
      skin: new THREE.MeshStandardMaterial({ color: C.skin, roughness: 0.62, emissive: 0x3a160c, emissiveIntensity: 0.12 }),
      hair: new THREE.MeshStandardMaterial({ color: C.hair, roughness: 0.42, metalness: 0.0 }),
      sweater: new THREE.MeshStandardMaterial({ color: C.sweater, roughness: 0.85 }),
      collar: new THREE.MeshStandardMaterial({ color: C.collar, roughness: 0.7 }),
      bow: new THREE.MeshStandardMaterial({ color: C.bow, roughness: 0.4 }),
    };

    this._buildHead();
    this._buildBody();
    this._buildEyes();
    this._buildBrows();
    this._buildMouth();
    this._buildCheeksAndNose();
    this._buildHair();
    this._buildGlasses();
    this._buildCollar();

    // animasyon durumu
    this.emotion = 'neutral';
    this.state = 'idle';
    this.p = { ...EMOTIONS.neutral };      // anlık değerler
    this.target = { ...EMOTIONS.neutral }; // hedef
    this.mouthIn = { open: 0, wide: 0, round: 0, vol: 0 };
    this.mouth = { open: 0, wide: 0, round: 0 };
    this.blink = 0;
    this.nextBlink = 1.5;
    this.blinkT = -1;
    this.saccade = { x: 0, y: 0, next: 1 };
    this.gaze = { x: 0, y: 0 };
    this.mouse = { x: 0, y: 0 };
    this.nod = 0;
    this.time = 0;
  }

  // ------------------------------------------------------------ kafa
  _buildHead() {
    const geo = new THREE.SphereGeometry(1, 128, 96);
    const v = new THREE.Vector3();
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      deformHead(v);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    this.headMesh = new THREE.Mesh(geo, this.mats.skin);
    this.head.add(this.headMesh);

    // kulaklar
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), this.mats.skin);
      ear.scale.set(0.55, 1, 0.8);
      ear.position.set(s * 0.86, -0.18, -0.05);
      ear.rotation.z = s * 0.15;
      this.head.add(ear);
    }

    this.headMesh.updateMatrixWorld(true);
    this._ray = new THREE.Raycaster();
  }

  // Yüz yüzeyinde (x,y) noktasına, yüzeye bakan bir bağlantı grubu
  _anchor(x, y, offset = 0.012, flatten = 0.35, parent = this.head) {
    this._ray.set(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
    const hit = this._ray.intersectObject(this.headMesh, false)[0];
    const g = new THREE.Group();
    if (!hit) { g.position.set(x, y, 0.9); parent.add(g); return g; }
    const n = hit.face.normal.clone().lerp(new THREE.Vector3(0, 0, 1), flatten).normalize();
    g.position.copy(hit.point).addScaledVector(n, offset);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    parent.add(g);
    return g;
  }

  _surface(x, y) {
    this._ray.set(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1));
    const hit = this._ray.intersectObject(this.headMesh, false)[0];
    if (!hit) return { p: new THREE.Vector3(x, y, 0.8), n: new THREE.Vector3(0, 0, 1) };
    return { p: hit.point.clone(), n: hit.face.normal.clone() };
  }

  // ------------------------------------------------------------ gövde
  _buildBody() {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 32), this.mats.skin);
    neck.position.set(0, -1.05, -0.1);
    this.body.add(neck);

    // omuzlar: yandan profil döndürülerek (lathe) yumuşak omuz hattı
    const prof = [];
    const pts = [[0.0, 0.42], [0.25, 0.42], [0.32, 0.36], [0.6, 0.22], [0.95, 0.08], [1.13, -0.08], [1.2, -0.3], [1.22, -0.9], [1.22, -2.6]];
    const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const p of curve.getPoints(40)) prof.push(new THREE.Vector2(p.x, p.y));
    const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), this.mats.sweater);
    torso.scale.set(1, 1, 0.58);
    torso.position.set(0, -1.72, -0.12);
    this.torso = torso;
    this.body.add(torso);

  }

  // ------------------------------------------------------------ gözler
  _buildEyes() {
    const irisTex = canvasTexture(256, (g, s) => {
      const c = s / 2;
      const rg = g.createRadialGradient(c, c * 1.18, 6, c, c, c);
      rg.addColorStop(0, '#f2c27a');
      rg.addColorStop(0.45, '#b86d34');
      rg.addColorStop(0.85, '#5a2e18');
      rg.addColorStop(1, '#2b140b');
      g.fillStyle = rg; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
      const lg = g.createLinearGradient(0, 0, 0, s);
      lg.addColorStop(0, 'rgba(25,10,5,0.75)'); lg.addColorStop(0.45, 'rgba(25,10,5,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b0c07'; g.beginPath(); g.ellipse(c, c * 1.02, c * 0.38, c * 0.42, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,220,170,0.35)'; g.lineWidth = 3;
      g.beginPath(); g.arc(c, c, c * 0.68, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.strokeStyle = '#25110a'; g.lineWidth = 9; g.beginPath(); g.arc(c, c, c - 5, 0, Math.PI * 2); g.stroke();
    });

    this.eyes = [];
    const RX = 0.155, RY = 0.18;
    [1, -1].forEach((side, k) => {
      const ref = k + 1;
      const anchor = this._anchor(side * 0.35, -0.12, 0.014, 0.0);
      const g = new THREE.Group();
      g.scale.x = side;           // sol göz aynalanır (kirpik ucu dışa baksın)
      g.rotation.z = -0.06;       // hafif çekik, sevimli açı
      anchor.add(g);

      // göz akı: üst ve alt kapak kenarları arasında kalan, her karede şekillenen bölge
      const sclera = makeBand(64, stencilWriter(C.sclera, ref), 10);
      g.add(sclera.mesh);

      const irisGroup = new THREE.Group();
      irisGroup.position.z = 0.001;
      g.add(irisGroup);
      const iris = new THREE.Mesh(new THREE.CircleGeometry(0.11, 64),
        stencilReader(new THREE.MeshBasicMaterial({ map: irisTex, toneMapped: false }), ref));
      iris.scale.y = 1.12;
      iris.renderOrder = 11;
      irisGroup.add(iris);
      const hlMat = stencilReader(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), ref);
      const hl1 = new THREE.Mesh(new THREE.CircleGeometry(0.034, 32), hlMat);
      hl1.position.set(0.034 * side, 0.05, 0.001); hl1.scale.y = 1.15; hl1.renderOrder = 12;
      const hl2 = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24), hlMat);
      hl2.position.set(-0.04 * side, -0.045, 0.001); hl2.renderOrder = 12;
      irisGroup.add(hl1, hl2);

      const lashMat = new THREE.MeshBasicMaterial({ color: C.lash, side: THREE.DoubleSide, toneMapped: false });
      const upperLash = makeBand(40, lashMat, 14);
      upperLash.mesh.position.z = 0.004;
      const lowLashMat = new THREE.MeshBasicMaterial({ color: 0x8a5a4c, transparent: true, opacity: 0.7, side: THREE.DoubleSide, toneMapped: false });
      const lowerLash = makeBand(24, lowLashMat, 14);
      lowerLash.mesh.position.z = 0.004;
      g.add(upperLash.mesh, lowerLash.mesh);

      this.eyes.push({ side, g, irisGroup, sclera, upperLash, lowerLash, RX, RY });
    });
  }

  _updateEyes() {
    const p = this.p;
    const openEff = clamp(p.open * (1 - this.blink), 0, 1.1);
    const lidPos = lerp(-1.08, 1.0, openEff);     // üst kapak kenarı (+1 tam açık)
    const squint = clamp(p.squint + this.blink * 0.15);
    const lowPos = lerp(1.0, 0.15, squint);        // alt kapak (+1 tam aşağıda)

    for (const e of this.eyes) {
      const { RX, RY } = e;
      const prof = (x) => Math.sqrt(Math.max(0, 1 - (x / RX) ** 2));
      const upEdge = (x) => lidPos * RY * prof(x);
      const lowEdge = (x) => -lowPos * RY * prof(x) + squint * 0.02;

      e.sclera.set((u) => {
        const x = lerp(-RX, RX, 0.5 - 0.5 * Math.cos(Math.PI * u)); // uçlarda sık örnekleme
        const top = Math.min(RY * prof(x), upEdge(x));
        const bot = Math.max(-RY * prof(x), lowEdge(x));
        return [x, bot, Math.max(top, bot)];
      });

      // üst kirpik: kapak kenarını izler, dış uçta yukarı kıvrılır
      e.upperLash.set((u) => {
        const x = lerp(-RX * 1.02, RX * 1.25, u);
        const xx = Math.min(Math.abs(x), RX);
        const flick = Math.max(0, x - RX * 0.85) * 1.6;
        const base = (Math.abs(x) <= RX ? upEdge(x) : 0) + flick;
        const t = (0.012 + 0.02 * smooth(-RX, RX, x)) * (x > RX ? 1 - (x - RX) / (RX * 0.25) : 1) * (0.5 + 0.5 * prof(xx * 0.98));
        return [x, base - 0.004, base + Math.max(t, 0.002)];
      });
      e.lowerLash.set((u) => {
        const x = lerp(-RX * 0.2, RX * 0.95, u);
        const y = lowEdge(x);
        return [x, y - 0.006 * prof(x) - 0.001, y];
      });

      // bakış
      const gx = clamp(this.gaze.x, -1, 1) * RX * 0.32;
      const gy = clamp(this.gaze.y, -1, 1) * RY * 0.25;
      e.irisGroup.position.x = gx * e.side;
      e.irisGroup.position.y = gy;
    }
  }

  // ------------------------------------------------------------ kaşlar
  _buildBrows() {
    this.brows = [];
    const mat = new THREE.MeshBasicMaterial({ color: C.brow, side: THREE.DoubleSide });
    [1, -1].forEach((side) => {
      const anchor = this._anchor(side * 0.35, 0.14, 0.02, 0.4);
      const g = new THREE.Group();
      g.scale.x = side;
      anchor.add(g);
      const band = makeBand(24, mat, 5);
      g.add(band.mesh);
      this.brows.push({ side, band });
    });
  }

  _updateBrows() {
    const p = this.p;
    const W = 0.12;
    for (const b of this.brows) {
      const raise = p.brow + this.mouthIn.vol * 0.12;
      const tiltEff = p.tilt - p.angry;
      b.band.set((t) => {
        const u = t * 2 - 1;                 // -1 iç uç, +1 dış uç
        const x = u * W;
        const y = raise * 0.07 + 0.025 * (1 - u * u) - tiltEff * 0.035 * u - p.angry * 0.02;
        const th = 0.03 * (1 - 0.6 * t) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - (u * 0.98) ** 2)));
        return [x, y - th / 2, y + th / 2];
      });
    }
  }

  // ------------------------------------------------------------ ağız
  _buildMouth() {
    const anchor = this._anchor(0, -0.5, 0.012, 0.3);
    this.mouthGroup = anchor;
    const REF = 3;
    this.mCavity = makeBand(48, stencilWriter(C.mouth, REF), 20);
    this.mTeeth = makeBand(48, stencilReader(new THREE.MeshBasicMaterial({ color: C.teeth, toneMapped: false }), REF), 21);
    this.mTongue = makeBand(48, stencilReader(new THREE.MeshBasicMaterial({ color: C.tongue, toneMapped: false }), REF), 21);
    this.mLip = makeBand(48, new THREE.MeshBasicMaterial({ color: C.lip, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), 19);
    this.mTeeth.mesh.position.z = 0.001;
    this.mTongue.mesh.position.z = 0.0012;
    this.mLip.mesh.position.z = -0.001;
    anchor.add(this.mCavity.mesh, this.mTeeth.mesh, this.mTongue.mesh, this.mLip.mesh);
  }

  _updateMouth() {
    const p = this.p, m = this.mouth;
    const talking = m.open > 0.02;
    const smile = p.smile * (talking ? 0.55 : 1);
    const open = clamp(Math.max(m.open, p.mouthO), 0, 1);
    const round = clamp(Math.max(m.round, p.mouthO > 0.1 ? 0.7 : 0));
    const wide = clamp(m.wide);

    const w = 0.095 * (1 + 0.38 * wide - 0.42 * round + 0.22 * Math.max(0, smile) - 0.1 * Math.max(0, -smile));
    const h = open * 0.15;
    const corner = smile * 0.032;
    const k = lerp(1.0, 0.5, round);   // 0.5 = elips (yuvarlak), 1 = mercek
    const line = 0.0045;

    const prof = (u) => Math.pow(Math.max(0, 1 - u * u), k);
    const base = (u) => corner * u * u - corner * 0.35;
    const up = (u) => base(u) + (h * 0.32 + line) * prof(u) + (smile > 0 ? 0 : 0);
    const lo = (u) => base(u) - (h * 0.68 + line) * prof(u);

    this.mCavity.set((t) => { const u = t * 2 - 1; return [u * w, lo(u), up(u)]; });
    this.mTeeth.set((t) => { const u = t * 2 - 1; return [u * w, up(u) - Math.min(0.022, h * 0.3), up(u) + 0.01]; });
    this.mTongue.set((t) => { const u = t * 2 - 1; return [u * w * 0.8, lo(u) - 0.01, lo(u) + h * 0.38 * prof(u * 1.1)]; });
    this.mLip.set((t) => {
      const u = t * 2 - 1;
      const pr = Math.pow(Math.max(0, 1 - u * u), 0.8);
      return [u * w * 0.85, lo(u * 0.85) - 0.016 * pr, lo(u * 0.85) - 0.001];
    });
  }

  // ------------------------------------------------------------ yanak, burun
  _buildCheeksAndNose() {
    const blushTex = canvasTexture(128, (g, s) => {
      const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      rg.addColorStop(0, 'rgba(255,120,140,0.85)');
      rg.addColorStop(0.5, 'rgba(255,130,150,0.4)');
      rg.addColorStop(1, 'rgba(255,140,160,0)');
      g.fillStyle = rg; g.fillRect(0, 0, s, s);
    });
    const linesTex = canvasTexture(128, (g, s) => {
      g.strokeStyle = 'rgba(225,80,105,0.9)'; g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = s * (0.3 + i * 0.2);
        g.beginPath(); g.moveTo(x + 8, s * 0.38); g.lineTo(x - 8, s * 0.62); g.stroke();
      }
    });
    this.blushMat = new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false, opacity: 0.4 });
    this.blushLinesMat = new THREE.MeshBasicMaterial({ map: linesTex, transparent: true, depthWrite: false, opacity: 0 });
    for (const s of [-1, 1]) {
      const a = this._anchor(s * 0.5, -0.34, 0.008, 0.2);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), this.blushMat);
      b.renderOrder = 4;
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), this.blushLinesMat);
      l.position.z = 0.002; l.renderOrder = 5;
      a.add(b, l);
    }
    // burun: küçük yumuşak tümsek + ışık
    const nose = this._anchor(0, -0.31, -0.008, 0);
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), this.mats.skin);
    bump.scale.set(0.8, 0.7, 0.75);
    nose.add(bump);
  }

  // ------------------------------------------------------------ saç
  // Bezier eğrisi boyunca sivrilen, yassı tutam
  _strand(p0, p1, p2, width, thick = 0.35, taper = 0.8, segs = 20) {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 14, segs, false);
    const pos = geo.attributes.position;
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const v = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3();
    const out = new THREE.Vector3(), side = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const t = clamp(0.5 - v.y);
      curve.getPoint(t, P);
      curve.getTangent(t, T);
      out.set(P.x, P.y * 0.35, P.z).normalize();
      side.crossVectors(T, out).normalize();
      out.crossVectors(side, T).normalize();
      const w = width * Math.pow(1 - t, taper) * (0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.3)));
      P.addScaledVector(side, v.x * w).addScaledVector(out, v.z * w * thick);
      pos.setXYZ(i, P.x, P.y, P.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, this.mats.hair);
    this.head.add(m);
    return m;
  }

  _buildHair() {
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const deformed = (geo, r) => {
      const v = new THREE.Vector3(), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); deformHead(v, r); p.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals();
      return geo;
    };
    // arka/yan kapak (önü açık)
    const capBack = new THREE.Mesh(deformed(new THREE.SphereGeometry(1.075, 96, 64, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.62), 1.075), this.mats.hair);
    // ön üst kapak
    const capFront = new THREE.Mesh(deformed(new THREE.SphereGeometry(1.07, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.27), 1.07), this.mats.hair);
    capBack.material = capFront.material = this.mats.hair;
    this.mats.hair.side = THREE.DoubleSide;
    this.head.add(capBack, capFront);

    // arka uzun saç kütlesi
    const back = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), this.mats.hair);
    back.scale.set(1.04, 1.2, 0.62);
    back.position.set(0, -0.3, -0.5);
    this.head.add(back);

    // perçemler (yana taranmış)
    const bangs = [
      [-0.66, 0.22, -0.45, 0.2], [-0.5, 0.3, -0.3, 0.22], [-0.33, 0.26, -0.12, 0.22],
      [-0.15, 0.3, 0.05, 0.22], [0.03, 0.27, 0.2, 0.21], [0.2, 0.31, 0.35, 0.2],
      [0.37, 0.27, 0.48, 0.2], [0.53, 0.3, 0.6, 0.19], [0.68, 0.24, 0.72, 0.17],
    ];
    for (const [tx, ty, rx, w] of bangs) {
      const tip = this._surface(tx, ty);
      const tipP = tip.p.clone().addScaledVector(tip.n, 0.045);
      const root = this._surface(rx * 0.6, 0.78);
      const rootP = root.p.clone().addScaledVector(root.n, 0.01);
      const mid = rootP.clone().lerp(tipP, 0.5);
      const midN = this._surface(mid.x, mid.y);
      const ctrl = midN.p.clone().addScaledVector(midN.n, 0.13);
      this._strand(rootP, ctrl, tipP, w, 0.32, 0.9);
    }

    // yüzü çerçeveleyen yan tutamlar
    for (const s of [-1, 1]) {
      const r = this._surface(s * 0.78, 0.45);
      this._strand(r.p.clone().addScaledVector(r.n, 0.02), V(s * 0.98, -0.35, 0.42), V(s * 0.74, -1.3, 0.32), 0.2, 0.35, 0.75);
      this._strand(V(s * 0.9, 0.35, 0.1), V(s * 1.12, -0.5, 0.15), V(s * 0.98, -1.55, 0.02), 0.26, 0.4, 0.6);
      this._strand(V(s * 0.95, 0.4, -0.3), V(s * 1.18, -0.6, -0.25), V(s * 1.05, -1.75, -0.3), 0.3, 0.4, 0.55);
    }

    // kafa üstündeki tek tutam (ahoge)
    this._strand(V(0.0, 0.98, 0.2), V(0.12, 1.3, 0.3), V(0.26, 1.18, 0.42), 0.045, 0.6, 1.0);

    // pembe toka
    const a = this._surface(0.62, 0.58);
    const bowG = new THREE.Group();
    bowG.position.copy(a.p).addScaledVector(a.n, 0.09);
    bowG.quaternion.setFromUnitVectors(V(0, 0, 1), a.n);
    bowG.rotateZ(-0.5);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), this.mats.bow);
      loop.scale.set(0.1, 0.065, 0.035);
      loop.position.x = s * 0.085;
      loop.rotation.z = s * 0.25;
      bowG.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), this.mats.bow);
    knot.scale.z = 0.8;
    bowG.add(knot);
    this.head.add(bowG);
  }

  // ------------------------------------------------------------ gözlük
  _buildGlasses() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x7e57c2, roughness: 0.35, metalness: 0.1 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false });
    for (const s of [1, -1]) {
      const a = this._anchor(s * 0.35, -0.11, 0.06, 0.15);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 12, 48), mat);
      ring.scale.set(1.08, 0.92, 1);
      a.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), lensMat);
      lens.scale.set(1.08, 0.92, 1);
      lens.renderOrder = 30;
      a.add(lens);
    }
    const mid = this._surface(0, -0.08);
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 24, Math.PI), mat);
    bridge.position.copy(mid.p).addScaledVector(mid.n, 0.07);
    bridge.position.y -= 0.02;
    this.head.add(bridge);
    // saplar (kulaklara doğru)
    for (const s of [1, -1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 8), mat);
      arm.rotation.x = Math.PI / 2;
      arm.rotation.y = s * 0.28;
      arm.position.set(s * 0.66, -0.07, 0.42);
      this.head.add(arm);
    }
  }

  // ------------------------------------------------------------ gömlek yakası
  _buildCollar() {
    const mat = new THREE.MeshStandardMaterial({ color: C.collar, roughness: 0.7, side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(s * 0.34, -0.05); shape.lineTo(s * 0.12, -0.3); shape.lineTo(0, -0.08);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
      m.position.set(0, -1.4, 0.26);
      m.rotation.x = -0.35;
      this.body.add(m);
    }
  }

  // ------------------------------------------------------------ dış API
  setEmotion(name) {
    if (!EMOTIONS[name]) name = 'neutral';
    this.emotion = name;
    this._refreshTarget();
  }

  setState(state) {
    this.state = state;
    this._refreshTarget();
  }

  _refreshTarget() {
    let t;
    if (this.state === 'speaking') t = EMOTIONS[this.emotion];
    else if (this.state === 'listening') t = EMOTIONS.listening;
    else if (this.state === 'thinking') t = EMOTIONS.thinking;
    else t = EMOTIONS[this.emotion];
    this.target = { ...t };
  }

  setMouth(m) { Object.assign(this.mouthIn, m); }

  lookAtScreen(nx, ny) { this.mouse.x = nx; this.mouse.y = ny; }

  update(dt) {
    this.time += dt;
    const t = this.time;
    const p = this.p, tg = this.target;
    for (const k in tg) p[k] = damp(p[k], tg[k], 6, dt);

    // ağız: açılış hızlı, kapanış biraz yumuşak
    for (const k of ['open', 'wide', 'round']) {
      const rate = this.mouthIn[k] > this.mouth[k] ? 28 : 16;
      this.mouth[k] = damp(this.mouth[k], this.mouthIn[k], rate, dt);
    }

    // göz kırpma
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkT < 0) {
      this.blinkT = 0;
      this.nextBlink = 2 + Math.random() * 3.5;
      if (Math.random() < 0.15) this.nextBlink = 0.25; // çift kırpma
    }
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      const d = 0.16;
      this.blink = Math.sin(Math.PI * clamp(this.blinkT / d));
      if (this.blinkT > d) { this.blinkT = -1; this.blink = 0; }
    }

    // göz hareketleri
    this.saccade.next -= dt;
    if (this.saccade.next <= 0) {
      this.saccade.next = 0.6 + Math.random() * 2.2;
      const r = this.state === 'thinking' ? 0.25 : 0.35;
      this.saccade.x = (Math.random() * 2 - 1) * r;
      this.saccade.y = (Math.random() * 2 - 1) * r * 0.6;
    }
    const gx = p.gazeX + this.saccade.x * 0.6 + this.mouse.x * 0.6;
    const gy = p.gazeY + this.saccade.y * 0.6 + this.mouse.y * 0.5;
    this.gaze.x = damp(this.gaze.x, gx, 18, dt);
    this.gaze.y = damp(this.gaze.y, gy, 18, dt);

    // kafa hareketi: nefes + rastgele küçük salınım + konuşurken baş sallama
    const vol = this.mouthIn.vol || 0;
    this.nod = damp(this.nod, vol, 8, dt);
    const idleX = Math.sin(t * 0.7) * 0.02 + Math.sin(t * 1.9 + 1) * 0.008;
    const idleY = Math.sin(t * 0.43 + 2) * 0.05 + Math.sin(t * 1.3) * 0.01;
    const idleZ = Math.sin(t * 0.55 + 4) * 0.025;
    this.head.rotation.x = p.pitch + idleX + this.nod * 0.05 * Math.sin(t * 9) - this.mouse.y * 0.06;
    this.head.rotation.y = idleY + this.mouse.x * 0.14;
    this.head.rotation.z = p.headTilt + idleZ;
    const breath = Math.sin(t * 1.6);
    this.head.position.y = 0.05 + breath * 0.006;
    this.torso.scale.y = 1 + breath * 0.012;
    this.root.rotation.y = this.mouse.x * 0.05;

    // yanaklar
    this.blushMat.opacity = clamp(p.blush * 0.9, 0, 0.95);
    this.blushLinesMat.opacity = clamp((p.blush - 0.65) * 2.5);

    this._updateEyes();
    this._updateBrows();
    this._updateMouth();
  }
}
