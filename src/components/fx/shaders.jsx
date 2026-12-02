"use client";
// Shader components from Paper Shaders (@paper-design/shaders-react), tuned to the storefront's black + silver.
// Every wrapper stops animating (speed 0) for visitors who ask for reduced motion.
import { useEffect, useState } from "react";
import {
  Dithering, GemSmoke, GodRays, GrainGradient, LiquidMetal, MeshGradient, NeuroNoise, PulsingBorder, SmokeRing, Spiral, Swirl, Voronoi, Warp,
} from "@paper-design/shaders-react";
import { cn } from "../../lib/utils";

function useSpeed(speed) {
  const [s, setS] = useState(speed);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setS(mq.matches ? 0 : speed);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [speed]);
  return s;
}

const fill = "pointer-events-none absolute inset-0 w-full h-full";
const SILVER = ["#ffffff", "#c9ced4", "#7d838a", "#2a2d31"];

/** Liquid chrome: molten silver behind the hero wordmark. */
export function ChromeShader({ className, opacity = 0.1 }) {
  const speed = useSpeed(0.2);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity, mixBlendMode: "screen",
      maskImage: "radial-gradient(ellipse at center,#000 15%,transparent 65%)", WebkitMaskImage: "radial-gradient(ellipse at center,#000 15%,transparent 65%)" }}>
      <LiquidMetal style={{ width: "100%", height: "100%" }} colorBack="#00000000" colorTint="#ffffff" shape="none"
        repetition={3} softness={0.45} shiftRed={0.15} shiftBlue={0.15} distortion={0.12} contour={0.6} angle={70} speed={speed} scale={1.4} />
    </div>
  );
}

/** Film grain gradient over a dark band. */
export function GrainBand({ className, opacity = 0.5 }) {
  const speed = useSpeed(0.4);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <GrainGradient style={{ width: "100%", height: "100%" }} colorBack="#030303" colors={["#1d2024", "#3a3e43", "#0a0b0c"]}
        softness={0.7} intensity={0.35} noise={0.55} shape="wave" speed={speed} />
    </div>
  );
}

/** Smoke ring haze (footer, order confirmation). */
export function SmokeShader({ className, opacity = 0.45 }) {
  const speed = useSpeed(0.5);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <SmokeRing style={{ width: "100%", height: "100%" }} colorBack="#00000000" colors={["#d9dde1", "#7d838a"]}
        noiseScale={2.6} thickness={0.6} radius={0.4} innerShape={0.7} noiseIterations={6} speed={speed} scale={1.6} />
    </div>
  );
}

/** God rays: pale light falling from above (shop/collection header). */
export function RaysShader({ className, opacity = 0.35 }) {
  const speed = useSpeed(0.3);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity, mixBlendMode: "screen" }}>
      <GodRays style={{ width: "100%", height: "100%" }} colorBack="#00000000" colorBloom="#ffffff" colors={["#ffffff40", "#c9ced430", "#7d838a20"]}
        density={0.3} spotty={0.3} midSize={0.2} midIntensity={0.4} intensity={0.6} bloom={0.4} offsetY={-0.55} speed={speed} />
    </div>
  );
}

/** Dithered static (404 page). */
export function StaticShader({ className, opacity = 0.3 }) {
  const speed = useSpeed(0.6);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <Dithering style={{ width: "100%", height: "100%" }} colorBack="#00000000" colorFront="#c9ced4" shape="warp" type="4x4" size={2} speed={speed} />
    </div>
  );
}

/** Slow silver mesh behind a card or panel. */
export function MeshShader({ className, opacity = 0.25 }) {
  const speed = useSpeed(0.2);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <MeshGradient style={{ width: "100%", height: "100%" }} colors={["#030303", "#1d2024", "#5b6066", "#0a0b0c"]} distortion={0.8} swirl={0.4} grainOverlay={0.3} speed={speed} />
    </div>
  );
}

