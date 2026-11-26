(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const gaussian = (x, center, width) => Math.exp(-Math.pow((x - center) / width, 2));
  const nowIso = () => new Date().toISOString();

  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  class RopeSuperpositionSim {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.caseName = "constructive";
      this.progress = 0;
      this.playing = false;
      this.playStartedAt = 0;
      this.playStartProgress = 0;
      this.duration = 4300;
      this.captures = [];
      this.seen = { constructive: false, destructive: false, after: false };
      this.callbacks = callbacks;
      this.draw();
    }

    labelForCase() {
      return this.caseName === "constructive" ? "案例 A：位移同向" : "案例 B：位移等大反向";
    }

    amplitudes() {
      return this.caseName === "constructive" ? { a: 1, b: 0.8 } : { a: 1, b: -1 };
    }

    centers() {
      return { a: -0.68 + this.progress * 1.36, b: 0.68 - this.progress * 1.36 };
    }

    valuesAt(x) {
      const amp = this.amplitudes();
      const center = this.centers();
      const yA = amp.a * gaussian(x, center.a, 0.13);
      const yB = amp.b * gaussian(x, center.b, 0.13);
      return { yA, yB, sum: yA + yB };
    }

    setCase(caseName) {
      if (!['constructive', 'destructive'].includes(caseName)) return;
      this.pause();
      this.caseName = caseName;
      this.progress = 0;
      this.draw();
      this.emitUpdate();
      this.callbacks.onEvent?.("rope_case_selected", { case: caseName });
    }

    play() {
      if (this.progress >= 1) this.progress = 0;
      this.playing = true;
      this.playStartedAt = performance.now();
      this.playStartProgress = this.progress;
      this.callbacks.onEvent?.("rope_play", { case: this.caseName, from: this.progress });
      requestAnimationFrame((time) => this.tick(time));
    }

    pause() {
      if (!this.playing) return;
      this.playing = false;
      this.callbacks.onEvent?.("rope_pause", { case: this.caseName, at: this.progress });
    }

    tick(time) {
      if (!this.playing) return;
      const elapsed = time - this.playStartedAt;
      this.progress = clamp(this.playStartProgress + elapsed / this.duration, 0, 1);
      if (Math.abs(this.progress - 0.5) < 0.018) this.seen[this.caseName] = true;
      if (this.progress >= 1) {
        this.progress = 1;
        this.seen.after = true;
        this.playing = false;
        this.callbacks.onEvent?.("rope_play_completed", { case: this.caseName });
      }
      this.draw();
      this.emitUpdate();
      if (this.playing) requestAnimationFrame((next) => this.tick(next));
    }

    setMoment(progress) {
      this.pause();
      this.progress = clamp(Number(progress), 0, 1);
      if (Math.abs(this.progress - 0.5) < 0.01) this.seen[this.caseName] = true;
      if (this.progress >= 0.99) this.seen.after = true;
      this.draw();
      this.emitUpdate();
      this.callbacks.onEvent?.("rope_moment_viewed", { case: this.caseName, moment: this.momentLabel() });
    }

    momentLabel() {
      if (this.progress < 0.34) return "相遇前";
      if (this.progress > 0.66) return "通過後";
      if (Math.abs(this.progress - 0.5) < 0.015) return "完全重疊";
      return "重疊期間";
    }

    capture() {
      const values = this.valuesAt(0);
      const item = {
        id: `ROPE-S${String(this.captures.length + 1).padStart(2, "0")}`,
        source: "ideal_rope_superposition_simulation",
        capturedAt: nowIso(),
        case: this.caseName,
        caseLabel: this.labelForCase(),
        progress: Number(this.progress.toFixed(3)),
        moment: this.momentLabel(),
        probeX: 0,
        yA: Number(values.yA.toFixed(3)),
        yB: Number(values.yB.toFixed(3)),
        ySum: Number(values.sum.toFixed(3)),
        imagePngDataUrl: this.canvas.toDataURL("image/png")
      };
      this.captures.push(item);
      if (Math.abs(this.progress - 0.5) < 0.12) this.seen[this.caseName] = true;
      if (this.progress > 0.88) this.seen.after = true;
      this.callbacks.onEvent?.("rope_frame_saved", { ...item, imagePngDataUrl: "[embedded PNG]" });
      this.emitUpdate();
      return item;
    }

    emitUpdate() {
      this.callbacks.onUpdate?.({
        caseName: this.caseName,
        progress: this.progress,
        moment: this.momentLabel(),
        values: this.valuesAt(0),
        seen: { ...this.seen },
        captures: [...this.captures]
      });
    }

    restore(data = {}) {
      this.caseName = data.caseName || "constructive";
      this.progress = Number.isFinite(data.progress) ? data.progress : 0;
      this.seen = { ...this.seen, ...(data.seen || {}) };
      this.captures = Array.isArray(data.captures) ? data.captures : [];
      this.draw();
      this.emitUpdate();
    }

    drawGrid(x0, y0, width, height, baseline, label) {
      const ctx = this.ctx;
      ctx.save();
      roundedRect(ctx, x0, y0, width, height, 16);
      ctx.fillStyle = "#f8fbfa";
      ctx.fill();
      ctx.strokeStyle = "#cfddd8";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      for (let x = x0 + 30; x < x0 + width; x += 45) { ctx.moveTo(x, y0); ctx.lineTo(x, y0 + height); }
      for (let y = y0 + 30; y < y0 + height; y += 30) { ctx.moveTo(x0, y); ctx.lineTo(x0 + width, y); }
      ctx.strokeStyle = "rgba(120,150,142,.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + 18, baseline); ctx.lineTo(x0 + width - 18, baseline);
      ctx.strokeStyle = "#9eb8b0"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = "#47645f"; ctx.font = "700 20px system-ui"; ctx.textAlign = "left"; ctx.fillText(label, x0 + 18, y0 + 27);
      ctx.restore();
    }

    drawCurve(color, baseline, amplitudeScale, selector, lineWidth = 4, dash = []) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 860; i += 2) {
        const xNorm = (i / 860) * 2 - 1;
        const values = this.valuesAt(xNorm);
        const yValue = selector(values);
        const x = 70 + i;
        const y = baseline - yValue * amplitudeScale;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color; ctx.lineWidth = lineWidth; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.setLineDash(dash); ctx.stroke();
      ctx.restore();
    }

    draw() {
      const ctx = this.ctx;
      // Keep the physical diagram in its original coordinate system; draw at high resolution.
      const W = 1000, H = 560;
      ctx.setTransform(this.canvas.width / W, 0, 0, this.canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#edf4f1"; ctx.fillRect(0, 0, W, H);
      this.drawGrid(42, 50, 916, 206, 165, "兩列脈衝 A、B（各自位移）");
      this.drawGrid(42, 304, 916, 206, 419, "合成波形（同時同處的位移相加）");
      this.drawCurve("#26735e", 165, 55, (v) => v.yA, 4.5);
      this.drawCurve("#b94848", 165, 55, (v) => v.yB, 4.5, [10, 6]);
      this.drawCurve("#27689c", 419, 55, (v) => v.sum, 5);

      const probeX = 500;
      ctx.save();
      ctx.setLineDash([7, 6]); ctx.strokeStyle = "#df6b4f"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(probeX, 70); ctx.lineTo(probeX, 490); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#df6b4f"; ctx.font = "800 18px system-ui"; ctx.textAlign = "center";
      ctx.fillText("中央探針 x = 0", probeX, 40);
      ctx.restore();

      ctx.fillStyle = "#0e4f4a"; ctx.font = "850 21px system-ui"; ctx.textAlign = "right";
      ctx.fillText(this.labelForCase(), 946, 33);
      ctx.fillStyle = "#47645f"; ctx.font = "700 18px system-ui";
      ctx.fillText(`時刻：${this.momentLabel()}`, 946, 544);
    }
  }

  class ThreeWaterSurface {
    constructor(host, owner) {
      this.host = host;
      this.owner = owner;
      this.supported = Boolean(host && window.THREE);
      this.lastWidth = 0;
      this.lastHeight = 0;
      this.normalFrame = 0;
      this.markerSignature = "";
      if (!this.supported) return;

      const THREE = window.THREE;
      const size = 60;
      const segments = window.innerWidth < 700 ? 84 : 110;
      this.size = size;
      // 只縮小 3D 水面的視覺高度；pathData 與探針曲線仍使用原本的相對振幅。
      this.heightScale = 0.825;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x001133);
      this.scene.fog = new THREE.FogExp2(0x001133, 0.012);

      this.camera = new THREE.PerspectiveCamera(45, 45 / 28, 0.1, 1000);
      this.camera.position.set(0, 60, 70);
      this.camera.lookAt(0, 0, 0);

      try {
        this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      } catch (error) {
        this.supported = false;
        return;
      }
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.domElement.setAttribute("aria-label", "可旋轉的雙點波源 3D 水面；高度表示瞬時垂直位移");
      host.appendChild(this.renderer.domElement);

      if (THREE.OrbitControls) {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.055;
        this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
        this.controls.minDistance = 48;
        this.controls.maxDistance = 140;
        this.controls.target.set(0, 0, 0);
      }

      const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
      geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
      const material = new THREE.MeshPhysicalMaterial({
        color: 0x0066cc,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        roughness: 0.1,
        metalness: 0.18,
        reflectivity: 0.9,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        vertexColors: true,
        flatShading: false
      });
      this.water = new THREE.Mesh(geometry, material);
      this.water.rotation.x = -Math.PI / 2;
      this.water.receiveShadow = true;
      this.scene.add(this.water);

      const tankGeometry = new THREE.BoxGeometry(size + 2, 5, size + 2);
      const tankMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x9db6c2,
        transparent: true,
        opacity: 0.18,
        roughness: 0.5,
        metalness: 0.8,
        side: THREE.BackSide
      });
      const tank = new THREE.Mesh(tankGeometry, tankMaterial);
      tank.position.y = -2.6;
      this.scene.add(tank);

      const sourceGeometry = new THREE.SphereGeometry(0.82, 20, 20);
      const sourceMaterial = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xff4400, emissiveIntensity: 0.52 });
      this.sourceMeshes = owner.sources.map(() => {
        const sourceMesh = new THREE.Mesh(sourceGeometry, sourceMaterial);
        sourceMesh.castShadow = true;
        this.scene.add(sourceMesh);
        return sourceMesh;
      });

      this.markerGroup = new THREE.Group();
      this.scene.add(this.markerGroup);
      const probeGeometry = new THREE.TorusGeometry(1.25, 0.12, 10, 36);
      const probeMaterial = new THREE.MeshBasicMaterial({ color: 0xffedb5 });
      this.probeRing = new THREE.Mesh(probeGeometry, probeMaterial);
      this.probeRing.rotation.x = Math.PI / 2;
      this.probeRing.visible = false;
      this.scene.add(this.probeRing);

      this.scene.add(new THREE.AmbientLight(0x224466, 0.72));
      const mainLight = new THREE.DirectionalLight(0xffffff, 1.28);
      mainLight.position.set(10, 50, 20);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 1024;
      mainLight.shadow.mapSize.height = 1024;
      mainLight.shadow.camera.left = -40;
      mainLight.shadow.camera.right = 40;
      mainLight.shadow.camera.top = 40;
      mainLight.shadow.camera.bottom = -40;
      this.scene.add(mainLight);
      const pointLight = new THREE.PointLight(0x00d2ff, 0.82, 110);
      pointLight.position.set(-20, 15, -20);
      this.scene.add(pointLight);
    }

    resize() {
      if (!this.supported) return false;
      const width = Math.round(this.host.clientWidth);
      const height = Math.round(this.host.clientHeight);
      if (width < 10 || height < 10) return false;
      if (width !== this.lastWidth || height !== this.lastHeight) {
        this.lastWidth = width;
        this.lastHeight = height;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        if(this.host.id === "water-3d-host") {
          const T=window.THREE, direction=this.camera.position.clone().normalize();
          const right=new T.Vector3(1,0,0).applyQuaternion(this.camera.quaternion);
          const up=new T.Vector3(0,1,0).applyQuaternion(this.camera.quaternion);
          const tangent=Math.tan(this.camera.fov*Math.PI/360);
          let distance=48;
          for(const x of [-30,30])for(const y of [-2.5,2.5])for(const z of [-30,30]){
            const p=new T.Vector3(x,y,z),depth=p.dot(direction);
            distance=Math.max(distance,depth+Math.abs(p.dot(right))/(tangent*this.camera.aspect*.92),depth+Math.abs(p.dot(up))/(tangent*.92));
          }
          this.camera.position.copy(direction.multiplyScalar(distance));
          this.camera.lookAt(0,0,0);
        }
        this.renderer.setSize(width, height, false);
      }
      return true;
    }

    rebuildMarkers() {
      if (!this.supported) return;
      const THREE = window.THREE;
      const signature = this.owner.markers.map((marker) => `${marker.id}:${marker.type}`).join("|");
      if (signature === this.markerSignature) return;
      this.markerSignature = signature;
      while (this.markerGroup.children.length) {
        const child = this.markerGroup.children.pop();
        child.geometry?.dispose();
        child.material?.dispose();
      }
      this.owner.markers.forEach((marker) => {
        const geometry = new THREE.SphereGeometry(0.72, 14, 14);
        const material = new THREE.MeshStandardMaterial({
          color: marker.type === "large" ? 0x6dd4cf : 0xf0ad4e,
          emissive: marker.type === "large" ? 0x164c55 : 0x6d3f08,
          emissiveIntensity: 0.35
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.userData.marker = marker;
        this.markerGroup.add(mesh);
      });
    }

    update() {
      if (!this.supported || !this.resize()) return;
      const position = this.water.geometry.attributes.position;
      const colors = this.water.geometry.attributes.color.array;
      const vertices = position.array;
      const base = [0, 0.267, 0.533];
      const crest = [0.533, 0.8, 1];
      const trough = [0, 0.133, 0.267];
      for (let index = 0; index < position.count; index += 1) {
        const offset = index * 3;
        const nx = vertices[offset] / this.size + 0.5;
        const ny = 0.5 - vertices[offset + 1] / this.size;
        const field = this.owner.pathData(nx, ny).field;
        vertices[offset + 2] = field * this.heightScale;
        const target = field >= 0 ? crest : trough;
        const amount = Math.min(1, Math.abs(field));
        colors[offset] = base[0] + (target[0] - base[0]) * amount;
        colors[offset + 1] = base[1] + (target[1] - base[1]) * amount;
        colors[offset + 2] = base[2] + (target[2] - base[2]) * amount;
      }
      position.needsUpdate = true;
      this.water.geometry.attributes.color.needsUpdate = true;
      this.normalFrame += 1;
      if (this.normalFrame % 2 === 0) this.water.geometry.computeVertexNormals();

      this.sourceMeshes.forEach((mesh, index) => {
        const source = this.owner.sources[index];
        const field = this.owner.pathData(source.x, source.y).field;
        mesh.position.set((source.x - 0.5) * this.size, field * this.heightScale + 0.7, (source.y - 0.5) * this.size);
      });
      this.rebuildMarkers();
      this.markerGroup.children.forEach((mesh) => {
        const marker = mesh.userData.marker;
        const field = this.owner.pathData(marker.x, marker.y).field;
        mesh.position.set((marker.x - 0.5) * this.size, field * this.heightScale + 1.15, (marker.y - 0.5) * this.size);
      });
      if (this.owner.probe) {
        const probe = this.owner.probe;
        const field = this.owner.pathData(probe.x, probe.y).field;
        this.probeRing.position.set((probe.x - 0.5) * this.size, field * this.heightScale + 0.38, (probe.y - 0.5) * this.size);
        this.probeRing.visible = true;
      } else {
        this.probeRing.visible = false;
      }
      this.controls?.update();
      this.renderer.render(this.scene, this.camera);
    }

    capture() {
      if (!this.supported) return null;
      this.update();
      return this.renderer.domElement.toDataURL("image/png");
    }
  }

  class WaterInterferenceSim {
    constructor(canvas, probeCanvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.probeCanvas = probeCanvas;
      this.probeCtx = probeCanvas.getContext("2d");
      this.callbacks = callbacks;
      this.phase = 0;
      this.playing = true;
      this.lastFrame = performance.now();
      this.lastDraw = 0;
      this.lambda = 0.22 / 3;
      this.sources = [{ x: 0.39, y: 0.79 }, { x: 0.61, y: 0.79 }];
      this.probe = null;
      this.markers = [];
      this.captures = [];
      this.showGuides = false;
      this.viewMode = "3d";
      this.threeHost = document.getElementById("water-3d-host");
      this.threeSurface = new ThreeWaterSurface(this.threeHost, this);
      this.offscreen = document.createElement("canvas");
      this.offscreen.width = 300;
      this.offscreen.height = 180;
      this.offCtx = this.offscreen.getContext("2d");
      this.bindPointer();
      this.draw();
      this.drawProbe();
      requestAnimationFrame((time) => this.tick(time));
    }

    pathData(x, y) {
      const r1 = Math.hypot(x - this.sources[0].x, y - this.sources[0].y);
      const r2 = Math.hypot(x - this.sources[1].x, y - this.sources[1].y);
      const k = TAU / this.lambda;
      const wave1=Math.sin(this.phase-k*r1), wave2=Math.sin(this.phase-k*r2);
      const field = wave1 + wave2;
      const envelope = 2 * Math.abs(Math.cos(Math.PI * (r1 - r2) / this.lambda));
      const meanPhase = k * (r1 + r2) / 2;
      return { r1, r2, delta: Math.abs(r1 - r2), field, envelope, meanPhase, wave1, wave2 };
    }

    tick(time) {
      const dt = Math.min(80, time - this.lastFrame);
      this.lastFrame = time;
      if (this.playing) this.phase = (this.phase + dt * 0.0016) % TAU;
      if (time - this.lastDraw > 42) {
        this.draw();
        this.drawProbe();
        this.lastDraw = time;
      }
      requestAnimationFrame((next) => this.tick(next));
    }

    play() {
      this.playing = true;
      this.callbacks.onEvent?.("water_play", { phase: this.phase });
      this.emitUpdate();
    }

    pause() {
      this.playing = false;
      this.callbacks.onEvent?.("water_pause", { phase: this.phase });
      this.emitUpdate();
    }

    step() {
      this.pause();
      this.phase = (this.phase + TAU / 12) % TAU;
      this.draw(); this.drawProbe();
      this.callbacks.onEvent?.("water_phase_step", { phase: this.phase });
      this.emitUpdate();
    }

    setGuides(value) {
      this.showGuides = Boolean(value);
      this.draw();
      this.callbacks.onEvent?.("water_guides_toggled", { visible: this.showGuides });
      this.emitUpdate();
    }

    setViewMode(mode) {
      if (!["3d", "map"].includes(mode)) return;
      this.viewMode = mode;
      this.syncViewVisibility();
      this.draw();
      this.callbacks.onEvent?.("water_view_changed", { view: mode });
      this.emitUpdate();
    }

    bindPointer() {
      this.canvas.addEventListener("pointerdown", (event) => {
        const rect = this.canvas.getBoundingClientRect();
        let x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
        let y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
        this.probe = { x, y };
        const data = this.pathData(x, y);
        this.callbacks.onEvent?.("water_probe_selected", { x, y, envelope: data.envelope, currentDisplacement: data.field });
        this.draw(); this.drawProbe(); this.emitUpdate();
      });
    }

    addMarker(type) {
      if (!this.probe || !["large", "nearZero"].includes(type)) return null;
      const data = this.pathData(this.probe.x, this.probe.y);
      const marker = {
        id: `M${String(this.markers.length + 1).padStart(2, "0")}`,
        type,
        studentLabel: type === "large" ? "振幅較大位置" : "接近不動位置",
        x: Number(this.probe.x.toFixed(4)),
        y: Number(this.probe.y.toFixed(4)),
        relativeAmplitude: Number(data.envelope.toFixed(3)),
        createdAt: nowIso()
      };
      this.markers.push(marker);
      this.callbacks.onEvent?.("water_candidate_marked", marker);
      this.draw(); this.emitUpdate();
      return marker;
    }

    removeMarker(id) {
      this.markers = this.markers.filter((marker) => marker.id !== id);
      this.callbacks.onEvent?.("water_candidate_removed", { id });
      this.draw(); this.emitUpdate();
    }

    capture() {
      const probeData = this.probe ? this.pathData(this.probe.x, this.probe.y) : null;
      const item = {
        id: `WATER-S${String(this.captures.length + 1).padStart(2, "0")}`,
        source: "ideal_two_point_source_water_wave_simulation",
        capturedAt: nowIso(),
        phaseRadians: Number(this.phase.toFixed(4)),
        view: this.viewMode,
        probe: this.probe ? {
          x: Number(this.probe.x.toFixed(4)), y: Number(this.probe.y.toFixed(4)),
          relativeAmplitude: Number(probeData.envelope.toFixed(3)),
          currentDisplacement: Number(probeData.field.toFixed(3))
        } : null,
        markerIds: this.markers.map((marker) => marker.id),
        imagePngDataUrl: this.viewMode === "3d" && this.threeSurface.supported
          ? this.threeSurface.capture()
          : this.canvas.toDataURL("image/png")
      };
      this.captures.push(item);
      this.callbacks.onEvent?.("water_frame_saved", { ...item, imagePngDataUrl: "[embedded PNG]" });
      this.emitUpdate();
      return item;
    }

    emitUpdate() {
      const probeData = this.probe ? this.pathData(this.probe.x, this.probe.y) : null;
      this.callbacks.onUpdate?.({
        phase: this.phase,
        playing: this.playing,
        probe: this.probe ? { ...this.probe, ...probeData } : null,
        markers: [...this.markers], captures: [...this.captures], showGuides: this.showGuides, viewMode: this.viewMode
      });
    }

    restore(data = {}) {
      this.phase = Number.isFinite(data.phase) ? data.phase : 0;
      this.playing = data.playing !== false;
      this.probe = data.probe ? { x: data.probe.x, y: data.probe.y } : null;
      this.markers = Array.isArray(data.markers) ? data.markers : [];
      this.captures = Array.isArray(data.captures) ? data.captures : [];
      this.showGuides = Boolean(data.showGuides);
      this.viewMode = data.viewMode || "3d";
      this.syncViewVisibility();
      this.draw(); this.drawProbe(); this.emitUpdate();
    }

    syncViewVisibility() {
      const useThree = this.viewMode === "3d" && this.threeSurface.supported;
      if (this.threeHost) this.threeHost.hidden = !useThree;
      this.canvas.hidden = useThree;
    }

    colorForField(value) {
      const magnitude = Math.pow(Math.min(1, Math.abs(value)), 0.7);
      const base = [242, 247, 245];
      const target = value >= 0 ? [46, 137, 184] : [207, 93, 76];
      return base.map((channel, index) => Math.round(channel + (target[index] - channel) * magnitude));
    }

    drawField() {
      const W = this.offscreen.width, H = this.offscreen.height;
      const image = this.offCtx.createImageData(W, H);
      for (let py = 0; py < H; py += 1) {
        const y = py / (H - 1);
        for (let px = 0; px < W; px += 1) {
          const x = px / (W - 1);
          const { field } = this.pathData(x, y);
          const [r, g, b] = this.colorForField(field / 2);
          const index = (py * W + px) * 4;
          image.data[index] = r; image.data[index + 1] = g; image.data[index + 2] = b; image.data[index + 3] = 255;
        }
      }
      this.offCtx.putImageData(image, 0, 0);
    }

    drawGuides() {
      if (!this.showGuides) return;
      const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
      ctx.save();
      for (let py = 8; py < 178; py += 3) {
        const y = py / 179;
        for (let px = 8; px < 298; px += 3) {
          const x = px / 299;
          const { envelope } = this.pathData(x, y);
          if (envelope < 0.026) {
            ctx.fillStyle = "rgba(240,166,62,.76)";
            ctx.fillRect(x * W - 1.5, y * H - 1.5, 3, 3);
          } else if (envelope > 1.992) {
            ctx.fillStyle = "rgba(11,88,79,.34)";
            ctx.fillRect(x * W - 1, y * H - 1, 2, 2);
          }
        }
      }
      ctx.fillStyle = "rgba(255,255,255,.92)";
      roundedRect(ctx, 600, 16, 276, 42, 9); ctx.fill();
      ctx.strokeStyle = "#cedbd6"; ctx.stroke();
      ctx.font = "800 14px system-ui"; ctx.textAlign = "left";
      ctx.fillStyle = "#b87916"; ctx.fillText("橘點：振幅極小導引", 616, 42);
      ctx.fillStyle = "#0e4f4a"; ctx.fillText("綠點：振幅極大導引", 755, 42);
      ctx.restore();
    }

    project3d(x, y, field = 0) {
      const W = this.canvas.width, H = this.canvas.height;
      const perspective = 0.48 + 0.52 * y;
      return {
        x: W / 2 + (x - 0.5) * W * 0.94 * perspective,
        y: 70 + y * H * 0.78 - field * 12 * perspective
      };
    }

    colorForSurface(field, y) {
      field /= 2;
      const light = clamp(0.48 + field * 0.34 + (1 - y) * 0.07, 0, 1);
      const crest = [84, 187, 202], base = [19, 82, 105], trough = [28, 52, 78];
      const target = field >= 0 ? crest : trough;
      const amount = field >= 0 ? Math.abs(field) * 0.74 : Math.abs(field) * 0.68;
      const rgb = base.map((channel, i) => Math.round(channel + (target[i] - channel) * amount + light * 8));
      return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    }

    draw3d() {
      const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
      const backdrop = ctx.createLinearGradient(0, 0, 0, H);
      backdrop.addColorStop(0, "#071f2b"); backdrop.addColorStop(0.55, "#0a3040"); backdrop.addColorStop(1, "#0b2530");
      ctx.fillStyle = backdrop; ctx.fillRect(0, 0, W, H);

      const cols = 58, rows = 39;
      for (let row = 0; row < rows - 1; row += 1) {
        const y0 = row / (rows - 1), y1 = (row + 1) / (rows - 1);
        for (let col = 0; col < cols - 1; col += 1) {
          const x0 = col / (cols - 1), x1 = (col + 1) / (cols - 1);
          const f00 = this.pathData(x0, y0).field, f10 = this.pathData(x1, y0).field;
          const f11 = this.pathData(x1, y1).field, f01 = this.pathData(x0, y1).field;
          const p00 = this.project3d(x0, y0, f00), p10 = this.project3d(x1, y0, f10);
          const p11 = this.project3d(x1, y1, f11), p01 = this.project3d(x0, y1, f01);
          const avg = (f00 + f10 + f11 + f01) / 4;
          ctx.beginPath(); ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y); ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y); ctx.closePath();
          ctx.fillStyle = this.colorForSurface(avg, (y0 + y1) / 2); ctx.fill();
          ctx.strokeStyle = `rgba(141,220,225,${0.035 + Math.abs(avg) * 0.055})`; ctx.lineWidth = 0.65; ctx.stroke();
        }
      }

      ctx.save();
      const corners = [this.project3d(0, 0, 0), this.project3d(1, 0, 0), this.project3d(1, 1, 0), this.project3d(0, 1, 0)];
      ctx.beginPath(); ctx.moveTo(corners[0].x, corners[0].y); corners.slice(1).forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath();
      ctx.strokeStyle = "rgba(153,225,226,.46)"; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();

      if (this.showGuides) {
        for (let y = 0.04; y < 0.98; y += 0.032) {
          for (let x = 0.04; x < 0.98; x += 0.025) {
            const data = this.pathData(x, y);
            if (data.envelope < 0.025 || data.envelope > 1.994) {
              const point = this.project3d(x, y, data.field);
              ctx.fillStyle = data.envelope < 0.025 ? "rgba(244,182,74,.84)" : "rgba(148,238,221,.58)";
              ctx.fillRect(point.x - 1.4, point.y - 1.4, 2.8, 2.8);
            }
          }
        }
      }

      this.sources.forEach((source, index) => {
        const data = this.pathData(source.x, source.y);
        const p = this.project3d(source.x, source.y, data.field);
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 5, 13, 8, 0, 0, TAU); ctx.fillStyle = "#e3a44e"; ctx.fill();
        ctx.strokeStyle = "rgba(255,241,203,.9)"; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = "#17363b"; ctx.font = "900 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(`S${index + 1}`, p.x, p.y - 2);
      });

      this.markers.forEach((marker, index) => {
        const data = this.pathData(marker.x, marker.y), p = this.project3d(marker.x, marker.y, data.field);
        ctx.beginPath(); ctx.arc(p.x, p.y - 12, 11, 0, TAU); ctx.fillStyle = marker.type === "large" ? "#6dd4cf" : "#f0ad4e"; ctx.fill();
        ctx.strokeStyle = "white"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#16302d"; ctx.font = "900 10px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(index + 1), p.x, p.y - 8);
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 1); ctx.lineTo(p.x, p.y + 9); ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
      });

      if (this.probe) {
        const data = this.pathData(this.probe.x, this.probe.y), p = this.project3d(this.probe.x, this.probe.y, data.field);
        ctx.save(); ctx.strokeStyle = "#f8e3b1"; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 22, p.y); ctx.lineTo(p.x + 22, p.y); ctx.moveTo(p.x, p.y - 22); ctx.lineTo(p.x, p.y + 22); ctx.stroke(); ctx.restore();
      }

      ctx.fillStyle = "rgba(6,31,42,.82)"; roundedRect(ctx, 18, H - 55, 390, 38, 9); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.stroke();
      ctx.fillStyle = "#d8eeef"; ctx.font = "750 13px system-ui"; ctx.textAlign = "left"; ctx.fillText("3D 水面：高度＝瞬時垂直位移；光影只用來塑形", 32, H - 31);
    }

    drawMap() {
      this.drawField();
      const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.offscreen, 0, 0, W, H);
      ctx.strokeStyle = "rgba(14,79,74,.22)"; ctx.lineWidth = 1;
      for (let i = 1; i < 10; i += 1) { ctx.beginPath(); ctx.moveTo(i * W / 10, 0); ctx.lineTo(i * W / 10, H); ctx.stroke(); }
      for (let i = 1; i < 7; i += 1) { ctx.beginPath(); ctx.moveTo(0, i * H / 7); ctx.lineTo(W, i * H / 7); ctx.stroke(); }
      this.drawGuides();

      this.sources.forEach((source, index) => {
        const x = source.x * W, y = source.y * H;
        ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fillStyle = "#df6b4f"; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 18, 0, TAU); ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "900 13px system-ui"; ctx.textAlign = "center"; ctx.fillText(`S${index + 1}`, x, y + 4);
      });

      this.markers.forEach((marker, index) => {
        const x = marker.x * W, y = marker.y * H;
        ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU);
        ctx.fillStyle = marker.type === "large" ? "rgba(35,112,127,.94)" : "rgba(184,121,22,.94)"; ctx.fill();
        ctx.strokeStyle = "white"; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "white"; ctx.font = "900 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(index + 1), x, y + 4);
      });

      if (this.probe) {
        const x = this.probe.x * W, y = this.probe.y * H;
        ctx.save(); ctx.strokeStyle = "#16302d"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 22); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = "rgba(255,255,255,.9)"; roundedRect(ctx, 16, H - 50, 342, 34, 8); ctx.fill();
      ctx.fillStyle = "#47645f"; ctx.font = "750 13px system-ui"; ctx.textAlign = "left"; ctx.fillText("俯視圖：顏色＝水面瞬時垂直位移（不是光強度）", 28, H - 28);
    }

    draw() {
      this.syncViewVisibility();
      if (this.viewMode === "3d" && this.threeSurface.supported) this.threeSurface.update();
      else if (this.viewMode === "3d") this.draw3d();
      else this.drawMap();
    }

    drawProbe() {
      const ctx = this.probeCtx, W = this.probeCanvas.width, H = this.probeCanvas.height;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#d8e3df"; ctx.lineWidth = 1;
      for (let i = 1; i < 6; i += 1) { ctx.beginPath(); ctx.moveTo(36, i * H / 6); ctx.lineTo(W - 12, i * H / 6); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(36, H / 2); ctx.lineTo(W - 12, H / 2); ctx.strokeStyle = "#8ba59d"; ctx.stroke();
      ctx.fillStyle = "#607a73"; ctx.font = "700 11px system-ui"; ctx.fillText("位移", 7, 17); ctx.fillText("一個週期 →", W - 84, H - 8);
      if (!this.probe) {
        ctx.fillStyle = "#7f928c"; ctx.font = "700 15px system-ui"; ctx.textAlign = "center"; ctx.fillText("請先點選水面位置", W / 2, H / 2 + 5); return;
      }
      const data = this.pathData(this.probe.x, this.probe.y);
      ctx.beginPath();
      for (let i = 0; i <= 180; i += 1) {
        const phi = TAU * i / 180;
        const k=TAU/this.lambda;
        const value = Math.sin(phi-k*data.r1)+Math.sin(phi-k*data.r2);
        const x = 36 + (W - 52) * i / 180;
        const y = H / 2 - value * (H * 0.17);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#27689c"; ctx.lineWidth = 3; ctx.stroke();
      const normalizedPhase = (this.phase % TAU) / TAU;
      const cursorX = 36 + (W - 52) * normalizedPhase;
      ctx.beginPath(); ctx.moveTo(cursorX, 20); ctx.lineTo(cursorX, H - 22); ctx.strokeStyle = "#df6b4f"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#0e4f4a"; ctx.font = "800 12px system-ui"; ctx.textAlign = "left"; ctx.fillText(`相對振幅 ${data.envelope.toFixed(2)}`, 42, 24);
    }
  }

  window.RopeSuperpositionSim = RopeSuperpositionSim;
  window.WaterInterferenceSim = WaterInterferenceSim;
  window.ThreeWaterSurface = ThreeWaterSurface;
})();
