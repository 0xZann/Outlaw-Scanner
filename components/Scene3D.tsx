"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Full-site WebGL scene: the Outlaw mark as a machined, extruded object floating over a
 * field of hexagonal "token" shards and a receding grid. The camera follows the pointer and
 * the page scroll. Home gets the hero framing; other pages get a quieter, off-centre framing.
 */

// Mark geometry in logo units (64x64, y down) → scene units.
const RING: [number, number][] = [
  [54.517, 25], [54.517, 45], [32, 58], [9.483, 45], [9.483, 19], [32, 6], [49.321, 16],
  [39.794, 21.5], [32, 17], [19.01, 24.5], [19.01, 39.5], [32, 47], [44.99, 39.5], [44.99, 30.5],
];
const hex = (cx: number, cy: number, r: number): [number, number][] =>
  Array.from({ length: 6 }, (_, k) => [cx + r * Math.cos(((-90 + 60 * k) * Math.PI) / 180), cy + r * Math.sin(((-90 + 60 * k) * Math.PI) / 180)]);

type Framing = { x: number; y: number; z: number; scale: number; dim: number };
const HERO: Framing = { x: 2.7, y: 0.25, z: 0, scale: 1, dim: 1 };
const HERO_MOBILE: Framing = { x: 0.5, y: 3.4, z: -5, scale: 0.7, dim: 0.7 };
const AMBIENT: Framing = { x: 7.2, y: -2.2, z: -7, scale: 0.9, dim: 0.45 };
const AMBIENT_MOBILE: Framing = { x: 2.6, y: -4.6, z: -9, scale: 0.8, dim: 0.35 };