/** Warped silver ripples (custom drops panels). */
export function WarpShader({ className, opacity = 0.2 }) {
  const speed = useSpeed(0.25);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <Warp style={{ width: "100%", height: "100%" }} colors={["#030303", "#2a2d31", "#9fa5ab"]} proportion={0.4} softness={1} distortion={0.2} swirl={0.6} swirlIterations={8} shape="edge" speed={speed} />
    </div>
  );
}

/** Pulsing silver border around a box (primary buttons, panels). */
export function PulseBorder({ className, radius = 999 }) {
  const speed = useSpeed(0.8);
  return (
    <div aria-hidden className={cn("pointer-events-none absolute -inset-[3px] overflow-hidden", className)} style={{ borderRadius: radius }}>
      <PulsingBorder style={{ width: "100%", height: "100%" }} colorBack="#00000000" colors={SILVER} roundness={1} thickness={0.06}
        softness={0.6} intensity={0.4} bloom={0.3} spots={3} spotSize={0.4} pulse={0.2} smoke={0.2} smokeSize={0.4} speed={speed} />
    </div>
  );
}

const edgeFade = (inner = 15, outer = 70) => ({
  maskImage: `radial-gradient(ellipse at center,#000 ${inner}%,transparent ${outer}%)`,
  WebkitMaskImage: `radial-gradient(ellipse at center,#000 ${inner}%,transparent ${outer}%)`,
});

/** Chrome nerves: branching silver veins, slow (hero). */
export function NerveShader({ className, opacity = 0.18 }) {
  const speed = useSpeed(0.25);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity, mixBlendMode: "screen", ...edgeFade(10, 70) }}>
      <NeuroNoise style={{ width: "100%", height: "100%" }} colorFront="#ffffff" colorMid="#7d838a" colorBack="#00000000" brightness={0.05} contrast={0.35} speed={speed} scale={0.9} />
    </div>
  );
}

/** Grey stained-glass cells, like the cathedral windows (shop header). */
export function StainedGlassShader({ className, opacity = 0.16 }) {
  const speed = useSpeed(0.15);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity, ...edgeFade(5, 75) }}>
      <Voronoi style={{ width: "100%", height: "100%" }} colors={["#2a2d31", "#5b6066", "#9fa5ab"]} stepsPerColor={2}
        colorGap="#030303" colorGlow="#ffffff" distortion={0.35} gap={0.04} glow={0.35} speed={speed} scale={0.6} />
    </div>
  );
}

/** Glowing smoke wrapped round a gothic ornament (footer). */
export function OrnamentSmoke({ src = "/ornaments/star-eye.webp", className, opacity = 0.5 }) {
  const speed = useSpeed(0.5);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <GemSmoke style={{ width: "100%", height: "100%" }} image={src} colorBack="#00000000" colors={["#ffffff", "#9fa5ab", "#3a3e43"]}
        colorInner="#d9dde1" innerDistortion={0.6} outerDistortion={0.7} innerGlow={0.4} outerGlow={0.5} size={0.6} shape="none" speed={speed} fit="contain" />
    </div>
  );
}

/** Twisting silver bands (custom drops panels). */
export function TwistShader({ className, opacity = 0.14 }) {
  const speed = useSpeed(0.2);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity }}>
      <Swirl style={{ width: "100%", height: "100%" }} colorBack="#030303" colors={["#1d2024", "#9fa5ab", "#2a2d31"]}
        bandCount={5} twist={0.35} center={0.2} proportion={0.5} softness={0.4} noise={0.2} noiseFrequency={0.4} speed={speed} />
    </div>
  );
}

/** Hypnotic silver spiral (404). */
export function SpiralShader({ className, opacity = 0.12 }) {
  const speed = useSpeed(0.4);
  return (
    <div aria-hidden className={cn(fill, className)} style={{ opacity, ...edgeFade(10, 65) }}>
      <Spiral style={{ width: "100%", height: "100%" }} colorBack="#00000000" colorFront="#c9ced4" density={0.35} distortion={0.15}
        strokeWidth={0.35} strokeTaper={0.5} noise={0.1} noiseFrequency={0.3} softness={0.1} speed={speed} />
    </div>
  );
}
