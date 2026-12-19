// The story's establishing shot: a procedural three.js penthouse at midnight, the polished "before" world that the
// pixel stone age contrasts with. Ported 1:1 from the design prototype (viberoll-intro-3d.js); three loads lazily.
import type { BufferGeometry, Material, Mesh, Object3D, Texture } from 'three';

export interface Intro3D {
  dispose(): void;
}

export async function mountIntro3D(host: HTMLElement, { duration = 11.4 } = {}): Promise<Intro3D> {
  const THREE = await import('three');
  const W = 1440,
    H = 900,
    R = Math.random;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(W, H, false);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b1226, 0.0042);
  type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
  const tex = (w: number, h: number, draw: Draw, rep?: boolean) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const std = (color: number, o: ConstructorParameters<typeof THREE.MeshStandardMaterial>[0] = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...o });
  const add = (
    geo: BufferGeometry,
    mat: Material,
    x: number,
    y: number,
    z: number,
    parent: Object3D = scene,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (
    w: number,
    h: number,
    d: number,
    mat: Material,
    x: number,
    y: number,
    z: number,
    parent?: Object3D,
  ) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  scene.background = tex(16, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#03050c');
    g.addColorStop(0.5, '#0d1736');
    g.addColorStop(0.78, '#2a2452');
    g.addColorStop(1, '#5a2f45');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  // City beyond the glass, 50 floors down.
  const winTex = tex(
    256,
    512,
    (x, w, h) => {
      x.fillStyle = '#04060b';
      x.fillRect(0, 0, w, h);
      for (let r = 0; r < 32; r++)
        for (let c = 0; c < 16; c++)
          if (R() < 0.36) {
            const warm = R() < 0.68,
              a = 0.3 + R() * 0.7;
            x.fillStyle = warm
              ? `rgba(255,${(200 + R() * 45) | 0},${(135 + R() * 60) | 0},${a})`
              : `rgba(${(150 + R() * 50) | 0},${(185 + R() * 45) | 0},255,${a})`;
            x.fillRect(c * 16 + 3, r * 16 + 4, 10, 9);
          }
    },
    true,
  );
  const tops: ReturnType<InstanceType<typeof THREE.Vector3>['clone']>[] = [];
  for (let i = 0; i < 190; i++) {
    const z = -38 - Math.pow(R(), 0.75) * 460,
      x = (R() - 0.5) * (170 + -z * 1.5);
    if (Math.abs(x) < 10 && z > -70) continue;
    const w = 9 + R() * 24,
      d = 9 + R() * 24,
      h = 80 + R() * 240 * (1 - Math.min(0.75, Math.abs(x) / 520));
    const t = winTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12)));
    t.offset.set(R(), R());
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: 0x070a12,
        roughness: 0.9,
        metalness: 0.2,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 1.7,
      }),
    );
    m.position.set(x, -178 + h / 2, z);
    scene.add(m);
    if (h > 215) tops.push(m.position.clone().setY(-178 + h + 1.2));
  }
  const streets = tex(
    512,
    512,
    (x, w, h) => {
      x.fillStyle = '#05060a';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        x.fillStyle = `rgba(255,${(150 + R() * 60) | 0},80,${0.25 + R() * 0.4})`;
        x.fillRect(R() * w, 0, 2 + R() * 2, h);
        x.fillRect(0, R() * h, w, 2 + R() * 2);
      }
    },
    true,
  );
  streets.repeat.set(6, 6);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshBasicMaterial({ map: streets, toneMapped: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -178, -300);
  scene.add(ground);
  const beacons = tops.slice(0, 16).map((p) => {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b, toneMapped: false }),
    );
    b.position.copy(p);
    scene.add(b);
    return b;
  });
  // Room.
  const dark = std(0x16181d, { metalness: 0.8, roughness: 0.3 }),
    alu = std(0xbfc3cc, { metalness: 0.92, roughness: 0.26 });
  const floor = add(
    new THREE.PlaneGeometry(30, 30),
    std(0x0b0d12, { roughness: 0.2, metalness: 0.55 }),
    0,
    0,
    0,
  );
  floor.rotation.x = -Math.PI / 2;
  const rug = add(new THREE.CircleGeometry(1.5, 48), std(0x1c1e25, { roughness: 0.97 }), 0.1, 0.003, 0.95);
  rug.rotation.x = -Math.PI / 2;
  const ceil = add(new THREE.PlaneGeometry(30, 30), std(0x0a0b0f, { roughness: 0.9 }), 0, 3.1, 0);
  ceil.rotation.x = Math.PI / 2;
  box(12, 0.02, 0.05, new THREE.MeshBasicMaterial({ color: 0xdfe6ff, toneMapped: false }), 0, 3.08, -1.95);
  for (let x = -6.4; x <= 6.4; x += 1.6) box(0.06, 3.1, 0.08, dark, x, 1.55, -2.2);
  box(13, 0.08, 0.1, dark, 0, 0.04, -2.2);
  box(13, 0.08, 0.1, dark, 0, 3.06, -2.2);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 3.1),
    new THREE.MeshBasicMaterial({ color: 0x9fb8ff, transparent: true, opacity: 0.05, depthWrite: false }),
  );
  glass.position.set(0, 1.55, -2.17);
  scene.add(glass);
  const wall = add(new THREE.PlaneGeometry(6, 3.1), std(0x17120e, { roughness: 0.7 }), -3.6, 1.55, 0.6);
  wall.rotation.y = Math.PI / 2;
  // Desk.
  const wood = tex(512, 128, (x, w, h) => {
    x.fillStyle = '#3b291d';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = R() < 0.5 ? `rgba(20,12,8,${0.15 + R() * 0.3})` : `rgba(120,86,60,${0.08 + R() * 0.15})`;
      x.fillRect(0, R() * h, w, 0.6 + R() * 2.2);
    }
  });
  box(2.6, 0.045, 0.95, std(0xffffff, { map: wood, roughness: 0.38, metalness: 0.05 }), 0, 0.74, -0.05);
  box(0.06, 0.72, 0.82, dark, -1.22, 0.36, -0.05);
  box(0.06, 0.72, 0.82, dark, 1.22, 0.36, -0.05);
  // Screens.
  const screen = (w: number, h: number, draw: Draw) => tex(Math.round(w * 1280), Math.round(h * 1280), draw);
  const term = screen(1.2, 0.5, (x, w, h) => {
    x.fillStyle = '#0d1015';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#151a22';
    x.fillRect(0, 0, w, 46);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(26 + i * 22, 23, 7, 0, 7);
      x.fill();
    });
    x.fillStyle = '#7d879c';
    x.font = '18px "Space Mono", monospace';
    x.fillText('agent — ~/startup-idea-final-v7', 110, 29);
    const L: [string, string, string][] = [
      ['', '#5c6680', 'agent session · ~/startup-idea-final-v7 · branch main · 2,114 uncommitted files'],
      ['›', '#e6edf3', 'build me a saas like notion but better'],
      ['•', '#a9b1c7', 'Planning a workspace app: docs, auth, billing, realtime sync…'],
      ['•', '#a9b1c7', 'Editing 23 files   +3,912  −0'],
      ['?', '#ffb454', 'Apply changes?   [y] yes   [a] yes to all   [n] no'],
      ['›', '#e6edf3', 'a'],
    ];
    x.font = '22px "Space Mono", monospace';
    L.forEach(([p, c, t], i) => {
      const y = h - 70 - (L.length - 1 - i) * 40;
      x.fillStyle = p === '›' ? '#5eead4' : c;
      x.fillText(p, 28, y);
      x.fillStyle = c;
      x.fillText(t, 60, y);
    });
    x.fillStyle = '#11151c';
    x.fillRect(0, h - 40, w, 40);
    x.fillStyle = '#7d879c';
    x.font = '16px "Space Mono", monospace';
    x.fillText('model: frontier-xl    auto-accept: ON    tests: none', 22, h - 14);
    x.fillStyle = '#7ee787';
    x.fillRect(w - 250, h - 25, 120, 8);
  });
  const dash = screen(0.62, 0.37, (x, w, h) => {
    x.fillStyle = '#0b0f1a';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#e6edf3';
    x.font = 'bold 34px "Space Grotesk", sans-serif';
    x.fillText('MRR  $0', 30, 60);
    x.fillStyle = '#7d879c';
    x.font = '18px "Space Grotesk", sans-serif';
    x.fillText('Users: 3 (you, mom, a bot)', 30, 92);
    x.strokeStyle = '#7c5cff';
    x.lineWidth = 4;
    x.beginPath();
    for (let i = 0; i < 12; i++) x.lineTo(30 + i * 62, h - 60 - Math.sin(i * 0.9) * 30 - i * 4);
    x.stroke();
    for (let i = 0; i < 10; i++) {
      x.fillStyle = i % 3 ? '#2b3a6a' : '#ff6fb0';
      x.fillRect(40 + i * 70, h - 30 - ((i * 13) % 70), 36, ((i * 13) % 70) + 6);
    }
  });
  const web = screen(0.62, 0.37, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#eef0ff');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#4f46e5';
    x.font = 'bold 44px "Space Grotesk", sans-serif';
    x.fillText('Notion,', 40, 110);
    x.fillText('but better.', 40, 160);
    x.fillStyle = '#6b7280';
    x.font = '20px "Space Grotesk", sans-serif';
    x.fillText('Built entirely by AI. Shipped tonight.', 40, 200);
    x.fillStyle = '#4f46e5';
    x.fillRect(40, 232, 170, 48);
    x.fillStyle = '#ffffff';
    x.font = 'bold 20px "Space Grotesk", sans-serif';
    x.fillText('Start free', 70, 263);
    x.fillStyle = '#e0e3ff';
    x.fillRect(w - 300, 70, 250, 330);
  });
  const chat = screen(0.32, 0.2, (x, w, h) => {
    x.fillStyle = '#10131c';
    x.fillRect(0, 0, w, h);
    const b = (t: string, right: boolean, y: number, c: string) => {
      x.font = '20px "Space Grotesk", sans-serif';
      const tw = x.measureText(t).width + 28;
      x.fillStyle = c;
      x.fillRect(right ? w - tw - 18 : 18, y, tw, 38);
      x.fillStyle = '#ffffff';
      x.fillText(t, (right ? w - tw - 18 : 18) + 14, y + 26);
    };
    b('make it work', true, 22, '#3b5bdb');
    b('Regenerating… attempt 312', false, 74, '#262c3d');
    b('again', true, 126, '#3b5bdb');
    b('pls', true, 178, '#3b5bdb');
  });
  const monitor = (w: number, h: number, map: Texture, x: number, y: number, z: number, ry: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    box(w + 0.03, h + 0.03, 0.025, std(0x0a0b0e, { metalness: 0.6, roughness: 0.32 }), 0, 0, 0, g);
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map, toneMapped: false }),
    );
    s.position.z = 0.0135;
    g.add(s);
    const sh = y - h / 2 - 0.765;
    box(0.05, sh, 0.04, dark, 0, -h / 2 - sh / 2, -0.03, g);
    box(0.28, 0.012, 0.2, dark, 0, -(y - 0.768), 0.02, g);
    return g;
  };
  monitor(1.2, 0.5, term, 0, 1.12, -0.32, 0);
  monitor(0.62, 0.37, dash, -0.98, 1.04, -0.18, 0.55);
  monitor(0.62, 0.37, web, 0.98, 1.04, -0.18, -0.55);
  const lap = new THREE.Group();
  lap.position.set(0.68, 0.765, 0.14);
  lap.rotation.y = -0.5;
  scene.add(lap);
  box(0.34, 0.012, 0.23, alu, 0, 0.006, 0, lap);
  const lid = new THREE.Group();
  lid.position.set(0, 0.012, -0.115);
  lid.rotation.x = -0.3;
  lap.add(lid);
  box(0.34, 0.22, 0.008, alu, 0, 0.11, 0, lid);
  const ls = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.2),
    new THREE.MeshBasicMaterial({ map: chat, toneMapped: false }),
  );
  ls.position.set(0, 0.11, 0.0045);
  lid.add(ls);
  const keys = tex(512, 160, (x, w, h) => {
    x.fillStyle = '#16171c';
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 15; c++) {
        x.fillStyle = '#26282f';
        x.fillRect(6 + c * 33.5, 8 + r * 30, 28, 24);
      }
  });
  box(0.44, 0.02, 0.14, std(0x1b1c21, { roughness: 0.5 }), 0, 0.775, 0.22);
  const kt = add(
    new THREE.PlaneGeometry(0.42, 0.12),
    std(0xffffff, { map: keys, roughness: 0.55 }),
    0,
    0.7855,
    0.22,
  );
  kt.rotation.x = -Math.PI / 2;
  const mouse = add(
    new THREE.SphereGeometry(0.03, 24, 16),
    std(0x1b1c21, { roughness: 0.3 }),
    0.36,
    0.775,
    0.24,
  );
  mouse.scale.set(1, 0.42, 1.6);
  const phoneTex = tex(150, 320, (x, w, h) => {
    x.fillStyle = '#05060a';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#e6edf3';
    x.font = 'bold 34px "Space Grotesk", sans-serif';
    x.fillText('00:47', 28, 70);
    x.fillStyle = '#2a1216';
    x.fillRect(10, 110, w - 20, 70);
    x.fillStyle = '#ff6b6b';
    x.font = '15px "Space Grotesk", sans-serif';
    x.fillText('Token usage: 98%', 20, 140);
    x.fillStyle = '#c5cbe0';
    x.fillText('Upgrade your plan?', 20, 162);
  });
  const phone = box(
    0.075,
    0.008,
    0.16,
    std(0x0a0a0c, { metalness: 0.5, roughness: 0.15 }),
    -0.52,
    0.768,
    0.17,
  );
  phone.rotation.y = 0.25;
  const ps = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.15),
    new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false }),
  );
  ps.rotation.x = -Math.PI / 2;
  ps.position.y = 0.0045;
  phone.add(ps);
  add(
    new THREE.CylinderGeometry(0.04, 0.034, 0.1, 32),
    std(0xf2efe9, { roughness: 0.32 }),
    -0.8,
    0.815,
    0.02,
  );
  const cof = add(new THREE.CircleGeometry(0.036, 24), std(0x2a160c, { roughness: 0.2 }), -0.8, 0.862, 0.02);
  cof.rotation.x = -Math.PI / 2;
  box(0.21, 0.014, 0.29, std(0x7a2f24, { roughness: 0.6 }), -0.25, 0.77, 0.3).rotation.y = 0.12;
  add(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 32), dark, -1.08, 0.76, -0.26);
  const arm = add(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 12), alu, -1.0, 1.02, -0.24);
  arm.rotation.z = -0.35;
  const head = add(
    new THREE.ConeGeometry(0.07, 0.12, 32, 1, true),
    std(0x111215, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }),
    -0.9,
    1.28,
    -0.2,
  );
  head.rotation.z = -2.3;
  add(new THREE.CylinderGeometry(0.09, 0.07, 0.18, 24), std(0x26262b, { roughness: 0.8 }), 1.12, 0.84, -0.32);
  for (let i = 0; i < 9; i++) {
    const lf = add(
      new THREE.ConeGeometry(0.022, 0.4 + R() * 0.15, 8),
      std(0x2f6b3f, { roughness: 0.7 }),
      1.12,
      1.08,
      -0.32,
    );
    lf.rotation.set((R() - 0.5) * 0.9, i * 0.7, (R() - 0.5) * 0.9);
  }
  const chairM = std(0x15171c, { roughness: 0.85 }),
    chair = new THREE.Group();
  chair.position.set(0.12, 0, 0.98);
  chair.rotation.y = -0.15;
  scene.add(chair);
  box(0.54, 0.08, 0.52, chairM, 0, 0.5, 0, chair);
  const back = box(0.52, 0.74, 0.07, chairM, 0, 0.97, 0.27, chair);
  back.rotation.x = -0.14;
  box(0.06, 0.05, 0.34, dark, -0.3, 0.68, 0.02, chair);
  box(0.06, 0.05, 0.34, dark, 0.3, 0.68, 0.02, chair);
  box(0.03, 0.18, 0.03, dark, -0.3, 0.58, 0.02, chair);
  box(0.03, 0.18, 0.03, dark, 0.3, 0.58, 0.02, chair);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 16), alu, 0, 0.28, 0, chair);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2,
      leg = box(0.34, 0.03, 0.05, dark, Math.cos(a) * 0.17, 0.08, Math.sin(a) * 0.17, chair);
    leg.rotation.y = -a;
    add(new THREE.SphereGeometry(0.03, 12, 8), dark, Math.cos(a) * 0.33, 0.03, Math.sin(a) * 0.33, chair);
  }
  // Light.
  scene.add(new THREE.AmbientLight(0x2a3868, 1.2), new THREE.HemisphereLight(0x5a74d0, 0x0a0b10, 0.9));
  const fill = new THREE.PointLight(0xffd2a8, 2.2, 7, 1.2);
  fill.position.set(2.2, 2.4, 2.4);
  scene.add(fill);
  const moon = new THREE.DirectionalLight(0x8a9cff, 0.9);
  moon.position.set(-3, 6, -9);
  scene.add(moon);
  const spot = new THREE.SpotLight(0xffc690, 34, 6, 0.62, 0.6, 1.2);
  spot.position.set(-0.92, 1.3, -0.2);
  spot.target.position.set(-0.35, 0.74, 0.1);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
  const glow = new THREE.PointLight(0x6b8cff, 4.5, 3.4, 1.4);
  glow.position.set(0, 1.15, 0.12);
  scene.add(glow);
  const glow2 = new THREE.PointLight(0xb0c4ff, 1.4, 1.8, 1.6);
  glow2.position.set(0.62, 0.98, 0.26);
  scene.add(glow2);
  // Camera: wide establishing shot, slow drift, then a push into the main monitor.
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.03, 2500);
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const cp = new THREE.CatmullRomCurve3([
    V(3.4, 1.85, 3.9),
    V(2.3, 1.62, 2.9),
    V(1.15, 1.42, 1.8),
    V(0.3, 1.18, 0.9),
    V(0, 1.12, 0.25),
  ]);
  const ct = new THREE.CatmullRomCurve3([
    V(-0.35, 1.05, -0.95),
    V(-0.15, 1.07, -0.72),
    V(0, 1.1, -0.5),
    V(0, 1.12, -0.38),
    V(0, 1.12, -0.32),
  ]);
  const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    sine = (k: number) => -(Math.cos(Math.PI * k) - 1) / 2;
  const t0 = performance.now(),
    A = duration * 0.62;
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = (performance.now() - t0) / 1000,
      u = t < A ? sine(t / A) * 0.55 : 0.55 + eio(Math.min(1, (t - A) / (duration - A))) * 0.45;
    const p = cp.getPoint(Math.min(1, u)),
      q = ct.getPoint(Math.min(1, u)),
      sway = (1 - Math.min(1, u / 0.55)) * 0.012;
    camera.position.set(p.x + Math.sin(t * 0.7) * sway, p.y + Math.sin(t * 1.1) * sway * 0.6, p.z);
    camera.fov = 42 - (Math.max(0, u - 0.55) / 0.45) * 12;
    camera.updateProjectionMatrix();
    camera.lookAt(q);
    beacons.forEach((b, i) => {
      b.visible = (t * 0.9 + i * 0.37) % 1 < 0.45;
    });
    renderer.render(scene, camera);
  };
  loop();
  return {
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material)
          ([] as Material[]).concat(m.material).forEach((mat) => {
            for (const k in mat) {
              const v = (mat as unknown as Record<string, unknown>)[k];
              if (v && (v as { isTexture?: boolean }).isTexture)
                (v as InstanceType<typeof THREE.Texture>).dispose();
            }
            mat.dispose();
          });
      });
      if (scene.background && 'dispose' in scene.background) scene.background.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
