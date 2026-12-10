import * as THREE from "https://esm.sh/three@0.170.0";

function createWoodDeskTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#834922");
  grad.addColorStop(0.5, "#6b3918");
  grad.addColorStop(1, "#52290f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 280; i++) {
    const y = Math.random() * 1024;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(30, 12, 3, 0.16)" : "rgba(255, 210, 155, 0.07)";
    ctx.fillRect(0, y, 1024, 1 + Math.random() * 3.5);
  }

  ctx.strokeStyle = "rgba(22, 9, 2, 0.45)";
  ctx.lineWidth = 3;
  for (let y = 256; y < 1024; y += 256) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Carved compass graffiti matching PenFighting.in classroom desk
  ctx.save();
  ctx.fillStyle = "rgba(26, 11, 3, 0.44)";
  ctx.font = "bold 34px monospace";
  ctx.translate(450, 220);
  ctx.rotate(-0.07);
  ctx.fillText("EXAM KAB HAI", 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(26, 11, 3, 0.38)";
  ctx.font = "bold 44px monospace";
  ctx.translate(310, 860);
  ctx.rotate(0.06);
  ctx.fillText("SACHIN 100*", 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(26, 11, 3, 0.34)";
  ctx.font = "bold 36px monospace";
  ctx.translate(650, 740);
  ctx.rotate(-0.08);
  ctx.fillText("TOOFAN", 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBookPageTexture(pageNum = "—", subtitle = "READY", isOut = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#f7f1e1";
  ctx.fillRect(0, 0, 512, 640);

  ctx.strokeStyle = "rgba(29, 78, 216, 0.14)";
  ctx.lineWidth = 2;
  for (let y = 70; y < 600; y += 34) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(480, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(220, 38, 38, 0.35)";
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 640);
  ctx.stroke();

  ctx.fillStyle = "#52525b";
  ctx.font = "bold 26px monospace";
  ctx.textAlign = "right";
  ctx.fillText(`PG. ${pageNum}`, 472, 46);

  ctx.textAlign = "center";
  ctx.fillStyle = isOut ? "#dc2626" : "#18181b";
  ctx.font = "900 124px system-ui, sans-serif";
  ctx.fillText(String(pageNum), 268, 320);

  ctx.fillStyle = isOut ? "#dc2626" : "#16a34a";
  ctx.font = "800 38px monospace";
  ctx.fillText(subtitle, 268, 395);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

class Hand3D {
  constructor({ cuffColor = 0xf26419, mirror = false } = {}) {
    this.group = new THREE.Group();
    this.mirror = mirror;
    this.locked = false;
    this.popTime = 0;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xebb18a, roughness: 0.65 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: cuffColor, roughness: 0.5 });

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.45), cuffMat);
    cuff.position.set(0, -1.05, 0);
    cuff.castShadow = true;
    this.group.add(cuff);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.12, 0.38), skinMat);
    palm.position.set(0, -0.25, 0);
    palm.castShadow = true;
    this.group.add(palm);

    const fingerSpecs = [
      { x: -0.42, len: 0.86 },
      { x: -0.14, len: 0.96 },
      { x: 0.14, len: 0.88 },
      { x: 0.42, len: 0.72 }
    ];

    this.fingers = fingerSpecs.map((spec) => {
      const pivot = new THREE.Group();
      pivot.position.set(spec.x, 0.3, 0);
      const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, spec.len - 0.22, 6, 10), skinMat);
      mesh.position.y = spec.len / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      this.group.add(pivot);
      return { pivot, targetRotX: 2.35 };
    });

    this.thumbPivot = new THREE.Group();
    this.thumbPivot.position.set(-0.62, -0.18, 0.12);
    const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.52, 6, 10), skinMat);
    thumbMesh.position.y = 0.32;
    thumbMesh.castShadow = true;
    this.thumbPivot.add(thumbMesh);
    this.group.add(this.thumbPivot);

    this.thumbTarget = { x: 0.5, z: -1.1 };
    if (mirror) this.group.scale.x = -1;
    this.setPose(0, false);
  }

  setPose(value, triggerPop = false) {
    const up = [
      [1, 2, 3, 4, 5].includes(value),
      [2, 3, 4, 5].includes(value),
      [3, 4, 5].includes(value),
      [4, 5].includes(value)
    ];
    this.fingers.forEach((f, i) => { f.targetRotX = up[i] ? 0.08 : 2.35; });

    if (value === 5) this.thumbTarget = { x: 0.1, z: 0.65 };
    else if (value === 6) this.thumbTarget = { x: 0.05, z: 0.12 };
    else this.thumbTarget = { x: 0.75, z: -1.15 };

    if (triggerPop) this.popTime = 1;
  }

  update(dt, elapsed, basePos) {
    const k = Math.min(1, dt * 14);
    this.fingers.forEach((f) => { f.pivot.rotation.x += (f.targetRotX - f.pivot.rotation.x) * k; });
    this.thumbPivot.rotation.x += (this.thumbTarget.x - this.thumbPivot.rotation.x) * k;
    this.thumbPivot.rotation.z += (this.thumbTarget.z - this.thumbPivot.rotation.z) * k;

    const bob = this.locked ? Math.sin(elapsed * 11) * 0.18 : Math.sin(elapsed * 2.2) * 0.06;
    let pushZ = 0;
    let scaleBoost = 1;
    if (this.popTime > 0) {
      this.popTime = Math.max(0, this.popTime - dt * 3.4);
      const wave = Math.sin(this.popTime * Math.PI);
      pushZ = wave * 0.55;
      scaleBoost = 1 + wave * 0.16;
    }

    this.group.position.set(basePos.x, basePos.y + bob, basePos.z + pushZ);
    const dir = this.mirror ? -1 : 1;
    this.group.scale.set(dir * scaleBoost, scaleBoost, scaleBoost);
  }
}

