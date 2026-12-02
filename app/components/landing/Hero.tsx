"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Biome from "./Biome";

const width = 1376;
const height = 768;
const canvasClasses =
  "absolute inset-0 size-full object-cover object-[72%_center] md:object-center";

const haloMotion = {
  durationMs: 18000,
  offsetX: 38,
  offsetY: -16,
  intensityVariation: 0.04,
};

const particleMotion = {
  speedPxPerSecond: 9,
  speedVariation: 0.42,
  driftAngleDegrees: 55,
  angleVariationDegrees: 14,
  travelPx: 84,
  fadeFraction: 0.12,
};

// Las posiciones y los radios están en píxeles del lienzo de referencia.
const atmosphere = {
  base: {
    upper: "#8b9a9f",
    middle: "#365064",
    lower: "#142331",
  },
  light: {
    x: 1280,
    y: 14,
    color: "#e0e5e2",
    intensity: 0.96,
  },
  fog: {
    color: "#b0c0c0",
    opacity: 0.53,
    seed: 714,
  },
  particles: {
    color: "#cde4e6",
    density: 1180,
    opacity: 0.68,
    seed: 4828,
  },
};

type Oval = [x: number, y: number, rx: number, ry: number, angle: number];

const fogBanks: Array<[oval: Oval, strength: number]> = [
  [[738, 558, 136, 79, -0.57], 0.90],
  [[794, 600, 134, 99, -0.26], 0.55],
  [[955, 371, 192, 91, -0.5], 0.68],
  [[1102, 408, 172, 124, 0.5], 0.70],
  [[1210, 361, 214, 91, -0.88], 0.45],
  [[1005, 700, 171, 90, 0.73], 0.74],
  [[1312, 557, 115, 77, 0.50], 0.23],
];

function paintGlow(
  context: CanvasRenderingContext2D,
  [x, y, rx, ry, angle]: Oval,
  color: string,
  opacity: number,
) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.scale(rx, ry);

  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.38, color + "b8");
  gradient.addColorStop(0.73, color + "36");
  gradient.addColorStop(1, color + "00");
  context.globalAlpha = opacity;
  context.fillStyle = gradient;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

function paintBase(context: CanvasRenderingContext2D) {
  const { base } = atmosphere;
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, base.upper);
  gradient.addColorStop(0.49, base.middle);
  gradient.addColorStop(1, base.lower);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  paintGlow(context, [107, 534, 584, 513, 0.28], "#091a2a", 0.89);
  paintGlow(context, [500, 515, 486, 275, 0.20], "#1b4562", 0.67);
  paintGlow(context, [440, 299, 559, 228, 0.08], "#6c8d99", 0.44);
  paintGlow(context, [340, 107, 421, 188, -0.04], "#aaa6a2", 0.41);
  paintGlow(context, [19, 20, 162, 137, -0.1], "#99b1ae", 0.72);
  paintGlow(context, [554, 67, 345, 280, -0.20], "#a3bfc0", 0.63);
  paintGlow(context, [867, 21, 247, 530, -0.22], "#637683", 0.7);
  paintGlow(context, [1093, 367, 396, 401, 0.31], "#92a4ad", 0.83);
  paintGlow(context, [1314, 767, 375, 260, -0.10], "#43546b", 0.32);
  paintGlow(context, [663, 745, 457, 166, -0.07], "#3c424f", 0.37);
  paintGlow(context, [1377, 351, 177, 254, -0.38], "#777c79", 0.46);
}

function paintHalo(context: CanvasRenderingContext2D, wave: number) {
  const { light } = atmosphere;
  const x = light.x + haloMotion.offsetX * wave;
  const y = light.y + haloMotion.offsetY * wave;
  const intensity = Math.min(1, light.intensity * (1 + haloMotion.intensityVariation * wave));

  context.clearRect(0, 0, width, height);
  paintGlow(context, [x - 91, y + 124, 262, 475, 0.64], light.color, intensity * 0.61);
  paintGlow(context, [x, y, 255, 243, 0.16], light.color, intensity);
}

function lattice(x: number, y: number, seed: number) {
  const hash = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
  const mixed = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = lattice(ix, iy, seed) * (1 - u) + lattice(ix + 1, iy, seed) * u;
  const bottom = lattice(ix, iy + 1, seed) * (1 - u) + lattice(ix + 1, iy + 1, seed) * u;
  return top * (1 - v) + bottom * v;
}

