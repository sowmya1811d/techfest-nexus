/* ============================================================
   TECHFEST 2026 — NEXUS
   Three.js r128 (global build) + UnrealBloom
   A scroll-driven flight: hero core -> orbit -> track ring -> portal
   ============================================================ */
(function () {
  "use strict";

  // Friendly fallback if WebGL is unavailable or scripts are blocked
  window.addEventListener("error", function () {
    var l = document.getElementById("loader");
    if (l && !l.classList.contains("gone")) {
      l.innerHTML = '<div class="loader-mark">TECH<span>FEST</span></div>' +
        '<div class="loader-pct" style="max-width:320px;text-align:center;line-height:1.8;text-transform:none;letter-spacing:.04em">' +
        'WebGL or local scripts seem blocked. Try a different browser, enable hardware acceleration, ' +
        'or serve the folder with <b style="color:#38f0ff">python -m http.server</b> and open the localhost link.</div>';
    }
  });

  if (!window.THREE) { throw new Error("THREE not loaded"); }

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var IS_TOUCH = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ---------------- track data (shared 3D <-> HTML) ---------------- */
  var TRACKS = [
    { code: "AI",  name: "Artificial Intelligence", hex: 0x38f0ff, css: "#38f0ff",
      desc: "Teach a machine to see, reason, and create — then make it answer for itself.",
      events: [["Model Mayhem","ML hackathon"],["Prompt Wars","live arena"],["Vision Quest","CV challenge"]] },
    { code: "RO",  name: "Robotics", hex: 0xff3df0, css: "#ff3df0",
      desc: "Give your code a body and watch it move through the real world.",
      events: [["BattleBots","combat ring"],["Line Sprint","track GP"],["Drone Dash","aerial run"]] },
    { code: "W3",  name: "Web3 & Systems", hex: 0x8b5cff, css: "#8b5cff",
      desc: "Build trustless systems that answer to no central authority.",
      events: [["ChainBreak","CTF"],["Contract Clash","solidity duel"],["Node Run","infra sprint"]] },
    { code: "SEC", name: "Cybersecurity", hex: 0x38f0ff, css: "#38f0ff",
      desc: "Find the cracks before someone else does — then close them.",
      events: [["Capture the Flag","48-hour"],["Recon Royale","osint"],["Patch Panic","blue team"]] },
    { code: "XR",  name: "Game & XR", hex: 0xff3df0, css: "#ff3df0",
      desc: "Design worlds people forget aren't real.",
      events: [["Game Jam","48-hour build"],["XR Showcase","demo floor"],["Speedrun Cup","live"]] },
    { code: "DSN", name: "Design & Product", hex: 0x8b5cff, css: "#8b5cff",
      desc: "Make the complex feel obvious. Ship things people love to use.",
      events: [["UX Sprint","design"],["Pitch Perfect","demo day"],["Brand Lab","identity"]] }
  ];

  /* ---------------- canvas textures (no external files) ---------------- */
  function radialTexture(inner) {
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(0.4, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new THREE.Texture(c); t.needsUpdate = true; return t;
  }
  var STAR_TEX = radialTexture("rgba(255,255,255,1)");
  var HALO_TEX = radialTexture("rgba(255,255,255,0.9)");

  /* ---------------- renderer / scene / camera ---------------- */
  var canvas = document.getElementById("scene");
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x05060a, 1);
  if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060a, 0.016);

  var camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 0.4, 10);

  scene.add(new THREE.AmbientLight(0x223355, 0.6));
  var p1 = new THREE.PointLight(0x38f0ff, 1.4, 120); p1.position.set(8, 6, 6); scene.add(p1);
  var p2 = new THREE.PointLight(0xff3df0, 1.2, 120); p2.position.set(-8, -4, 0); scene.add(p2);

  /* ---------------- starfield ---------------- */
  var starGeo = new THREE.BufferGeometry();
  var STAR_N = IS_TOUCH ? 1100 : 1900;
  var sPos = new Float32Array(STAR_N * 3), sCol = new Float32Array(STAR_N * 3);
  var palette = [new THREE.Color(0x38f0ff), new THREE.Color(0x8b5cff), new THREE.Color(0xff3df0), new THREE.Color(0xeaf6ff)];
  for (var i = 0; i < STAR_N; i++) {
    sPos[i*3]   = (Math.random() - 0.5) * 220;
    sPos[i*3+1] = (Math.random() - 0.5) * 160;
    sPos[i*3+2] = 40 - Math.random() * 200;
    var col = palette[(Math.random() * palette.length) | 0];
    sCol[i*3] = col.r; sCol[i*3+1] = col.g; sCol[i*3+2] = col.b;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(sCol, 3));
  var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 1.5, map: STAR_TEX, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  scene.add(stars);

  /* ---------------- neon grid floor ---------------- */
  var grid = new THREE.GridHelper(600, 120, 0x38f0ff, 0x3a2d66);
  grid.material.transparent = true; grid.material.opacity = 0.25;
  grid.position.set(0, -7, -30);
  scene.add(grid);

  /* ---------------- central NEXUS core (the signature) ---------------- */
  var core = new THREE.Group();
  function wire(geo, hex, op) {
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, wireframe: true, transparent: true, opacity: op == null ? 1 : op }));
  }
  var coreOuter = wire(new THREE.IcosahedronGeometry(2.5, 1), 0x38f0ff, 0.9);
  var coreFill  = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1),
                   new THREE.MeshBasicMaterial({ color: 0x0a2a44, transparent: true, opacity: 0.45 }));
  var coreInner = wire(new THREE.IcosahedronGeometry(1.25, 2), 0xff3df0, 0.85);
  core.add(coreFill, coreOuter, coreInner);
  var coreHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, color: 0x38f0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  coreHalo.scale.set(11, 11, 1);
  core.add(coreHalo);
  core.position.set(0, 0, 0);
  scene.add(core);

  /* ---------------- track ring (interactive) ---------------- */
  var RING_Z = -40, RING_R = 7;
  var ring = new THREE.Group();
  var nodeGeos = [
    new THREE.IcosahedronGeometry(1.1, 0),
    new THREE.OctahedronGeometry(1.25, 0),
    new THREE.DodecahedronGeometry(1.1, 0),
    new THREE.TorusGeometry(0.95, 0.34, 12, 26),
    new THREE.TorusKnotGeometry(0.72, 0.26, 90, 14),
    new THREE.BoxGeometry(1.5, 1.5, 1.5)
  ];
  var nodes = [];
  TRACKS.forEach(function (t, i) {
    var a = (i / TRACKS.length) * Math.PI * 2 - Math.PI / 2;
    var g = new THREE.Group();
    var mesh = wire(nodeGeos[i], t.hex, 0.95);
    var fill = new THREE.Mesh(nodeGeos[i], new THREE.MeshBasicMaterial({ color: t.hex, transparent: true, opacity: 0.08 }));
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, color: t.hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(5, 5, 1);
    g.add(fill, mesh, halo);
    g.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R * 0.62, RING_Z + Math.sin(i) * 1.5);
    g.userData = { idx: i, spin: 0.003 + Math.random() * 0.004, base: 1, target: 1, mesh: mesh, halo: halo };
    nodes.push(g); ring.add(g);
  });
  scene.add(ring);

  /* ---------------- register portal ---------------- */
  var portal = new THREE.Group();
  var pRing = wire(new THREE.TorusGeometry(5, 0.22, 16, 90), 0x38f0ff, 0.9);
  var pRing2 = wire(new THREE.TorusGeometry(3.6, 0.14, 14, 80), 0xff3df0, 0.8);
  var pHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, color: 0x8b5cff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pHalo.scale.set(16, 16, 1);
  // swirl particles inside portal
  var swN = 360, swGeo = new THREE.BufferGeometry(), swPos = new Float32Array(swN * 3);
  for (var s = 0; s < swN; s++) {
    var r = Math.random() * 4.4, th = Math.random() * Math.PI * 2;
    swPos[s*3] = Math.cos(th) * r; swPos[s*3+1] = Math.sin(th) * r; swPos[s*3+2] = (Math.random() - 0.5) * 1.2;
  }
  swGeo.setAttribute("position", new THREE.BufferAttribute(swPos, 3));
  var swirl = new THREE.Points(swGeo, new THREE.PointsMaterial({ size: 1.6, map: STAR_TEX, color: 0x9fe8ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  portal.add(pHalo, pRing, pRing2, swirl);
  portal.position.set(0, 0, -70);
  scene.add(portal);

  /* ---------------- bloom composer ---------------- */
  var composer, useBloom = true;
  try {
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    var bloom = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.15, 0.55, 0.0);
    bloom.strength = IS_TOUCH ? 0.9 : 1.15;
    composer.addPass(bloom);
  } catch (e) { useBloom = false; }

  /* ---------------- scroll camera path ---------------- */
  var KF = [
    { p: 0.00, x: 0.0,  y: 0.5, z: 10,  lz: -6  },
    { p: 0.20, x: 2.3,  y: 0.9, z: 2.4, lz: -10 },
    { p: 0.42, x: -1.6, y: 0.4, z: -7,  lz: -32 },
    { p: 0.66, x: 0.0,  y: 0.2, z: -31, lz: -44 },
    { p: 0.84, x: 0.0,  y: 0.3, z: -52, lz: -70 },
    { p: 1.00, x: 0.0,  y: 0.0, z: -63, lz: -72 }
  ];
  function smooth(t) { return t * t * (3 - 2 * t); }
  function pathAt(p) {
    var a = KF[0], b = KF[KF.length - 1];
    for (var k = 0; k < KF.length - 1; k++) { if (p >= KF[k].p && p <= KF[k+1].p) { a = KF[k]; b = KF[k+1]; break; } }
    var span = (b.p - a.p) || 1, t = smooth((p - a.p) / span);
    return {
      x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t, lz: a.lz + (b.lz - a.lz) * t
    };
  }

  var scrollP = 0, targetP = 0;
  function readScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    targetP = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  window.addEventListener("scroll", readScroll, { passive: true });
  readScroll();

  /* ---------------- pointer + raycaster ---------------- */
  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(-2, -2);
  var hovered = -1;
  var label = document.createElement("div");
  label.style.cssText = "position:fixed;z-index:7;pointer-events:none;font-family:var(--mono,monospace);font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;padding:6px 12px;border:1px solid rgba(120,180,255,.4);background:rgba(8,12,26,.8);color:#eaf6ff;border-radius:2px;transform:translate(-50%,-150%);opacity:0;transition:opacity .2s;white-space:nowrap";
  document.body.appendChild(label);

  function setNDC(e) {
    var t = (e.touches && e.touches[0]) || e;
    ndc.x = (t.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(t.clientY / window.innerHeight) * 2 + 1;
  }
  function pickNode() {
    ray.setFromCamera(ndc, camera);
    var hits = ray.intersectObjects(nodes, true);
    if (hits.length) { var o = hits[0].object; while (o && o.userData.idx === undefined) o = o.parent; return o ? o.userData.idx : -1; }
    return -1;
  }
  window.addEventListener("pointermove", function (e) {
    setNDC(e);
    var idx = pickNode();
    hovered = idx;
    document.body.style.cursor = idx >= 0 ? "pointer" : "";
    if (idx >= 0) {
      label.textContent = TRACKS[idx].code + " · " + TRACKS[idx].name;
      label.style.left = e.clientX + "px"; label.style.top = e.clientY + "px"; label.style.opacity = "1";
    } else label.style.opacity = "0";
  });
  window.addEventListener("pointerdown", function (e) {
    setNDC(e);
    var idx = pickNode();
    if (idx >= 0) openModal(idx);
  });

  /* ---------------- modal ---------------- */
  var mb = document.getElementById("modalBack");
  function openModal(i) {
    var t = TRACKS[i];
    document.getElementById("modalCode").textContent = t.code;
    document.getElementById("modalCode").style.color = t.css;
    document.getElementById("modalTitle").textContent = t.name;
    document.getElementById("modalDesc").textContent = t.desc;
    var ev = document.getElementById("modalEvents"); ev.innerHTML = "";
    t.events.forEach(function (e) {
      var row = document.createElement("div"); row.className = "ev";
      row.innerHTML = "<span>" + e[0] + "</span><span>" + e[1] + "</span>";
      ev.appendChild(row);
    });
    mb.classList.add("open");
  }
  function closeModal() { mb.classList.remove("open"); }
  document.getElementById("modalClose").addEventListener("click", closeModal);
  mb.addEventListener("click", function (e) { if (e.target === mb) closeModal(); });
  window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  /* ---------------- HTML: track cards ---------------- */
  var grid$ = document.getElementById("trackGrid");
  TRACKS.forEach(function (t, i) {
    var b = document.createElement("button");
    b.className = "track-card reveal";
    b.innerHTML =
      '<span class="code" style="color:' + t.css + '">' + t.code + ' // 0' + (i + 1) + '</span>' +
      '<span class="tname">' + t.name + '</span>' +
      '<span class="tdesc">' + t.desc + '</span>' +
      '<span class="more">Open events →</span>';
    b.addEventListener("click", function () { openModal(i); });
    b.addEventListener("mouseenter", function () { hovered = i; });
    b.addEventListener("mouseleave", function () { hovered = -1; });
    grid$.appendChild(b);
  });

  /* ---------------- reveals ---------------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------------- side dots ---------------- */
  var SECTIONS = ["hero", "about", "tracks", "schedule", "register"];
  var dots$ = document.getElementById("dots");
  SECTIONS.forEach(function (id, i) {
    var b = document.createElement("button");
    b.setAttribute("aria-label", id);
    b.addEventListener("click", function () { document.getElementById(id).scrollIntoView({ behavior: "smooth" }); });
    dots$.appendChild(b);
  });
  function updateDots() {
    var mid = window.scrollY + window.innerHeight / 2, best = 0, bd = 1e9;
    SECTIONS.forEach(function (id, i) {
      var el = document.getElementById(id); if (!el) return;
      var c = el.offsetTop + el.offsetHeight / 2, d = Math.abs(c - mid);
      if (d < bd) { bd = d; best = i; }
    });
    dots$.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-current", i === best ? "true" : "false"); });
  }
  window.addEventListener("scroll", updateDots, { passive: true });

  /* ---------------- countdown ---------------- */
  var TARGET = new Date("2026-03-13T09:00:00").getTime();
  var cd$ = document.getElementById("countdown");
  function buildCD() {
    cd$.innerHTML = ["DAYS","HRS","MIN","SEC"].map(function (l) {
      return '<div class="cd-unit"><div class="cd-num" data-l="' + l + '">00</div><div class="cd-lbl">' + l + '</div></div>';
    }).join("");
  }
  function tickCD() {
    var d = Math.max(0, TARGET - Date.now()), s = Math.floor(d / 1000);
    var days = Math.floor(s / 86400), hrs = Math.floor((s % 86400) / 3600), min = Math.floor((s % 3600) / 60), sec = s % 60;
    var vals = { DAYS: days, HRS: hrs, MIN: min, SEC: sec };
    cd$.querySelectorAll(".cd-num").forEach(function (n) {
      n.textContent = String(vals[n.getAttribute("data-l")]).padStart(2, "0");
    });
  }
  buildCD(); tickCD(); setInterval(tickCD, 1000);

  /* ---------------- register toast ---------------- */
  var toast = document.createElement("div");
  toast.style.cssText = "position:fixed;left:50%;bottom:36px;transform:translateX(-50%) translateY(20px);z-index:30;font-family:var(--mono,monospace);font-size:.74rem;letter-spacing:.12em;padding:14px 22px;border:1px solid #38f0ff;background:rgba(8,12,26,.92);color:#38f0ff;border-radius:2px;opacity:0;transition:all .4s;box-shadow:0 0 24px rgba(56,240,255,.35)";
  document.body.appendChild(toast);
  var toastT;
  function showToast(msg) {
    toast.textContent = msg;
    toast.style.opacity = "1"; toast.style.transform = "translateX(-50%) translateY(0)";
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.style.opacity = "0"; toast.style.transform = "translateX(-50%) translateY(20px)"; }, 2600);
  }
  ["regBtn"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", function (e) { e.preventDefault(); showToast("✓ Passes drop soon — registration opens March 1"); });
  });

  /* ---------------- mouse parallax ---------------- */
  var mx = 0, my = 0, pmx = 0, pmy = 0;
  if (!IS_TOUCH) {
    window.addEventListener("mousemove", function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  /* ---------------- resize ---------------- */
  function onResize() {
    var w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) composer.setSize(w, h);
  }
  window.addEventListener("resize", onResize);

  /* ---------------- animation loop ---------------- */
  var clock = new THREE.Clock(), running = true;
  document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) animate(); });

  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05), tt = clock.elapsedTime;

    // ease scroll
    scrollP += (targetP - scrollP) * 0.07;
    var pos = pathAt(scrollP);

    // parallax ease
    pmx += (mx - pmx) * 0.05; pmy += (my - pmy) * 0.05;

    camera.position.x = pos.x + pmx * 1.6;
    camera.position.y = pos.y - pmy * 1.0;
    camera.position.z = pos.z;
    camera.lookAt(pmx * 1.2, -pmy * 0.8, pos.lz);

    // core life
    var rs = REDUCED ? 0.15 : 1;
    core.rotation.y += dt * 0.25 * rs;
    coreOuter.rotation.x += dt * 0.18 * rs;
    coreInner.rotation.y -= dt * 0.5 * rs;
    coreInner.rotation.z += dt * 0.3 * rs;
    var breathe = 1 + Math.sin(tt * 1.4) * 0.05;
    core.scale.setScalar(breathe);
    coreHalo.material.opacity = 0.5 + Math.sin(tt * 1.4) * 0.18;
    // shift core hue between cyan/violet as you scroll past it
    var mixC = Math.min(1, scrollP / 0.4);
    coreOuter.material.color.setHex(mixC > 0.5 ? 0x8b5cff : 0x38f0ff);

    // track nodes
    nodes.forEach(function (n, i) {
      n.rotation.x += n.userData.spin * rs;
      n.rotation.y += n.userData.spin * 1.3 * rs;
      n.userData.target = (hovered === i) ? 1.4 : 1;
      n.userData.base += (n.userData.target - n.userData.base) * 0.12;
      n.scale.setScalar(n.userData.base);
      n.userData.halo.material.opacity = hovered === i ? 0.95 : 0.5;
    });
    ring.rotation.z += dt * 0.04 * rs;

    // portal
    portal.rotation.z += dt * 0.12 * rs;
    pRing2.rotation.z -= dt * 0.3 * rs;
    swirl.rotation.z -= dt * 0.4 * rs;

    // drift starfield gently
    stars.rotation.y += dt * 0.006;

    if (useBloom && composer) composer.render(); else renderer.render(scene, camera);
    updateLabel();
  }

  // keep hover label glued to hovered node when mouse still
  function updateLabel() {
    if (hovered < 0 || !nodes[hovered]) return;
    var v = nodes[hovered].position.clone().project(camera);
    if (v.z > 1) { label.style.opacity = "0"; return; }
  }

  /* ---------------- boot / loader ---------------- */
  var loader = document.getElementById("loader");
  var fill = document.getElementById("loaderFill");
  var pct = document.getElementById("loaderPct");
  var prog = 0;
  var bootTimer = setInterval(function () {
    prog = Math.min(100, prog + Math.random() * 18 + 6);
    fill.style.width = prog + "%";
    pct.textContent = "INITIALISING NEXUS · " + Math.floor(prog) + "%";
    if (prog >= 100) {
      clearInterval(bootTimer);
      setTimeout(function () { loader.classList.add("gone"); }, 280);
    }
  }, 130);

  onResize();
  updateDots();
  animate();
})();
