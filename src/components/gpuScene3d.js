import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

function detectSoftwareGl(canvas) {
  try {
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return true
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    const rendererStr = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '' : ''
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(rendererStr))
  } catch {
    return false
  }
}

function createPcbTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')

  ctx.fillStyle = '#0d1526'
  ctx.fillRect(0, 0, 512, 256)

  // Fine copper trace grid
  ctx.strokeStyle = 'rgba(56, 139, 253, 0.22)'
  ctx.lineWidth = 1.5
  for (let y = 18; y < 240; y += 14) {
    ctx.beginPath()
    ctx.moveTo(20, y)
    ctx.lineTo(180 + (y % 40), y)
    ctx.lineTo(205 + (y % 40), y + (y % 2 === 0 ? 10 : -10))
    ctx.lineTo(485, y + (y % 2 === 0 ? 10 : -10))
    ctx.stroke()
  }

  // SMD solder pads & vias
  ctx.fillStyle = 'rgba(217, 179, 108, 0.55)'
  for (let x = 28; x < 490; x += 26) {
    for (let y = 24; y < 236; y += 28) {
      if ((x + y) % 3 === 0) {
        ctx.beginPath()
        ctx.arc(x, y, 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // Die silkscreen outline
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'
  ctx.lineWidth = 2
  ctx.strokeRect(184, 64, 144, 128)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function createBrushedMetalBump() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 2) {
    const v = 112 + ((y * 17) % 36)
    ctx.fillStyle = `rgb(${v},${v},${v})`
    ctx.fillRect(0, y, 256, 1)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return tex
}

function createShadowDiscTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124)
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)')
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)')
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function mountGpuBackgroundScene(container, { dark = true } = {}) {
  if (!container) return { destroy() {}, setTheme() {}, resize() {} }

  // Remove any stale canvas cleanly
  container.innerHTML = ''
  const canvas = document.createElement('canvas')
  canvas.setAttribute('data-testid', 'gpu-3d-canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.width = '100%'
  canvas.style.height = '100%'
  canvas.style.display = 'block'
  container.appendChild(canvas)

  const isSoftwareGl = detectSoftwareGl(canvas)
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch {
    container.setAttribute('data-3d-ready', 'fallback')
    return { destroy() {}, setTheme() {}, resize() {} }
  }

  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.42
  renderer.outputColorSpace = THREE.SRGBColorSpace
  if (!isSoftwareGl) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
  }

  const scene = new THREE.Scene()
  const palette = (isDark) => ({
    bg: isDark ? 0x080d18 : 0xe9eff8,
    fog: isDark ? 0x080d18 : 0xe9eff8,
    shroud: isDark ? 0x1e293b : 0x334155,
    accent: isDark ? 0x60a5fa : 0x2563eb,
  })
  let pal = palette(dark)
  scene.background = new THREE.Color(pal.bg)
  scene.fog = new THREE.FogExp2(pal.fog, 0.032)

  // Studio PBR reflection map via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60)
  camera.position.set(0.35, 1.85, 6.25)
  camera.lookAt(0.35, 0.12, 0)

  // Warm key + cool hemisphere + rim contrast lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15)
  scene.add(hemi)

  const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.85)
  keyLight.position.set(4.5, 6.2, 5.2)
  if (!isSoftwareGl) {
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.bias = -0.0005
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 18
    keyLight.shadow.camera.left = -4
    keyLight.shadow.camera.right = 4
    keyLight.shadow.camera.top = 4
    keyLight.shadow.camera.bottom = -4
  }
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 2.15)
  rimLight.position.set(-5.0, 2.8, -3.2)
  scene.add(rimLight)

  // Track disposables
  const geometries = []
  const materials = []
  const textures = []

  const trackGeo = (g) => {
    geometries.push(g)
    return g
  }
  const trackMat = (m) => {
    materials.push(m)
    return m
  }
  const trackTex = (t) => {
    textures.push(t)
    return t
  }

  const pcbTex = trackTex(createPcbTexture())
  const brushedBump = trackTex(createBrushedMetalBump())
  const shadowTex = trackTex(createShadowDiscTexture())

  // === COMPOSITE 10-PART GPU ASSEMBLY ===
  const gpuRoot = new THREE.Group()
  gpuRoot.position.set(0.92, 0.26, 0)
  gpuRoot.scale.set(1.04, 1.04, 1.04)
  gpuRoot.rotation.set(0.32, -0.48, 0.08)
  scene.add(gpuRoot)

  // 1. Multi-layer PCB substrate (ExtrudeGeometry with beveled edges)
  const pcbShape = new THREE.Shape()
  const w = 4.6
  const h = 1.95
  pcbShape.moveTo(-w / 2, -h / 2)
  pcbShape.lineTo(w / 2 - 0.14, -h / 2)
  pcbShape.lineTo(w / 2, -h / 2 + 0.14)
  pcbShape.lineTo(w / 2, h / 2)
  pcbShape.lineTo(-w / 2, h / 2)
  pcbShape.closePath()

  const pcbGeo = trackGeo(
    new THREE.ExtrudeGeometry(pcbShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  )
  pcbGeo.center()
  const pcbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pcbTex,
      roughness: 0.72,
      metalness: 0.16,
    })
  )
  const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat)
  pcbMesh.castShadow = !isSoftwareGl
  pcbMesh.receiveShadow = !isSoftwareGl
  gpuRoot.add(pcbMesh)

  // 2. Gold PCIe x16 edge connector pins (InstancedMesh)
  const pcieBaseGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.2, 0.09))
  const pcieBaseMesh = new THREE.Mesh(pcieBaseGeo, pcbMat)
  pcieBaseMesh.position.set(-0.75, -h / 2 - 0.08, 0)
  gpuRoot.add(pcieBaseMesh)

  const pinCount = 38
  const pinGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.16, 0.105))
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      metalness: 0.92,
      roughness: 0.2,
    })
  )
  const pinInst = new THREE.InstancedMesh(pinGeo, goldMat, pinCount)
  const dummy = new THREE.Object3D()
  for (let i = 0; i < pinCount; i++) {
    dummy.position.set(-1.62 + i * 0.047, -h / 2 - 0.09, 0)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    pinInst.setMatrixAt(i, dummy.matrix)
  }
  pinInst.instanceMatrix.needsUpdate = true
  gpuRoot.add(pinInst)

  // 3. Central Silicon GPU Die & Copper Interposer
  const interposerGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.86, 0.05))
  const interposerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.35,
    })
  )
  const interposer = new THREE.Mesh(interposerGeo, interposerMat)
  interposer.position.set(-0.2, 0.02, 0.075)
  gpuRoot.add(interposer)

  const dieGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.52, 0.045))
  const dieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.88,
      roughness: 0.12,
    })
  )
  const dieMesh = new THREE.Mesh(dieGeo, dieMat)
  dieMesh.position.set(-0.2, 0.02, 0.11)
  gpuRoot.add(dieMesh)

  // 4. GDDR6 VRAM IC Packages (InstancedMesh of 8)
  const vramGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.26, 0.045))
  const vramMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.55,
      metalness: 0.18,
    })
  )
  const vramPositions = [
    [-0.86, 0.34],
    [-0.86, -0.3],
    [-0.44, 0.68],
    [0.04, 0.68],
    [0.46, 0.34],
    [0.46, -0.3],
    [-0.44, -0.64],
    [0.04, -0.64],
  ]
  const vramInst = new THREE.InstancedMesh(vramGeo, vramMat, vramPositions.length)
  vramPositions.forEach(([vx, vy], idx) => {
    dummy.position.set(vx, vy, 0.075)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    vramInst.setMatrixAt(idx, dummy.matrix)
  })
  vramInst.instanceMatrix.needsUpdate = true
  gpuRoot.add(vramInst)

  // 5. Brushed Aluminum Heatsink Fin Array (InstancedMesh of 32 fins)
  const finCount = 32
  const finGeo = trackGeo(new THREE.BoxGeometry(0.03, 1.56, 0.32))
  const finMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.86,
      roughness: 0.28,
      bumpMap: brushedBump,
      bumpScale: 0.015,
    })
  )
  const finInst = new THREE.InstancedMesh(finGeo, finMat, finCount)
  for (let i = 0; i < finCount; i++) {
    dummy.position.set(-1.9 + i * 0.125, 0.02, 0.28)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, 1, 1)
    dummy.updateMatrix()
    finInst.setMatrixAt(i, dummy.matrix)
  }
  finInst.instanceMatrix.needsUpdate = true
  gpuRoot.add(finInst)

  // 6. Curved Copper Heatpipes (TubeGeometry)
  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97745,
      metalness: 0.9,
      roughness: 0.22,
    })
  )
  const pipeOffsets = [-0.55, -0.18, 0.22, 0.56]
  pipeOffsets.forEach((py, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.05, py * 0.72, 0.28),
      new THREE.Vector3(-0.75, py * 0.45, 0.2),
      new THREE.Vector3(0.4, py * 0.85, 0.32),
      new THREE.Vector3(2.05, py * 0.9, 0.3 + (idx % 2) * 0.05),
    ])
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.042, 10, false))
    const tube = new THREE.Mesh(tubeGeo, copperMat)
    gpuRoot.add(tube)
  })

  // 7. Sculpted Matte Shroud Rails (top & bottom frame around fans)
  const shroudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.shroud,
      roughness: 0.62,
      metalness: 0.28,
    })
  )
  const railGeo = trackGeo(new THREE.BoxGeometry(4.52, 0.24, 0.54))
  const topRail = new THREE.Mesh(railGeo, shroudMat)
  topRail.position.set(0, 0.9, 0.25)
  gpuRoot.add(topRail)

  const bottomRail = new THREE.Mesh(railGeo, shroudMat)
  bottomRail.position.set(0, -0.88, 0.25)
  gpuRoot.add(bottomRail)

  const endCapGeo = trackGeo(new THREE.BoxGeometry(0.24, 2.02, 0.54))
  const rightCap = new THREE.Mesh(endCapGeo, shroudMat)
  rightCap.position.set(2.16, 0.01, 0.25)
  gpuRoot.add(rightCap)

  // 8. Dual Axial Cooling Fans (animated rotor blades + shroud rings)
  const fanRotors = []
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.68, 0.055, 12, 36))
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.09, 20))
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.13, 0.02))
  const fanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.48,
      metalness: 0.32,
    })
  )
  const ringMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.82,
      roughness: 0.28,
    })
  )

  ;[-0.92, 0.96].forEach((fx) => {
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.set(fx, 0.01, 0.49)
    gpuRoot.add(ring)

    const rotor = new THREE.Group()
    rotor.position.set(fx, 0.01, 0.48)

    const hub = new THREE.Mesh(hubGeo, fanMat)
    hub.rotation.x = Math.PI / 2
    rotor.add(hub)

    for (let b = 0; b < 9; b++) {
      const ang = (b / 9) * Math.PI * 2
      const bladeWrap = new THREE.Group()
      bladeWrap.rotation.z = ang
      const blade = new THREE.Mesh(bladeGeo, fanMat)
      blade.position.set(0.38, 0, 0)
      blade.rotation.x = 0.42
      bladeWrap.add(blade)
      rotor.add(bladeWrap)
    }

    gpuRoot.add(rotor)
    fanRotors.push(rotor)
  })

  // 9. Brushed Steel I/O Bracket + 8-pin Power Header
  const ioGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.25, 0.62))
  const ioMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.26,
    })
  )
  const ioBracket = new THREE.Mesh(ioGeo, ioMat)
  ioBracket.position.set(-2.32, -0.04, 0.22)
  gpuRoot.add(ioBracket)

  const pwrGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.2, 0.26))
  const pwrHeader = new THREE.Mesh(pwrGeo, fanMat)
  pwrHeader.position.set(1.55, 0.96, 0.08)
  gpuRoot.add(pwrHeader)

  // 10. Subtle Cobalt Telemetry Spine Accent + Ground Contact Shadow Disc
  const spineGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.045, 0.055))
  const spineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.accent,
      emissive: pal.accent,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.4,
    })
  )
  const spineBar = new THREE.Mesh(spineGeo, spineMat)
  spineBar.position.set(0.15, 0.99, 0.48)
  gpuRoot.add(spineBar)

  const shadowGeo = trackGeo(new THREE.CircleGeometry(3.4, 32))
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: dark ? 0.55 : 0.22,
      depthWrite: false,
    })
  )
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat)
  shadowDisc.rotation.x = -Math.PI / 2
  shadowDisc.position.set(-0.35, -1.65, 0)
  scene.add(shadowDisc)

  // Pre-allocated animation targets (zero heap churn in tick)
  const state = {
    ptrX: 0,
    ptrY: 0,
    rotY: -0.48,
    rotX: 0.32,
    time: 0,
    disposed: false,
    visible: true,
    rafId: 0,
    timeoutId: 0,
    contextLost: false,
  }

  function resize() {
    if (state.disposed) return
    const width = container.clientWidth || 800
    const height = container.clientHeight || 520
    camera.aspect = width / Math.max(1, height)
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
  }

  const ro = new ResizeObserver(() => resize())
  ro.observe(container)
  resize()

  const io = new IntersectionObserver(
    (entries) => {
      state.visible = entries[0]?.isIntersecting ?? true
      if (state.visible && !state.rafId && !state.timeoutId) {
        scheduleNext()
      }
    },
    { threshold: 0.05 }
  )
  io.observe(container)

  if (!isSoftwareGl) {
    renderer.compile(scene, camera)
  }

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
    state.ptrX = Math.max(-1, Math.min(1, nx))
    state.ptrY = Math.max(-1, Math.min(1, ny))
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  function onContextLost(e) {
    e.preventDefault()
    state.contextLost = true
    cancelAnimationFrame(state.rafId)
    clearTimeout(state.timeoutId)
  }
  function onContextRestored() {
    state.contextLost = false
    drawFrame(0.016)
    scheduleNext()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  let lastTs = performance.now()
  function drawFrame(dt) {
    if (state.disposed || state.contextLost) return
    state.time += dt

    const idleYaw = Math.sin(state.time * 0.45) * 0.14
    const targetRotY = -0.48 + idleYaw + state.ptrX * 0.22
    const targetRotX = 0.32 - state.ptrY * 0.12

    state.rotY = THREE.MathUtils.damp(state.rotY, targetRotY, 4.5, dt)
    state.rotX = THREE.MathUtils.damp(state.rotX, targetRotX, 4.5, dt)

    gpuRoot.rotation.y = state.rotY
    gpuRoot.rotation.x = state.rotX
    gpuRoot.position.y = 0.26 + Math.sin(state.time * 1.1) * 0.04

    for (let i = 0; i < fanRotors.length; i++) {
      fanRotors[i].rotation.z -= dt * 3.8
    }

    renderer.render(scene, camera)
  }

  function scheduleNext() {
    if (state.disposed || state.contextLost || reducedMotion || !state.visible) {
      state.rafId = 0
      state.timeoutId = 0
      return
    }
    if (isSoftwareGl) {
      state.timeoutId = window.setTimeout(() => {
        state.timeoutId = 0
        if (state.disposed || !state.visible) return
        const now = performance.now()
        const dt = Math.min(0.1, (now - lastTs) / 1000)
        lastTs = now
        drawFrame(dt)
        scheduleNext()
      }, 240)
    } else {
      state.rafId = window.requestAnimationFrame((now) => {
        state.rafId = 0
        if (state.disposed || !state.visible) return
        const dt = Math.min(0.05, (now - lastTs) / 1000)
        lastTs = now
        drawFrame(dt)
        scheduleNext()
      })
    }
  }

  // Initial synchronous frame
  drawFrame(0.016)
  container.setAttribute('data-3d-ready', isSoftwareGl ? 'software-webgl' : 'webgl')
  scheduleNext()

  function setTheme(isDark) {
    pal = palette(isDark)
    scene.background.setHex(pal.bg)
    scene.fog.color.setHex(pal.fog)
    shroudMat.color.setHex(pal.shroud)
    spineMat.color.setHex(pal.accent)
    spineMat.emissive.setHex(pal.accent)
    shadowMat.opacity = isDark ? 0.55 : 0.22
    if (reducedMotion || isSoftwareGl) {
      renderer.render(scene, camera)
    }
  }

  function destroy() {
    state.disposed = true
    window.cancelAnimationFrame(state.rafId)
    window.clearTimeout(state.timeoutId)
    ro.disconnect()
    io.disconnect()
    window.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('webglcontextrestored', onContextRestored)
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    envTex.dispose()
    pmrem.dispose()
    renderer.dispose()
  }

  return { destroy, setTheme, resize }
}