export default function Scene3D() {
  const host = useRef<HTMLDivElement>(null);
  const path = usePathname() || "/";
  const framingRef = useRef<{ home: boolean }>({ home: path === "/" });
  framingRef.current.home = path === "/";

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;

      // Phones and weak machines get a lighter scene: lower resolution, no MSAA, fewer shards, 30 fps.
      const nav = navigator as Navigator & { deviceMemory?: number };
      const low = window.innerWidth < 900 || (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        el.classList.add("no-webgl");
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 0.95;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x030705, 9, 30);
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
      camera.position.set(0, 0, 11);

      // ---- the mark ----
      const S = 1 / 16; // 64 logo units → 4 scene units
      const toV = ([x, y]: [number, number]) => new THREE.Vector2((x - 32) * S, -(y - 32) * S);
      const ringShape = new THREE.Shape(RING.map(toV));
      const coreShape = new THREE.Shape(hex(32, 32, 6.5).map(toV));
      const shardShape = new THREE.Shape(hex(57.2, 14.4, 4.8).map(toV));
      const ext = (depth: number, bevel: number) => ({ depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: low ? 2 : 4, curveSegments: 1 });

      const ringMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.72, metalness: 0.05, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.3 });
      const coreMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4, metalness: 0.1, roughness: 0.18, clearcoat: 1 });
      const shardMat = new THREE.MeshPhysicalMaterial({ color: 0x39ff88, emissive: 0x39ff88, emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.3 });

      const ringGeo = new THREE.ExtrudeGeometry(ringShape, ext(0.55, 0.06));
      ringGeo.translate(0, 0, -0.275);
      const coreGeo = new THREE.ExtrudeGeometry(coreShape, ext(0.7, 0.05));
      coreGeo.translate(0, 0, -0.35);
      const shardGeo = new THREE.ExtrudeGeometry(shardShape, ext(0.4, 0.04));
      shardGeo.computeBoundingBox();
      const sc = new THREE.Vector3();
      shardGeo.boundingBox!.getCenter(sc);
      shardGeo.translate(-sc.x, -sc.y, -sc.z);

      const mark = new THREE.Group();
      const ring = new THREE.Mesh(ringGeo, ringMat);
      const core = new THREE.Mesh(coreGeo, coreMat);
      const shard = new THREE.Mesh(shardGeo, shardMat);
      shard.position.set(sc.x, sc.y, 0);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(ringGeo, 30), new THREE.LineBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.5 }));
      mark.add(ring, core, shard, edges);
      scene.add(mark);

      // ---- token shards field ----
      const COUNT = low ? 45 : 140;
      const prism = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 6);
      prism.rotateX(Math.PI / 2);
      const fieldMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0.9 });
      const field = new THREE.InstancedMesh(prism, fieldMat, COUNT);
      const seeds = Array.from({ length: COUNT }, () => ({
        x: (Math.random() - 0.5) * 40, y: (Math.random() - 0.5) * 22, z: -4 - Math.random() * 18,
        s: 0.35 + Math.random() * 1.1, r: Math.random() * Math.PI * 2, v: 0.1 + Math.random() * 0.35, w: (Math.random() - 0.5) * 0.8,
      }));
      const tint = new THREE.Color();
      seeds.forEach((_, i) => {
        const roll = Math.random();
        tint.set(roll < 0.06 ? 0xf5a524 : roll < 0.1 ? 0xef4444 : roll < 0.55 ? 0x1fd672 : 0x9de6bb);
        field.setColorAt(i, tint);
      });
      scene.add(field);

      // ---- grid floor ----
      const grid = new THREE.GridHelper(80, 80, 0x13c05f, 0x10261a);
      grid.position.y = -3.2;
      (grid.material as import("three").Material).transparent = true;
      (grid.material as import("three").Material).opacity = 0.55;
      scene.add(grid);

      // ---- light ----
      scene.add(new THREE.AmbientLight(0x6cc993, 0.35));
      const key = new THREE.DirectionalLight(0xffffff, 1.1);
      key.position.set(-4, 6, 8);
      const rim = new THREE.PointLight(0x1fd672, 28, 30);
      rim.position.set(5, -2, -3);
      const warm = new THREE.PointLight(0x39ff88, 6, 20);
      warm.position.set(-6, -3, 4);
      scene.add(key, rim, warm);

      // ---- interaction ----
      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      // Size to the host (100lvh), and ignore the height jitter of mobile address bars showing and hiding.
      let sizeW = 0, sizeH = 0;
      const resize = () => {
        const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
        if (w === sizeW && Math.abs(h - sizeH) < 160) return;
        sizeW = w; sizeH = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);

      const cur: Framing = { ...((window as unknown as { __OUTLAW_FRAMING?: Framing }).__OUTLAW_FRAMING ?? HERO) };
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
      let raf = 0, last = performance.now(), t = 0, visible = true, smooth = 0;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        // Cap the frame rate: 30 fps on light devices, and 30 fps on desktop once the hero has scrolled away.
        const away = window.scrollY > sizeH * 1.2;
        const minGap = low || away ? 30 : 0;
        if (now - last < minGap) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += reduce ? 0 : dt;

        const mobile = window.innerWidth < 900;
        const forced = (window as unknown as { __OUTLAW_FRAMING?: Framing }).__OUTLAW_FRAMING;
        const goal = forced ? forced : framingRef.current.home ? (mobile ? HERO_MOBILE : HERO) : mobile ? AMBIENT_MOBILE : AMBIENT;
        const k = 1 - Math.pow(0.02, dt);
        (Object.keys(cur) as (keyof Framing)[]).forEach((key) => (cur[key] += (goal[key] - cur[key]) * k));

        const target = Math.min(1.6, window.scrollY / Math.max(1, sizeH));
        smooth += (target - smooth) * (1 - Math.pow(0.0005, dt));
        const scroll = smooth;
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;

        mark.position.set(cur.x - scroll * 0.3, cur.y + scroll * 1.4 + Math.sin(t * 0.8) * 0.08, cur.z - scroll * 0.8);
        mark.scale.setScalar(cur.scale);
        mark.rotation.set(-0.25 + pointer.y * 0.25 + scroll * 0.35, -0.55 + Math.sin(t * 0.35) * 0.35 + pointer.x * 0.45 + scroll * 0.8, 0.08);
        shard.position.x = sc.x + 0.12 + Math.sin(t * 1.3) * 0.06;
        shard.position.y = sc.y + 0.1 + Math.cos(t * 1.1) * 0.06;
        shard.rotation.z = t * 0.6;
        ringMat.envMapIntensity = 0.3 * cur.dim;
        coreMat.emissiveIntensity = 0.4 * cur.dim;
        fieldMat.opacity = 0.25 + 0.45 * cur.dim;

        seeds.forEach((sd, i) => {
          const y = ((sd.y + t * sd.v + 11) % 22) - 11;
          p3.set(sd.x, y, sd.z - scroll * 0.8);
          e3.set(t * sd.w + sd.r, sd.r + t * 0.3 * sd.w, 0);
          q.setFromEuler(e3);
          s3.setScalar(sd.s);
          m4.compose(p3, q, s3);
          field.setMatrixAt(i, m4);
        });
        field.instanceMatrix.needsUpdate = true;
        grid.position.z = (t * 0.6) % 1;

        camera.position.set(pointer.x * 0.6, -pointer.y * 0.35 - scroll * 0.3, 11);
        camera.lookAt(0, -scroll * 0.2, 0);
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      const onVis = () => { visible = !document.hidden; last = performance.now(); };
      document.addEventListener("visibilitychange", onVis);
      requestAnimationFrame(() => el.classList.add("on"));

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVis);
        renderer.dispose();
        pmrem.dispose();
        el.innerHTML = "";
      };
    })();

    return () => { disposed = true; cleanup(); };
  }, []);

  return <div ref={host} className="scene3d" aria-hidden />;
}
