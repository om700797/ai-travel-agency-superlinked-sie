"use client";

import { useEffect, useRef } from "react";
import { HERO_HEX } from "@/components/hero3d/palette";

type Props = { onReady?: () => void };

/**
 * Scroll-driven WebGL hero: a turning silver globe with a pink graticule and
 * green route nodes, an orbiting plane and a bus on a route arc. Everything is
 * built from three.js primitives in code — no external models or textures
 * except a generated shadow blob. three.js is imported at runtime only, so it
 * stays out of the first load.
 */
export default function HeroScene({ onReady }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let disposeScene: (() => void) | null = null;

    Promise.all([
      import("three"),
      import("three/addons/environments/RoomEnvironment.js"),
      import("three/addons/geometries/RoundedBoxGeometry.js"),
    ])
      .then(([THREE, roomEnv, roundedBox]) => {
        if (disposed) return;
        disposeScene = build(THREE, roomEnv.RoomEnvironment, roundedBox.RoundedBoxGeometry);
        // build() returns its own teardown bound to the created objects.
        if (!disposed) onReady?.();
      })
      .catch((error: unknown) => {
        // The poster art stays; surface the reason instead of failing silently.
        console.error("hero 3D scene unavailable, using the static poster:", error);
      });

    return () => {
      disposed = true;
      disposeScene?.();
      disposeScene = null;
    };
  }, [onReady]);

  return <div className="cx-stage__canvas" ref={hostRef} aria-hidden="true" />;

  function build(
    THREE: typeof import("three"),
    RoomEnvironment: typeof import("three/addons/environments/RoomEnvironment.js").RoomEnvironment,
    RoundedBoxGeometry: typeof import("three/addons/geometries/RoundedBoxGeometry.js").RoundedBoxGeometry,
  ) {
    const mount = hostRef.current;
    if (!mount) return () => {};

    const compact = window.matchMedia("(max-width: 760px)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.7));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.12, 6.5);

    const geometries: Array<{ dispose: () => void }> = [];
    const materials: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T) => {
      geometries.push(item);
      return item;
    };
    const mat = <T extends { dispose: () => void }>(item: T) => {
      materials.push(item);
      return item;
    };

    /* Lighting: neutral bounce, a white key and a pink rim so the metal and the
       silver read cleanly without a warm cast. */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTarget = pmrem.fromScene(envScene, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.75;
    envScene.dispose?.();
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd6e0, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(3.4, 4.2, 3.6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(HERO_HEX.pinkRim, 0.8);
    rim.position.set(-4, 1.6, -3.2);
    scene.add(rim);

    const pink = mat(new THREE.MeshStandardMaterial({ color: HERO_HEX.pink, metalness: 0.62, roughness: 0.32 }));
    const green = mat(new THREE.MeshStandardMaterial({ color: HERO_HEX.green, metalness: 0.55, roughness: 0.42 }));
    const silverWhite = mat(new THREE.MeshPhysicalMaterial({ color: HERO_HEX.silverWhite, roughness: 0.42, metalness: 0.12, clearcoat: 0.35, clearcoatRoughness: 0.5 }));
    const ink = mat(new THREE.MeshStandardMaterial({ color: HERO_HEX.ink, metalness: 0.45, roughness: 0.48 }));
    const glass = mat(new THREE.MeshPhysicalMaterial({ color: HERO_HEX.glass, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.72 }));

    const root = new THREE.Group();
    root.rotation.x = -0.06;
    scene.add(root);

    /* Layered cards behind the globe: depth without any extra content. */
    const cardGroup = new THREE.Group();
    const cardSpecs = [
      { w: 3.1, h: 2.0, x: -0.5, y: 0.35, z: -1.5, rot: 0.14 },
      { w: 2.5, h: 1.6, x: 0.9, y: -0.55, z: -0.95, rot: -0.1 },
    ];
    for (const spec of cardSpecs) {
      const geo = track(new RoundedBoxGeometry(spec.w, spec.h, 0.045, 3, 0.14));
      const card = new THREE.Mesh(geo, mat(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, roughness: 0.6, metalness: 0.05 })));
      card.position.set(spec.x, spec.y, spec.z);
      card.rotation.z = spec.rot;
      const edges = new THREE.LineSegments(
        track(new THREE.EdgesGeometry(geo)),
        mat(new THREE.LineBasicMaterial({ color: HERO_HEX.pink, transparent: true, opacity: 0.28 })),
      );
      card.add(edges);
      cardGroup.add(card);
    }
    root.add(cardGroup);

    /* Globe */
    const globe = new THREE.Group();
    root.add(globe);
    const globeRadius = 1.24;
    const sphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(globeRadius, compact ? 40 : 64, compact ? 28 : 44)),
      mat(new THREE.MeshPhysicalMaterial({ color: HERO_HEX.globeBody, roughness: 0.46, metalness: 0.06, clearcoat: 0.5, clearcoatRoughness: 0.4, transparent: true, opacity: 0.97 })),
    );
    globe.add(sphere);

    const lineMat = mat(new THREE.LineBasicMaterial({ color: HERO_HEX.silverLine, transparent: true, opacity: 0.45 }));
    const addCircle = (points: import("three").Vector3[]) => {
      const geo = track(new THREE.BufferGeometry().setFromPoints(points));
      globe.add(new THREE.Line(geo, lineMat));
    };
    for (let lat = -60; lat <= 60; lat += 30) {
      const r = Math.cos((lat * Math.PI) / 180) * (globeRadius + 0.004);
      const y = Math.sin((lat * Math.PI) / 180) * (globeRadius + 0.004);
      const pts: import("three").Vector3[] = [];
      for (let i = 0; i <= 72; i += 1) {
        const a = (i / 72) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      addCircle(pts);
    }
    for (let lon = 0; lon < 180; lon += 30) {
      const pts: import("three").Vector3[] = [];
      for (let i = 0; i <= 72; i += 1) {
        const a = (i / 72) * Math.PI * 2;
        const x = Math.cos(a) * (globeRadius + 0.004);
        pts.push(new THREE.Vector3(x, Math.sin(a) * (globeRadius + 0.004), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (lon * Math.PI) / 180));
      }
      addCircle(pts);
    }

    /* Three route arcs with points — abstract paths, no place claims. */
    const routeDefs: Array<[number, number, number, number]> = [
      [-0.6, 0.55, 0.5, -0.2],
      [0.3, -0.5, -0.2, 0.7],
      [0.9, 0.35, -0.85, 0.15],
    ];
    const arcMat = mat(new THREE.LineBasicMaterial({ color: HERO_HEX.pink, transparent: true, opacity: 0.85 }));
    const dotMat = mat(new THREE.MeshBasicMaterial({ color: HERO_HEX.green }));
    for (const [ax, ay, bx, by] of routeDefs) {
      const from = new THREE.Vector3(ax, ay, Math.sqrt(Math.max(0.05, 1 - ax * ax - ay * ay))).normalize().multiplyScalar(globeRadius + 0.02);
      const to = new THREE.Vector3(bx, by, -Math.sqrt(Math.max(0.05, 1 - bx * bx - by * by))).normalize().multiplyScalar(globeRadius + 0.02);
      const mid = from.clone().add(to).multiplyScalar(0.5).normalize().multiplyScalar(globeRadius + 0.42);
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)));
      globe.add(new THREE.Line(geo, arcMat));
      for (const p of [from, to]) {
        const dot = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 12, 10)), dotMat);
        dot.position.copy(p);
        globe.add(dot);
      }
    }

    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(1.62, 0.007, 6, 148)), pink);
    ring.rotation.set(Math.PI / 2.32, 0, 0.22);
    root.add(ring);
    const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.9, 0.003, 6, 148)), mat(new THREE.MeshStandardMaterial({ color: HERO_HEX.silver, metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.6 })));
    ring2.rotation.set(Math.PI / 2.6, 0.3, -0.12);
    root.add(ring2);

    /* Shadow blob under the globe — a generated radial gradient, no asset file. */
    const blobCanvas = document.createElement("canvas");
    blobCanvas.width = 256;
    blobCanvas.height = 256;
    const bctx = blobCanvas.getContext("2d");
    if (bctx) {
      const grad = bctx.createRadialGradient(128, 128, 8, 128, 128, 126);
      grad.addColorStop(0, "rgba(18,19,24,0.18)");
      grad.addColorStop(0.55, "rgba(18,19,24,0.07)");
      grad.addColorStop(1, "rgba(18,19,24,0)");
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, 256, 256);
    }
    const blobTex = new THREE.CanvasTexture(blobCanvas);
    const blob = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.6, 2.4)),
      mat(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })),
    );
    blob.rotation.x = -Math.PI / 2.15;
    blob.position.set(0, -1.5, -0.2);
    root.add(blob);

    /* Plane, from a capsule, extruded wings and a fin. */
    const plane = new THREE.Group();
    const fuselage = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.052, 0.4, 6, 14)), silverWhite);
    fuselage.rotation.x = Math.PI / 2;
    plane.add(fuselage);
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.052, 0.14, 16)), green);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.27;
    plane.add(nose);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.4, -0.11);
    wingShape.lineTo(0.42, -0.04);
    wingShape.lineTo(0.06, 0.1);
    wingShape.closePath();
    const wingGeo = track(new THREE.ExtrudeGeometry(wingShape, { depth: 0.014, bevelEnabled: false }));
    const wingR = new THREE.Mesh(wingGeo, pink);
    wingR.rotation.x = -Math.PI / 2;
    wingR.position.set(0.02, -0.015, 0.02);
    plane.add(wingR);
    const wingL = wingR.clone();
    wingL.scale.x = -1;
    plane.add(wingL);

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(-0.1, 0.16);
    finShape.lineTo(-0.16, 0.16);
    finShape.lineTo(-0.12, 0);
    finShape.closePath();
    const fin = new THREE.Mesh(track(new THREE.ExtrudeGeometry(finShape, { depth: 0.012, bevelEnabled: false })), pink);
    fin.position.set(0, 0.04, -0.15);
    plane.add(fin);

    for (const side of [-1, 1]) {
      const engine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.03, 0.12, 12)), ink);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(0.17 * side, -0.045, 0.02);
      plane.add(engine);
    }
    plane.position.set(1.9, 0.5, 0.4);
    plane.scale.setScalar(compact ? 0.92 : 1);
    root.add(plane);

    /* Bus on a route arc. */
    const bus = new THREE.Group();
    const body = new THREE.Mesh(track(new RoundedBoxGeometry(0.78, 0.34, 0.34, 3, 0.07)), ink);
    bus.add(body);
    const stripe = new THREE.Mesh(track(new RoundedBoxGeometry(0.79, 0.05, 0.345, 2, 0.02)), pink);
    stripe.position.y = 0.02;
    bus.add(stripe);
    const windowGeo = track(new RoundedBoxGeometry(0.56, 0.12, 0.352, 2, 0.03));
    const windows = new THREE.Mesh(windowGeo, glass);
    windows.position.set(0, 0.08, 0);
    bus.add(windows);
    const wheelGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16));
    const wheelMat = mat(new THREE.MeshStandardMaterial({ color: HERO_HEX.inkDeep, roughness: 0.7, metalness: 0.2 }));
    for (const wx of [-0.24, 0.24]) {
      for (const wz of [-0.17, 0.17]) {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, -0.16, wz);
        bus.add(wheel);
      }
    }
    bus.position.set(-0.55, -1.22, 1.05);
    bus.rotation.y = -0.22;
    root.add(bus);

    const routeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.55, -1.4, 1.2),
      new THREE.Vector3(0, -1.62, 1.5),
      new THREE.Vector3(1.55, -1.4, 1.2),
    );
    const routeLine = new THREE.Line(
      track(new THREE.BufferGeometry().setFromPoints(routeCurve.getPoints(40))),
      mat(new THREE.LineDashedMaterial({ color: HERO_HEX.green, transparent: true, opacity: 0.6, dashSize: 0.06, gapSize: 0.075 })),
    );
    routeLine.computeLineDistances();
    root.add(routeLine);

    /* Silver dust for depth. */
    const dustCount = compact ? 90 : 150;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dustPos[i * 3] = (Math.random() - 0.5) * 7.4;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 4.4;
      dustPos[i * 3 + 2] = -1.8 + Math.random() * 3.4;
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      mat(new THREE.PointsMaterial({ color: HERO_HEX.silverLine, size: compact ? 0.028 : 0.022, transparent: true, opacity: 0.5, depthWrite: false })),
    );
    root.add(dust);

    /* Size and frame. */
    const resize = () => {
      const rect = mount.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    /* Scroll progress + pointer tilt. */
    let progress = 0;
    let scrollTarget = 0;
    let scrollRaf = 0;
    const readScroll = () => {
      scrollRaf = 0;
      const rect = mount.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const next = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height * 0.8)));
      scrollTarget = next;
    };
    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(readScroll);
    };
    readScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    let pointerX = 0;
    let pointerY = 0;
    let tiltX = 0;
    let tiltY = 0;
    const onPointer = (event: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    if (finePointer) mount.addEventListener("pointermove", onPointer, { passive: true });

    /* Pause when off screen or hidden. */
    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    });
    io.observe(mount);
    const onVisibility = () => {
      if (!document.hidden) renderer.setAnimationLoop(loop);
      else renderer.setAnimationLoop(null);
    };
    document.addEventListener("visibilitychange", onVisibility);

    const clock = new THREE.Clock();
    let elapsed = 0;

    function frame(dt: number) {
      elapsed += dt;
      progress += (scrollTarget - progress) * Math.min(1, dt * 4);
      tiltX += (pointerX - tiltX) * Math.min(1, dt * 3);
      tiltY += (pointerY - tiltY) * Math.min(1, dt * 3);

      globe.rotation.y = elapsed * 0.085 + progress * 2.2;
      globe.rotation.x = Math.sin(elapsed * 0.22) * 0.045 + tiltY * 0.08;
      root.rotation.y = tiltX * 0.13;
      root.rotation.x = -0.06 + tiltY * 0.05 - progress * 0.08;
      root.position.y = -progress * 0.18;
      camera.position.z = 6.5 - progress * 0.7 + Math.sin(elapsed * 0.3) * 0.03;

      const orbit = elapsed * 0.24;
      plane.position.set(Math.cos(orbit) * 2.05, 0.42 + Math.sin(orbit) * 0.62, Math.sin(orbit) * 0.9 + 0.35);
      plane.rotation.set(0.16, -orbit + Math.PI / 2, Math.sin(orbit) * 0.38);
      plane.rotation.z += 0.16;

      const busT = 0.5 + Math.sin(elapsed * 0.16) * 0.34;
      const busPos = routeCurve.getPoint(busT);
      bus.position.set(busPos.x, busPos.y + Math.abs(Math.sin(elapsed * 2.4)) * 0.008, busPos.z);
      bus.rotation.y = -0.55 + Math.cos(elapsed * 0.16) * 0.22;

      dust.rotation.y = elapsed * 0.02;
      cardGroup.rotation.y = tiltX * 0.05;
      renderer.render(scene, camera);
    }

    function loop() {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!visible) return;
      frame(dt);
    }

    renderer.setAnimationLoop(loop);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("scroll", onScroll);
      if (finePointer) mount.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      io.disconnect();
      ro.disconnect();
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      for (const geo of geometries) geo.dispose();
      for (const material of materials) material.dispose();
      lineMat.dispose();
      dotMat.dispose();
      arcMat.dispose();
      wheelMat.dispose();
      blobTex.dispose();
      envTarget.dispose();
      scene.environment = null;
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
    };
  }
}