function paintFog(context: CanvasRenderingContext2D) {
  const layer = document.createElement("canvas");
  layer.width = width / 2;
  layer.height = height / 2;
  const buffer = layer.getContext("2d");
  if (!buffer) return;

  const pixels = buffer.createImageData(layer.width, layer.height);
  const { color, opacity, seed } = atmosphere.fog;
  const rgb = Number.parseInt(color.slice(1), 16);
  const banks = fogBanks.map(([[x, y, rx, ry, angle], strength]) => ({
    x, y, rx, ry, cos: Math.cos(angle), sin: Math.sin(angle), strength,
  }));

  for (let y = 0; y < layer.height; y++) {
    for (let x = 0; x < layer.width; x++) {
      const px = x * 2;
      const py = y * 2;
      const warpedX = px + (noise(px / 93, py / 87, seed + 1) - 0.5) * 55;
      const warpedY = py + (noise(px / 103, py / 82, seed + 2) - 0.5) * 53;
      let envelope = 0;

      for (const bank of banks) {
        const dx = warpedX - bank.x;
        const dy = warpedY - bank.y;
        const u = (dx * bank.cos + dy * bank.sin) / bank.rx;
        const v = (dy * bank.cos - dx * bank.sin) / bank.ry;
        const falloff = Math.max(0, 1 - u * u - v * v);
        envelope += falloff * falloff * bank.strength;
      }

      if (envelope === 0) continue;

      const texture =
        noise(warpedX / 41, warpedY / 35, seed + 3) * 0.53 +
        noise(warpedX / 17, warpedY / 15, seed + 4) * 0.32 +
        noise(warpedX / 7, warpedY / 7, seed + 5) * 0.15;
      const alpha = Math.max(0, (texture - 0.18) * 1.67);
      const offset = (y * layer.width + x) * 4;
      pixels.data[offset] = rgb >> 16;
      pixels.data[offset + 1] = (rgb >> 8) & 255;
      pixels.data[offset + 2] = rgb & 255;
      pixels.data[offset + 3] = 255 * opacity * envelope * alpha;
    }
  }

  buffer.putImageData(pixels, 0, 0);
  context.drawImage(layer, 0, 0, width, height);
}

function createParticles() {
  const { density, opacity, seed } = atmosphere.particles;
  const { speedPxPerSecond, speedVariation, driftAngleDegrees, angleVariationDegrees } =
    particleMotion;
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const centered = () => random() + random() + random() - 1.5;

  return Array.from({ length: density }, (_, index) => {
    const along = centered();
    const across = centered();
    const x = 934 + along * 250 + across * 112;
    const y = 450 - along * 190 + across * 204;
    const glint = random();
    const radius = 0.29 + Math.pow(random(), 2.6) * (glint > 0.96 ? 1.45 : 0.64);
    // Una semilla aparte conserva la posición, el tamaño y el brillo de cada punto.
    const speed = speedPxPerSecond * (1 + (2 * lattice(index, 0, seed) - 1) * speedVariation);
    const angle =
      (driftAngleDegrees + (2 * lattice(index, 1, seed) - 1) * angleVariationDegrees) *
      Math.PI / 180;

    return {
      x,
      y,
      radius,
      opacity: opacity * (0.20 + Math.pow(glint, 3) * 0.76),
      speed,
      driftX: Math.cos(angle),
      driftY: Math.sin(angle),
      startPhase: 0.16 + lattice(index, 2, seed) * 0.68,
    };
  });
}

function paintParticles(
  context: CanvasRenderingContext2D,
  particles: ReturnType<typeof createParticles>,
  elapsedSeconds: number,
) {
  const { travelPx, fadeFraction } = particleMotion;
  context.clearRect(0, 0, width, height);
  context.save();
  context.fillStyle = atmosphere.particles.color;

  for (const particle of particles) {
    const phase = (particle.startPhase + elapsedSeconds * particle.speed / travelPx) % 1;
    const distance = (phase - particle.startPhase) * travelPx;
    const edge = Math.min(1, phase / fadeFraction, (1 - phase) / fadeFraction);
    const fade = edge * edge * (3 - 2 * edge);
    context.globalAlpha = particle.opacity * fade;
    context.beginPath();
    context.arc(
      particle.x + distance * particle.driftX,
      particle.y + distance * particle.driftY,
      particle.radius,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.restore();
}

export default function Hero({ children }: { children?: ReactNode }) {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const haloRef = useRef<HTMLCanvasElement>(null);
  const fogRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const base = baseRef.current?.getContext("2d");
    const halo = haloRef.current?.getContext("2d");
    const fog = fogRef.current?.getContext("2d");
    const particleLayer = particlesRef.current?.getContext("2d");
    if (!base || !halo || !fog || !particleLayer) return;

    paintBase(base);
    fog.clearRect(0, 0, width, height);
    paintFog(fog);
    const particles = createParticles();

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let startTime = 0;

    const animate = (time: number) => {
      const elapsedMs = time - startTime;
      const phase = (elapsedMs / haloMotion.durationMs) * 2 * Math.PI;
      paintHalo(halo, Math.sin(phase));
      paintParticles(particleLayer, particles, elapsedMs / 1000);
      frame = window.requestAnimationFrame(animate);
    };

    const applyMotionPreference = () => {
      window.cancelAnimationFrame(frame);
      paintHalo(halo, 0);
      paintParticles(particleLayer, particles, 0);

      if (!motionPreference.matches) {
        startTime = performance.now();
        frame = window.requestAnimationFrame(animate);
      }
    };

    applyMotionPreference();
    motionPreference.addEventListener("change", applyMotionPreference);

    return () => {
      window.cancelAnimationFrame(frame);
      motionPreference.removeEventListener("change", applyMotionPreference);
    };
  }, []);

  return (
    <div className="relative isolate min-h-svh overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -scale-x-100"
        style={{ backgroundColor: atmosphere.base.lower }}
      >
        <canvas ref={baseRef} width={width} height={height} className={canvasClasses} />
        <canvas ref={haloRef} width={width} height={height} className={canvasClasses} />
        <canvas ref={fogRef} width={width} height={height} className={canvasClasses} />
        <canvas ref={particlesRef} width={width} height={height} className={canvasClasses} />
      </div>
      <Biome />
      {children}
    </div>
  );
}
