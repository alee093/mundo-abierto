"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { biomeImageUrl, biomeSize, createBiomeRenderer } from "./biomeRenderer";

const placement = {
  desktopWidth: "min(56.4vw, 105svh)",
  desktopRight: "0px",
  desktopBottom: "0px",
  mobileWidth: "125vw",
  mobileRight: "-12vw",
  mobileBottom: "0px",
};

export default function Biome() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const still = stillRef.current;
    if (!canvas || !still) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller: AbortController | undefined;
    let renderer: ReturnType<typeof createBiomeRenderer>;
    let frame = 0;

    const showStill = () => {
      window.cancelAnimationFrame(frame);
      controller?.abort();
      renderer?.dispose();
      renderer = null;
      canvas.hidden = true;
      still.hidden = false;
    };

    const syncMotion = async () => {
      showStill();
      if (motion.matches) return;

      const signal = (controller = new AbortController()).signal;
      try {
        const activeRenderer = createBiomeRenderer(canvas);
        if (!activeRenderer) return;
        renderer = activeRenderer;
        await activeRenderer.load(signal);
        if (signal.aborted) return;

        activeRenderer.draw(0);
        canvas.hidden = false;
        still.hidden = true;
        const start = performance.now();
        const animate = (now: number) => {
          activeRenderer.draw(Math.max(0, now - start) / 1000);
          frame = window.requestAnimationFrame(animate);
        };
        frame = window.requestAnimationFrame(animate);
      } catch {
        if (!signal.aborted) showStill();
      }
    };

    const restoreContext = () => { void syncMotion(); };
    const loseContext = (event: Event) => {
      event.preventDefault();
      showStill();
    };
    void syncMotion();
    motion.addEventListener("change", restoreContext);
    canvas.addEventListener("webglcontextlost", loseContext);
    canvas.addEventListener("webglcontextrestored", restoreContext);
    return () => {
      showStill();
      motion.removeEventListener("change", restoreContext);
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.removeEventListener("webglcontextrestored", restoreContext);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10 aspect-[776/488] brightness-[0.9] w-(--biome-width-mobile) right-(--biome-right-mobile) bottom-(--biome-bottom-mobile) md:w-(--biome-width-desktop) md:right-(--biome-right-desktop) md:bottom-(--biome-bottom-desktop)"
      style={{
        "--biome-width-mobile": placement.mobileWidth,
        "--biome-right-mobile": placement.mobileRight,
        "--biome-bottom-mobile": placement.mobileBottom,
        "--biome-width-desktop": placement.desktopWidth,
        "--biome-right-desktop": placement.desktopRight,
        "--biome-bottom-desktop": placement.desktopBottom,
      } as CSSProperties}
    >
      <div
        ref={stillRef}
        className="absolute inset-0 bg-size-[100%_100%]"
        style={{ backgroundImage: `url(${biomeImageUrl})` }}
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full"
        width={biomeSize.width}
        height={biomeSize.height}
        hidden
      />
    </div>
  );
}