class Book3D {
  constructor() {
    this.group = new THREE.Group();
    this.flipProgress = 1;

    const coverMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 });
    const leftPageMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.9 });
    this.rightPageMat = new THREE.MeshStandardMaterial({
      map: createBookPageTexture("—", "READY", false),
      roughness: 0.85
    });

    const cover = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 2.8), coverMat);
    cover.receiveShadow = true;
    cover.castShadow = true;
    this.group.add(cover);

    const leftBlock = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 2.55), leftPageMat);
    leftBlock.position.set(-1.0, 0.17, 0);
    leftBlock.receiveShadow = true;
    this.group.add(leftBlock);

    const rightBlock = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 2.55), [
      leftPageMat, leftPageMat, this.rightPageMat, leftPageMat, leftPageMat, leftPageMat
    ]);
    rightBlock.position.set(1.0, 0.17, 0);
    rightBlock.receiveShadow = true;
    this.group.add(rightBlock);

    this.flipPivot = new THREE.Group();
    this.flipPivot.position.set(0, 0.3, 0);
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.02, 2.5),
      new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.85 })
    );
    sheet.position.set(0.95, 0, 0);
    sheet.castShadow = true;
    this.flipPivot.add(sheet);
    this.flipPivot.visible = false;
    this.group.add(this.flipPivot);
  }

  flipTo(pageNum, runsScored, isOut) {
    const label = isOut ? "OUT!" : runsScored === 0 ? "DOT BALL" : `+${runsScored} RUNS`;
    if (this.rightPageMat.map) this.rightPageMat.map.dispose();
    this.rightPageMat.map = createBookPageTexture(pageNum ?? "—", label, isOut);
    this.rightPageMat.needsUpdate = true;
    this.flipProgress = 0;
    this.flipPivot.visible = true;
  }

  update(dt) {
    if (this.flipProgress < 1) {
      this.flipProgress = Math.min(1, this.flipProgress + dt * 3.8);
      this.flipPivot.rotation.z = this.flipProgress * Math.PI;
      if (this.flipProgress >= 1) this.flipPivot.visible = false;
    }
  }
}

