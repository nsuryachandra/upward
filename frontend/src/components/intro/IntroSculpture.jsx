import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';

/**
 * Procedural Three.js WebGL Studio Sculpture ("The Art of Progress")
 * Three interlocking chamfered forms rise directly from a machined ceramic datum disc,
 * lit with a fast 4-light studio PBR rig + soft contact shadows (no heavy PMREM stall).
 */
const IntroSculpture = forwardRef(function IntroSculpture({ reducedMotion = false }, ref) {
  const mountRef = useRef(null);
  const sceneControlRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useImperativeHandle(ref, () => ({
    setScrollProgress(p) {
      const ctrl = sceneControlRef.current;
      if (!ctrl || reducedMotion) return;
      ctrl.scrollTarget = p;
    },
    playExit() {
      const ctrl = sceneControlRef.current;
      if (!ctrl || reducedMotion) return;
      ctrl.isExiting = true;

      const tl = gsap.timeline();
      tl.to(
        ctrl.camera.position,
        {
          y: ctrl.baseCamPos.y + 2.0,
          z: ctrl.baseCamPos.z - 1.4,
          duration: 0.65,
          ease: 'power3.inOut',
        },
        0
      );
      tl.to(
        ctrl.sculptureGroup.position,
        {
          y: 2.2,
          duration: 0.65,
          ease: 'power3.in',
        },
        0
      );
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let scene;
    let camera;
    let rafId = null;
    let ctxGsap = null;
    const disposables = [];

    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isNarrow = width < 1024;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    // Framing: upper-right studio showcase on desktop; upper-center above copy on mobile
    const baseCamPos = isNarrow
      ? { x: 0.15, y: 1.45, z: 9.1 }
      : { x: -1.15, y: 1.45, z: 6.45 };
    const lookTarget = isNarrow
      ? new THREE.Vector3(0, -0.82, 0)
      : new THREE.Vector3(-0.92, 0.18, 0);

    camera.position.set(
      reducedMotion ? baseCamPos.x : baseCamPos.x + 1.1,
      reducedMotion ? baseCamPos.y : baseCamPos.y - 0.65,
      reducedMotion ? baseCamPos.z : baseCamPos.z + 1.0
    );
    camera.lookAt(lookTarget);

    // Fast, crisp 4-light Studio PBR Rig (zero shader-compile freeze)
    const hemiLight = new THREE.HemisphereLight('#ffffff', '#d8dce6', 1.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff9f4', 2.45);
    keyLight.position.set(4.5, 7.5, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const copperRim = new THREE.DirectionalLight('#60a5fa', 1.95);
    copperRim.position.set(-4.5, 3.2, -3.5);
    scene.add(copperRim);

    const fillLight = new THREE.DirectionalLight('#eff6ff', 1.1);
    fillLight.position.set(-3.2, 2.0, 4.2);
    scene.add(fillLight);

    // Soft shadow-catching studio floor directly beneath plinth
    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(24, 24)),
      track(new THREE.ShadowMaterial({ opacity: 0.14 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    floor.receiveShadow = true;
    scene.add(floor);

    // Master sculpture group
    const sculptureGroup = new THREE.Group();
    sculptureGroup.rotation.y = -0.34;
    scene.add(sculptureGroup);

    // Architectural Materials (Royal Cobalt + Satin Porcelain + Obsidian Titanium)
    const copperMat = track(
      new THREE.MeshStandardMaterial({
        color: '#1d4ed8',
        metalness: 0.72,
        roughness: 0.22,
      })
    );
    const copperBrightMat = track(
      new THREE.MeshStandardMaterial({
        color: '#60a5fa',
        metalness: 0.78,
        roughness: 0.16,
      })
    );
    const ceramicMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        metalness: 0.05,
        roughness: 0.28,
      })
    );
    const obsidianMat = track(
      new THREE.MeshStandardMaterial({
        color: '#0b0f19',
        metalness: 0.62,
        roughness: 0.24,
      })
    );
    const ringDarkMat = track(
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.5,
        roughness: 0.32,
        transparent: true,
        opacity: 0.52,
      })
    );

    const PLINTH_SURFACE_Y = -1.19;

    // 1. Machined Circular Base Datum Disc + Copper Calibration Rim
    const baseDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.75, 1.82, 0.06, 64)),
      ceramicMat
    );
    baseDisc.position.set(0, -1.22, 0);
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    sculptureGroup.add(baseDisc);

    const baseRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.83, 0.015, 14, 96)),
      copperBrightMat
    );
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.y = PLINTH_SURFACE_Y;
    sculptureGroup.add(baseRim);

    // Helper: Pivot anchored cleanly AT PLINTH_SURFACE_Y so scale.y rises upward from disc surface!
    const makeAnchoredPivot = () => {
      const g = new THREE.Group();
      g.position.y = PLINTH_SURFACE_Y;
      sculptureGroup.add(g);
      return g;
    };

    // 2. Sculptural Form 01 — Brushed Copper Stepped L-Arch (local y relative to PLINTH_SURFACE_Y)
    const form01Pivot = makeAnchoredPivot();
    const f1Vert = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.46, 1.16, 0.46, 4, 0.045)),
      copperMat
    );
    f1Vert.position.set(-0.82, 0.58, 0.32);
    f1Vert.castShadow = true;
    f1Vert.receiveShadow = true;
    form01Pivot.add(f1Vert);

    const f1Arm = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.76, 0.22, 0.44, 4, 0.04)),
      copperMat
    );
    f1Arm.position.set(-0.56, 1.05, 0.32);
    f1Arm.castShadow = true;
    f1Arm.receiveShadow = true;
    form01Pivot.add(f1Arm);

    // 3. Sculptural Form 02 — Alabaster Ceramic Stepped Wing
    const form02Pivot = makeAnchoredPivot();
    const form02Float = new THREE.Group();
    form02Pivot.add(form02Float);

    const f2Vert = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.5, 1.9, 0.5, 4, 0.05)),
      ceramicMat
    );
    f2Vert.position.set(-0.08, 0.95, -0.05);
    f2Vert.castShadow = true;
    f2Vert.receiveShadow = true;
    form02Float.add(f2Vert);

    const f2Arm = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.92, 0.24, 0.48, 4, 0.042)),
      ceramicMat
    );
    f2Arm.position.set(0.24, 1.78, -0.05);
    f2Arm.castShadow = true;
    f2Arm.receiveShadow = true;
    form02Float.add(f2Arm);

    const f2Trim = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.52, 0.045, 0.52, 3, 0.01)),
      obsidianMat
    );
    f2Trim.position.set(-0.08, 1.48, -0.05);
    form02Float.add(f2Trim);

    // 4. Sculptural Form 03 — Tall Obsidian Titanium Monolith + Copper Crest Blade
    const form03Pivot = makeAnchoredPivot();
    const f3Body = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.56, 2.7, 0.56, 4, 0.055)),
      obsidianMat
    );
    f3Body.position.set(0.74, 1.35, -0.4);
    f3Body.castShadow = true;
    f3Body.receiveShadow = true;
    form03Pivot.add(f3Body);

    const f3Cap = new THREE.Mesh(
      track(new RoundedBoxGeometry(0.6, 0.085, 0.6, 4, 0.02)),
      copperBrightMat
    );
    f3Cap.position.set(0.74, 2.55, -0.4);
    f3Cap.castShadow = true;
    form03Pivot.add(f3Cap);

    // 5. Tilted Architectural Orbital Calibration Rings
    const gyroRing1 = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.55, 0.012, 12, 96)),
      copperBrightMat
    );
    gyroRing1.position.set(0.05, 0.28, 0);
    gyroRing1.rotation.set(1.18, 0.34, 0.2);
    sculptureGroup.add(gyroRing1);

    const gyroRing2 = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.92, 0.008, 10, 100)),
      ringDarkMat
    );
    gyroRing2.position.set(0.05, 0.18, 0);
    gyroRing2.rotation.set(1.38, -0.42, -0.15);
    sculptureGroup.add(gyroRing2);

    const ctrl = {
      camera,
      baseCamPos,
      sculptureGroup,
      scrollTarget: 0,
      scrollCurrent: 0,
      pointerX: 0,
      pointerY: 0,
      smoothPtrX: 0,
      smoothPtrY: 0,
      isExiting: false,
      baseRotY: -0.34,
    };
    sceneControlRef.current = ctrl;

    // GSAP Master 3D Entrance Timeline (rises cleanly upward from disc surface, zero under-disc poke!)
    if (!reducedMotion) {
      form01Pivot.scale.y = 0.001;
      form02Pivot.scale.y = 0.001;
      form03Pivot.scale.y = 0.001;
      baseDisc.scale.set(0.15, 1, 0.15);
      baseRim.scale.set(0.15, 0.15, 0.15);
      gyroRing1.scale.set(0.01, 0.01, 0.01);
      gyroRing2.scale.set(0.01, 0.01, 0.01);

      ctxGsap = gsap.context(() => {
        const tl = gsap.timeline();
        tl.to(
          camera.position,
          {
            x: baseCamPos.x,
            y: baseCamPos.y,
            z: baseCamPos.z,
            duration: 1.75,
            ease: 'power3.out',
          },
          0
        );
        tl.to(baseDisc.scale, { x: 1, z: 1, duration: 0.75, ease: 'expo.out' }, 0.02);
        tl.to(baseRim.scale, { x: 1, y: 1, z: 1, duration: 0.85, ease: 'expo.out' }, 0.08);
        tl.to(form01Pivot.scale, { y: 1, duration: 0.95, ease: 'power4.out' }, 0.22);
        tl.to(form02Pivot.scale, { y: 1, duration: 1.05, ease: 'power4.out' }, 0.38);
        tl.to(form03Pivot.scale, { y: 1, duration: 1.15, ease: 'power4.out' }, 0.54);
        tl.to(gyroRing1.scale, { x: 1, y: 1, z: 1, duration: 1.0, ease: 'expo.out' }, 0.65);
        tl.to(gyroRing2.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'expo.out' }, 0.76);
      });
    }

    const onPointerMove = (e) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      ctrl.pointerX = e.clientX / window.innerWidth - 0.5;
      ctrl.pointerY = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const renderLoop = () => {
      rafId = requestAnimationFrame(renderLoop);
      const elapsed = clock.getElapsedTime();

      if (!reducedMotion) {
        gyroRing1.rotation.z = 0.2 + elapsed * 0.16;
        gyroRing2.rotation.z = -0.15 - elapsed * 0.11;

        if (!ctrl.isExiting) {
          ctrl.smoothPtrX += (ctrl.pointerX - ctrl.smoothPtrX) * 0.06;
          ctrl.smoothPtrY += (ctrl.pointerY - ctrl.smoothPtrY) * 0.06;
          ctrl.scrollCurrent += (ctrl.scrollTarget - ctrl.scrollCurrent) * 0.12;

          sculptureGroup.rotation.y =
            ctrl.baseRotY + ctrl.smoothPtrX * 0.32 + ctrl.scrollCurrent * 0.25;
          sculptureGroup.rotation.x = ctrl.smoothPtrY * 0.12;
          sculptureGroup.position.y = ctrl.scrollCurrent * 0.55;

          form02Float.position.y = Math.sin(elapsed * 1.4) * 0.022;
        }
      }

      camera.lookAt(lookTarget);
      renderer.render(scene, camera);
    };
    renderLoop();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (ctxGsap) ctxGsap.revert();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      disposables.forEach((item) => {
        if (item && typeof item.dispose === 'function') item.dispose();
      });
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [reducedMotion]);

  if (webglUnavailable) {
    return (
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-30"
        aria-hidden="true"
      >
        <div className="w-72 h-72 rounded-full border border-[var(--ui-accent)]/30" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    />
  );
});

export default IntroSculpture;
