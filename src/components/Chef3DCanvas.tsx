"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface Chef3DCanvasProps {
  modelUrl?: string;
  waveBoostSignal: number;
  onModelUnavailable: () => void;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.28)");
    grad.addColorStop(0.55, "rgba(0, 0, 0, 0.12)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Chef3DCanvas({
  modelUrl = "/models/chef-mascot.glb",
  waveBoostSignal,
  onModelUnavailable,
}: Chef3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boostUntilRef = useRef<number>(0);
  const targetLookRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (waveBoostSignal > 0) {
      boostUntilRef.current = performance.now() + 1200;
    }
  }, [waveBoostSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      onModelUnavailable();
      return;
    }

    const width = container.clientWidth || 192;
    const height = container.clientHeight || 192;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    container.innerHTML = "";
    container.appendChild(canvas);

    const scene = new THREE.Scene();

    // Studio IBL environment lighting for realistic PBR materials & skin sheen
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 0.9, 3.6);
    camera.lookAt(0, 0.75, 0);

    // Soft three-point studio lights
    const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.5);
    keyLight.position.set(-2.0, 3.5, 3.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffe6c7, 0.9);
    rimLight.position.set(0.6, 2.8, -2.5);
    scene.add(rimLight);

    // Ground contact shadow
    const shadowTex = createSoftShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.7),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.01, 0);
    scene.add(shadowPlane);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);

    let mixer: THREE.AnimationMixer | null = null;
    let activeAction: THREE.AnimationAction | null = null;
    let disposed = false;

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        // Auto-frame and center model to fit mascot viewport cleanly
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const targetHeight = 1.65;
        const scale = targetHeight / maxDim;
        model.scale.setScalar(scale);

        model.position.x = -center.x * scale;
        model.position.z = -center.z * scale;
        model.position.y = -box.min.y * scale;

        const studioClayMat = new THREE.MeshPhysicalMaterial({
          color: 0xf7f3eb,
          roughness: 0.42,
          metalness: 0.02,
          clearcoat: 0.18,
          clearcoatRoughness: 0.35,
          sheen: 0.25,
          sheenColor: new THREE.Color(0xfff6ea),
        });

        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
            // If the GLB is an untextured white mesh, apply sculpted porcelain/clay shading
            if (!mat || (!mat.map && !mat.vertexColors)) {
              mesh.material = studioClayMat;
            }
          }
        });

        modelPivot.add(model);

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const waveClip =
            gltf.animations.find((clip) => /wave|greet|hello/i.test(clip.name)) ||
            gltf.animations[0];
          activeAction = mixer.clipAction(waveClip);
          activeAction.play();
        }

        setReady(true);
      },
      undefined,
      () => {
        if (!disposed) {
          onModelUnavailable();
        }
      }
    );

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetLookRef.current = {
        x: THREE.MathUtils.clamp(nx, -1, 1),
        y: THREE.MathUtils.clamp(ny, -1, 1),
      };
    };
    const onPointerLeave = () => {
      targetLookRef.current = { x: 0, y: 0 };
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(80, Math.round(entry.contentRect.width));
        const h = Math.max(80, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      const isBoosted = now < boostUntilRef.current;

      if (mixer) {
        mixer.update(dt * (isBoosted ? 1.55 : 1.0));
      } else {
        // Gentle idle float & welcoming sway when GLB has no embedded skeletal clips
        const boostMul = isBoosted ? 2.2 : 1.0;
        modelPivot.position.y = Math.sin(elapsed * 2.1 * boostMul) * 0.022;
      }

      const idleSwayY = mixer ? 0 : Math.sin(elapsed * 1.3) * 0.06;
      modelPivot.rotation.y = THREE.MathUtils.lerp(
        modelPivot.rotation.y,
        targetLookRef.current.x * 0.28 + idleSwayY,
        0.08
      );
      modelPivot.rotation.x = THREE.MathUtils.lerp(
        modelPivot.rotation.x,
        targetLookRef.current.y * 0.1,
        0.08
      );

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      if (activeAction) activeAction.stop();
      shadowTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
      dracoLoader.dispose();
      renderer.dispose();
    };
  }, [modelUrl, onModelUnavailable]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full transition-opacity duration-300 ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