export class DeskScene3D {
  constructor(canvas, { mode = "lobby", parallax = true } = {}) {
    this.canvas = canvas;
    this.mode = mode;
    this.parallax = parallax;
    this.mouse = { x: 0, y: 0 };
    this.shake = 0;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160e09);
    this.scene.fog = new THREE.Fog(0x160e09, 10, 26);

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 50);
    this.baseCamPos = new THREE.Vector3(0, 4.4, 6.4);
    this.lookTarget = new THREE.Vector3(0, 0.1, -0.4);
    this.camera.position.copy(this.baseCamPos);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this._buildLights();
    this._buildClassroom();
    this._buildDeskStationery();
    this._buildGameModels();
    this.setMode(mode);

    window.addEventListener("resize", () => this._onResize());
    window.addEventListener("pointermove", (e) => {
      this.mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    this.clock = new THREE.Clock();
    this._animate();
  }

  _buildLights() {
    this.scene.add(new THREE.AmbientLight(0xffe9d2, 0.48));

    // Warm afternoon sunlight from classroom windows
    const sun = new THREE.DirectionalLight(0xffdca8, 1.65);
    sun.position.set(-6, 9, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 25;
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.camera.top = 8;
    sun.shadow.camera.bottom = -8;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.25);
    rim.position.set(7, 5, -5);
    this.scene.add(rim);
  }

  _buildClassroom() {
    const woodMat = new THREE.MeshStandardMaterial({
      map: createWoodDeskTexture(),
      roughness: 0.76,
      metalness: 0.05
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.6, metalness: 0.4 });

    // Classroom floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x221812, roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.4;
    this.scene.add(floor);

    // Helper to build an Indian school wooden bench + desk unit
    const makeSchoolBench = (zPos, xOffset = 0, isHero = false) => {
      const unit = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.26, 3.6), isHero ? woodMat : darkWoodMat);
      top.position.set(0, -0.13, 0);
      top.receiveShadow = true;
      top.castShadow = true;
      unit.add(top);

      // Under-desk book shelf
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.14, 2.6), darkWoodMat);
      shelf.position.set(0, -0.75, 0);
      unit.add(shelf);

      // Black iron frame legs
      [-3.9, 3.9].forEach((lx) => {
        const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), metalMat);
        legFront.position.set(lx, -1.25, 1.5);
        unit.add(legFront);

        const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), metalMat);
        legBack.position.set(lx, -1.25, -1.5);
        unit.add(legBack);
      });

      // Attached wooden seat bench behind the desk
      const seat = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.2, 1.3), darkWoodMat);
      seat.position.set(0, -1.05, -2.55);
      unit.add(seat);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 0.14), darkWoodMat);
      backrest.position.set(0, -0.25, -3.15);
      unit.add(backrest);

      unit.position.set(xOffset, 0, zPos);
      this.scene.add(unit);
    };

    // Hero foreground desk
    makeSchoolBench(0, 0, true);

    // Background classroom rows for authentic depth
    makeSchoolBench(-5.4, -3.2, false);
    makeSchoolBench(-5.4, 5.8, false);
    makeSchoolBench(-10.8, -1.8, false);
    makeSchoolBench(-10.8, 7.2, false);
  }

  _buildDeskStationery() {
    const makePen = (bodyColor, capColor, x, z, rotY) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 2.1, 10),
        new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.2 })
      );
      body.rotation.z = Math.PI / 2;
      body.castShadow = true;
      g.add(body);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.078, 0.65, 10),
        new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.35 })
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.x = 0.82;
      cap.castShadow = true;
      g.add(cap);

      g.position.set(x, 0.075, z);
      g.rotation.y = rotY;
      this.scene.add(g);
    };

    makePen(0x18181b, 0xd97706, -1.45, 0.45, 0.12);
    makePen(0xd4d4d8, 0x1d4ed8, 1.95, 0.52, -0.45);

    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 2.3, 6),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    pencil.rotation.z = Math.PI / 2;
    pencil.position.set(-0.35, 0.05, -0.55);
    pencil.rotation.y = 0.04;
    pencil.castShadow = true;
    this.scene.add(pencil);
  }

  _buildGameModels() {
    this.handP0 = new Hand3D({ cuffColor: 0x16a34a, mirror: false });
    this.handP1 = new Hand3D({ cuffColor: 0xf26419, mirror: true });
    this.handP0.group.rotation.set(-0.35, 0.38, -0.12);
    this.handP1.group.rotation.set(-0.35, -0.38, 0.12);
    this.scene.add(this.handP0.group);
    this.scene.add(this.handP1.group);

    this.book = new Book3D();
    this.book.group.position.set(0, 0.02, 0.25);
    this.scene.add(this.book.group);
  }

  setMode(mode) {
    this.mode = mode;
    this.handP0.group.visible = mode === "hand";
    this.handP1.group.visible = mode === "hand";
    this.book.group.visible = mode === "book";

    if (mode === "lobby") {
      this.baseCamPos.set(0, 3.85, 5.8);
      this.lookTarget.set(0, 0.1, -0.9);
    } else if (mode === "book") {
      this.baseCamPos.set(0, 4.9, 3.4);
      this.lookTarget.set(0, 0.1, 0.2);
    } else {
      this.baseCamPos.set(0, 4.1, 6.2);
      this.lookTarget.set(0, 0.95, 0.2);
    }
  }

  updateHands({ p0Val, p1Val, p0Locked, p1Locked, reveal, isOut }) {
    this.handP0.locked = p0Locked;
    this.handP1.locked = p1Locked;
    this.handP0.setPose(p0Val, reveal);
    this.handP1.setPose(p1Val, reveal);
    if (reveal) this.shake = isOut ? 0.34 : 0.12;
  }

  flipBook(pageNum, runsScored, isOut) {
    this.book.flipTo(pageNum, runsScored, isOut);
    this.shake = isOut ? 0.3 : 0.08;
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    const px = this.parallax ? this.mouse.x * 0.42 : 0;
    const py = this.parallax ? this.mouse.y * 0.22 : 0;

    let sx = 0, sy = 0;
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.8);
      sx = (Math.random() - 0.5) * this.shake;
      sy = (Math.random() - 0.5) * this.shake;
    }

    this.camera.position.x += (this.baseCamPos.x + px - this.camera.position.x) * 0.06 + sx;
    this.camera.position.y += (this.baseCamPos.y - py - this.camera.position.y) * 0.06 + sy;
    this.camera.position.z += (this.baseCamPos.z - this.camera.position.z) * 0.06;
    this.camera.lookAt(this.lookTarget);

    if (this.handP0.group.visible) {
      this.handP0.update(dt, elapsed, { x: -1.9, y: 1.5, z: 0.35 });
      this.handP1.update(dt, elapsed, { x: 1.9, y: 1.5, z: 0.35 });
    }
    if (this.book.group.visible) this.book.update(dt);

    this.renderer.render(this.scene, this.camera);
  }
}
