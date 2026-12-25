"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  MotionConfig,
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

/* ---- hero-types ---- */
interface HeroImage {
  src?: string;
  alt: string;
  label: string;
  width: number;
  height: number;
}
interface FloatingImage extends HeroImage {
  top: string;
  left: string;
  size: string;
  depth: number;
  duration: number;
  rotate?: number;
  hideOnMobile?: boolean;
}
interface Cta {
  label: string;
  href: string;
}
interface HeroSlideData {
  id: string;
  eyebrow: string;
  headline: string[];
  description: string;
  primaryCta: Cta;
  secondaryCta: Cta;
  image: HeroImage;
  floating: FloatingImage[];
  colors: { background: string; panel: string; accent: string; text: string };
  imagePosition: "left" | "right";
  separator: "forward" | "backward";
  /** Exact resting angle in degrees (0 = vertical, + = clockwise "/", - = counter-clockwise "\") */
  dividerAngle: number;
  shapes?: boolean;
  animation?: { speed?: number; floatDistance?: number };
}

/* ---- hero-data ---- */
const HERO_AUTOPLAY = { enabled: true, delayMs: 7000 };

const item = (
  label: string,
  top: string,
  left: string,
  size: string,
  depth: number,
  duration: number,
  hideOnMobile = false,
) => ({ label, alt: "", width: 320, height: 320, top, left, size, depth, duration, rotate: 6, hideOnMobile });

const heroSlides: HeroSlideData[] = [
  {
    id: "fresh-produce",
    eyebrow: "Freshness you can trust",
    headline: ["Fresh Choices,", "Better Living."],
    description:
      "Discover nature's finest fruits, vegetables and everyday essentials, delivered fresh to your doorstep.",
    primaryCta: { label: "Explore Products", href: "/products" },
    secondaryCta: { label: "Discover More", href: "/about" },
    image: {
      src: "/images/hero/basket.png",
      label: "Fruit & vegetable basket",
      alt: "Basket filled with fresh fruits and vegetables",
      width: 1200,
      height: 1000,
    },
    floating: [
      { ...item("Orange", "2%", "4%", "17%", 24, 6), src: "/images/hero/orange.png" },
      { ...item("Leaf", "8%", "82%", "14%", 34, 8), src: "/images/hero/leaf.png" },
      { ...item("Avocado", "68%", "-4%", "16%", 18, 7, true), src: "/images/hero/avocado.png" },
    ],
    colors: {
      background: "var(--text-heading)",
      panel: "var(--brand-teal)",
      accent: "var(--brand-aqua)",
      text: "#FFFFFF",
    },
    imagePosition: "right",
    separator: "forward",
    dividerAngle: 8,
    shapes: true,
  },
  {
    id: "complete-grocery",
    eyebrow: "Everyday essentials, reimagined",
    headline: ["Everything Fresh.", "All in One Place."],
    description:
      "From farm-fresh produce to your daily essentials, find everything your home needs in one convenient destination.",
    primaryCta: { label: "Shop Everything", href: "/products" },
    secondaryCta: { label: "Explore Collection", href: "/categories" },
    image: {
      src: "/images/hero/grocery.png",
      label: "Grocery collection: produce, dairy, bread, rice, packaged foods",
      alt: "Vegetables, fruit, milk, dairy, bread, rice and packaged groceries arranged together",
      width: 1200,
      height: 1000,
    },
    floating: [
      { ...item("Bread", "5%", "70%", "20%", 24, 7), src: "/images/hero/bread.png" },
      { ...item("Tomato", "74%", "78%", "14%", 34, 6), src: "/images/hero/tomato.png" },
      { ...item("Herbs", "8%", "6%", "15%", 18, 9, true), src: "/images/hero/herbs.png" },
    ],
    colors: {
      background: "var(--brand-teal-hover)",
      panel: "var(--soft-aqua)",
      accent: "var(--offer-amber)",
      text: "#FFFFFF",
    },
    imagePosition: "left",
    separator: "backward",
    dividerAngle: -8,
    shapes: true,
  },
];

/* ---- Rotational geometry helpers ---- */
const R = 260; // large enough to clear every corner of the hero at any aspect ratio
const ease = [0.22, 1, 0.36, 1] as const;
const sweepEase = [0.42, 0, 0.2, 1] as const;

/** Point on circle centered at (0,0); 0 deg = straight up (12 o'clock), + = clockwise. */
function polar(deg: number, radius: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [Math.sin(rad) * radius, -Math.cos(rad) * radius];
}

/** Half-plane SVG polygon for one side of the resting diagonal divider. */
function halfPlanePath(angleDeg: number, side: "left" | "right"): string {
  const start = side === "right" ? angleDeg : angleDeg - 180;
  const end = start + 180;
  const [x1, y1] = polar(start, R);
  const [x2, y2] = polar(end, R);
  return `M 0,0 L ${x1.toFixed(2)},${y1.toFixed(2)} A ${R},${R} 0 0,1 ${x2.toFixed(2)},${y2.toFixed(2)} Z`;
}

/** Single-sided CSS conic-gradient mask sweeping clockwise (rightBorder) or counterclockwise (leftBorder) 0..360 deg. */
function singleSideConicMask(startDeg: number, sweepDeg: number): string {
  const s = Math.max(-360, Math.min(360, sweepDeg));
  if (Math.abs(s) < 0.05) {
    return "conic-gradient(transparent 0deg 360deg)";
  }
  if (Math.abs(s) >= 359.95) {
    return "conic-gradient(#000 0deg 360deg)";
  }
  if (s > 0) {
    // Clockwise sweep (Slide 1 -> Slide 2, rightBorder active)
    return `conic-gradient(from ${startDeg}deg at 50% 50%, #000 0deg ${s.toFixed(2)}deg, transparent ${s.toFixed(2)}deg 360deg)`;
  }
  // Counterclockwise sweep (Slide 2 -> Slide 1, leftBorder active)
  const gap = (360 - Math.abs(s)).toFixed(2);
  return `conic-gradient(from ${startDeg}deg at 50% 50%, transparent 0deg ${gap}deg, #000 ${gap}deg 360deg)`;
}

/* ---- HeroContent ---- */
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--hero-accent)]";

function HeroContent({ slide, first }: { slide: HeroSlideData; first: boolean }) {
  const Heading = first ? motion.h1 : motion.h2;
  return (
    <div className="relative z-10 max-w-xl">
      <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--hero-accent)]">
        {slide.eyebrow}
      </p>
      <Heading className="font-[family-name:var(--font-display,inherit)] text-[clamp(2.2rem,4.1vw,4.15rem)] font-extrabold leading-[1.02] tracking-tight">
        {slide.headline.map((line) => (
          <span key={line} className="block overflow-hidden pb-[0.08em]">
            <span className="block">{line}</span>
          </span>
        ))}
      </Heading>
      <p className="mt-6 max-w-md text-base leading-relaxed opacity-85 md:text-lg">{slide.description}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href={slide.primaryCta.href}
          className={`group inline-flex items-center justify-center gap-2 rounded-full bg-[var(--hero-accent)] px-7 py-4 font-bold text-[var(--text-heading)] transition hover:shadow-[0_0_32px_-4px_var(--hero-accent)] ${focus}`}
        >
          {slide.primaryCta.label}
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
        <Link
          href={slide.secondaryCta.href}
          className={`inline-flex items-center justify-center rounded-full border border-current/40 px-7 py-4 font-semibold hover:bg-white/10 ${focus}`}
        >
          {slide.secondaryCta.label}
        </Link>
      </div>
    </div>
  );
}

/* ---- HeroVisual ---- */
type Pointer = { x: MotionValue<number>; y: MotionValue<number> };

function Asset({ image, eager }: { image: HeroImage; eager?: boolean }) {
  if (!image.src)
    return (
      <div
        role={image.alt ? "img" : undefined}
        aria-label={image.alt || undefined}
        aria-hidden={!image.alt || undefined}
        style={{ aspectRatio: `${image.width}/${image.height}` }}
        className="grid w-full place-items-center rounded-[50%] border-2 border-dashed border-[var(--brand-teal)] bg-[var(--soft-aqua)]/90 p-2 text-center text-xs font-semibold text-[var(--text-heading)]"
      >
        {image.label}
      </div>
    );
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      sizes={image.width > 600 ? "(min-width: 1024px) 50vw, 90vw" : "160px"}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      className="h-auto w-full drop-shadow-[0_28px_24px_rgba(0,0,0,0.3)]"
    />
  );
}

function Layer({
  pointer,
  depth,
  className,
  style,
  children,
}: {
  pointer: Pointer;
  depth: number;
  className: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const x = useTransform(pointer.x, (v) => v * depth);
  const y = useTransform(pointer.y, (v) => v * depth);
  return (
    <motion.div className={className} style={{ ...style, x, y }}>
      {children}
    </motion.div>
  );
}

function HeroVisual({ slide, pointer, eager }: { slide: HeroSlideData; pointer: Pointer; eager: boolean }) {
  const speed = slide.animation?.speed ?? 1;
  const lift = slide.animation?.floatDistance ?? 10;
  const loop = (seconds: number) => ({ duration: seconds / speed, repeat: Infinity, ease: "easeInOut" as const });

  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-[22rem] md:max-w-xl lg:max-w-2xl">
      <div
        aria-hidden
        className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.35),transparent_68%)]"
      />
      {slide.shapes && (
        <motion.div
          aria-hidden
          animate={{ rotate: 360 }}
          transition={{ duration: 60 / speed, repeat: Infinity, ease: "linear" }}
          className="absolute inset-[10%] rounded-[46%_54%_60%_40%/50%_42%_58%_50%] border border-[var(--hero-accent)]/55"
        />
      )}

      <Layer pointer={pointer} depth={10} className="absolute inset-x-[3%] top-[5%]">
        <motion.div animate={{ y: [0, -lift, 0] }} transition={loop(7)}>
          <Asset image={slide.image} eager={eager} />
        </motion.div>
      </Layer>

      {slide.floating.map((f) => (
        <Layer
          key={f.label}
          pointer={pointer}
          depth={f.depth}
          style={{ top: f.top, left: f.left, width: f.size }}
          className={`absolute ${f.hideOnMobile ? "hidden md:block" : ""}`}
        >
          <motion.div
            animate={{ y: [0, -lift * 1.4, 0], rotate: [-(f.rotate ?? 0), f.rotate ?? 0, -(f.rotate ?? 0)] }}
            transition={loop(f.duration)}
          >
            <Asset image={f} />
          </motion.div>
        </Layer>
      ))}
    </div>
  );
}

/* ---- RestingSlideLayer ---- */
function RestingSlideLayer({
  slide,
  index,
  total,
  pointer,
  eager,
  hideDivider = false,
  ariaHidden = false,
}: {
  slide: HeroSlideData;
  index: number;
  total: number;
  pointer: Pointer;
  eager: boolean;
  hideDivider?: boolean;
  ariaHidden?: boolean;
}) {
  const imageLeft = slide.imagePosition === "left";
  const { background, panel, accent, text } = slide.colors;
  const panelSide = imageLeft ? "left" : "right";
  const panelD = halfPlanePath(slide.dividerAngle, panelSide);
  const [dx1, dy1] = polar(slide.dividerAngle, R);
  const [dx2, dy2] = polar(slide.dividerAngle + 180, R);

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
      aria-hidden={ariaHidden}
      style={{ background, color: text, "--hero-accent": accent } as React.CSSProperties}
      className="absolute inset-0 overflow-hidden"
    >
      {/* Desktop centered rotational diagonal panel + locked divider stroke */}
      <svg
        aria-hidden
        viewBox="-150 -150 300 300"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      >
        <path d={panelD} fill={panel} />
        {!hideDivider && (
          <>
            <line
              x1={dx1}
              y1={dy1}
              x2={dx2}
              y2={dy2}
              stroke={accent}
              strokeWidth={18}
              strokeOpacity={0.22}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={dx1}
              y1={dy1}
              x2={dx2}
              y2={dy2}
              stroke={accent}
              strokeWidth={9}
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>

      {/* Mobile top panel with matching opposite slope */}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 block h-full w-full lg:hidden"
      >
        <polygon
          points={slide.separator === "forward" ? "0,0 100,0 100,41 0,46" : "0,0 100,0 100,46 0,41"}
          fill={panel}
        />
        {!hideDivider && (
          <line
            x1={-2}
            y1={slide.separator === "forward" ? 46 : 41}
            x2={102}
            y2={slide.separator === "forward" ? 41 : 46}
            stroke={accent}
            strokeWidth={9}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* Slide content */}
      <div className="relative mx-auto flex h-full max-w-7xl flex-col items-center gap-10 px-6 pb-32 pt-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-12 lg:px-10 lg:pt-16 xl:gap-16">
        <div className={`order-2 w-full ${imageLeft ? "lg:order-2 lg:pl-14 xl:pl-20" : "lg:order-1 lg:pr-10 xl:pr-14"}`}>
          <HeroContent slide={slide} first={index === 0} />
        </div>
        <div className={`order-1 w-full ${imageLeft ? "lg:order-1 lg:pr-6" : "lg:order-2 lg:pl-6"}`}>
          <HeroVisual slide={slide} pointer={pointer} eager={eager} />
        </div>
      </div>
    </div>
  );
}

/* ---- Dual-Sided Rotational Diagonal Wipe Borders ---- */
// Only the active border mounts during a transition; the opposite border is completely unmounted.
function RightDiagonalBorder({
  startAngle,
  color,
  progress,
}: {
  startAngle: number;
  color: string;
  progress: MotionValue<number>;
}) {
  // Clockwise 0 -> +360° sweep anchored at center pivot (0,0) — fully opaque throughout
  const x2 = useTransform(progress, (p) => polar(startAngle + p * 360, R)[0]);
  const y2 = useTransform(progress, (p) => polar(startAngle + p * 360, R)[1]);

  return (
    <svg
      aria-hidden
      data-border="right"
      viewBox="-150 -150 300 300"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    >
      <motion.line
        x1={0}
        y1={0}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={22}
        strokeOpacity={0.35}
        vectorEffect="non-scaling-stroke"
      />
      <motion.line
        x1={0}
        y1={0}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={10}
        strokeOpacity={1}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={0} cy={0} r={2.4} fill={color} />
    </svg>
  );
}

function LeftDiagonalBorder({
  startAngle,
  color,
  progress,
}: {
  startAngle: number;
  color: string;
  progress: MotionValue<number>;
}) {
  // Counterclockwise 0 -> -360° sweep anchored at center pivot (0,0) — fully opaque throughout
  const x2 = useTransform(progress, (p) => polar(startAngle - p * 360, R)[0]);
  const y2 = useTransform(progress, (p) => polar(startAngle - p * 360, R)[1]);

  return (
    <svg
      aria-hidden
      data-border="left"
      viewBox="-150 -150 300 300"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    >
      <motion.line
        x1={0}
        y1={0}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={22}
        strokeOpacity={0.35}
        vectorEffect="non-scaling-stroke"
      />
      <motion.line
        x1={0}
        y1={0}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={10}
        strokeOpacity={1}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={0} cy={0} r={2.4} fill={color} />
    </svg>
  );
}

/* ---- RotationalWipeOverlay ---- */
function RotationalWipe({
  fromSlide,
  toSlide,
  toIndex,
  total,
  leftBorder,
  rightBorder,
  progress,
  pointer,
}: {
  fromSlide: HeroSlideData;
  toSlide: HeroSlideData;
  toIndex: number;
  total: number;
  leftBorder: boolean;
  rightBorder: boolean;
  progress: MotionValue<number>;
  pointer: Pointer;
}) {
  const startAngle = fromSlide.dividerAngle;
  // rightBorder = clockwise (+360°), leftBorder = counterclockwise (-360°)
  const sweepTotal = rightBorder ? 360 : -360;

  const maskImage = useTransform(progress, (p) => singleSideConicMask(startAngle, p * sweepTotal));
  const incomingScale = useTransform(progress, [0, 0.35, 1], [1.05, 1.02, 1]);

  return (
    <>
      {/* Incoming slide progressively revealed through the active side's rotational conic mask */}
      <motion.div
        style={{
          maskImage,
          WebkitMaskImage: maskImage,
          scale: incomingScale,
        }}
        className="pointer-events-none absolute inset-0 z-20 will-change-transform"
      >
        <RestingSlideLayer
          slide={toSlide}
          index={toIndex}
          total={total}
          pointer={pointer}
          eager
          hideDivider
        />
      </motion.div>

      {/* Independent conditional border rendering — inactive border is never mounted */}
      {rightBorder && !leftBorder && (
        <RightDiagonalBorder
          startAngle={startAngle}
          color={toSlide.colors.accent}
          progress={progress}
        />
      )}
      {leftBorder && !rightBorder && (
        <LeftDiagonalBorder
          startAngle={startAngle}
          color={toSlide.colors.accent}
          progress={progress}
        />
      )}
    </>
  );
}

/* ---- HeroControls ---- */
const button =
  "grid size-11 place-items-center rounded-full border border-white/30 transition hover:bg-[var(--hero-accent)] hover:text-[var(--text-heading)] focus-visible:outline-2 focus-visible:outline-[var(--hero-accent)]";

function HeroControls({
  ids,
  index,
  progress,
  autoplay,
  paused,
  onToggle,
  onPrev,
  onNext,
  onSelect,
}: {
  ids: string[];
  index: number;
  progress: MotionValue<number>;
  autoplay: boolean;
  paused: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSelect: (i: number) => void;
}) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="absolute inset-x-0 bottom-5 z-40 mx-auto flex w-fit items-center gap-3 rounded-full border border-white/15 bg-[var(--text-heading)]/90 p-2 text-white backdrop-blur-md">
      <button type="button" className={button} onClick={onPrev} aria-label="Previous slide">
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <span className="text-sm tabular-nums">
        {pad(index + 1)} / {pad(ids.length)}
      </span>
      <div className="flex">
        {ids.map((id, i) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(i)}
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index}
            className="px-1 py-4 focus-visible:outline-2 focus-visible:outline-[var(--hero-accent)]"
          >
            <span
              className={`block h-1 overflow-hidden rounded-full bg-white/30 transition-all ${i === index ? "w-10" : "w-3"}`}
            >
              {i === index && (
                <motion.span
                  className="block h-full origin-left bg-[var(--hero-accent)]"
                  style={{ scaleX: autoplay ? progress : 1 }}
                />
              )}
            </span>
          </button>
        ))}
      </div>
      {autoplay && (
        <button
          type="button"
          className={button}
          onClick={onToggle}
          aria-label={paused ? "Start slideshow" : "Pause slideshow"}
        >
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
        </button>
      )}
      <button type="button" className={button} onClick={onNext} aria-label="Next slide">
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/* ---- HeroBanner ---- */
export default function HeroBanner({
  slides = heroSlides,
  autoplay = HERO_AUTOPLAY.enabled,
  delayMs = HERO_AUTOPLAY.delayMs,
}: {
  slides?: HeroSlideData[];
  autoplay?: boolean;
  delayMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState<{ from: number; to: number; dir: 1 | -1 } | null>(null);
  // Independent border visibility states — never true at the same time.
  const [leftBorder, setLeftBorder] = useState(false);
  const [rightBorder, setRightBorder] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const reduced = useReducedMotion();

  const progress = useMotionValue(0);
  const wipe = useMotionValue(0);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 60, damping: 20 });
  const y = useSpring(rawY, { stiffness: 60, damping: 20 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;
  const canAutoplay = autoplay && !reduced && count > 1;

  const goTo = (rawNext: number, dir: 1 | -1) => {
    if (count < 2 || transition) return;
    const target = (rawNext + count) % count;
    if (target === index) return;
    progress.set(0);
    if (reduced) {
      setIndex(target);
      return;
    }
    wipe.set(0);
    // Slide 1 -> Slide 2 (dir = 1): rightBorder ON, leftBorder OFF (clockwise)
    // Slide 2 -> Slide 1 (dir = -1): leftBorder ON, rightBorder OFF (counterclockwise)
    if (dir === 1) {
      setLeftBorder(false);
      setRightBorder(true);
    } else {
      setRightBorder(false);
      setLeftBorder(true);
    }
    setTransition({ from: index, to: target, dir });
  };

  useEffect(() => {
    if (!transition) return;
    const controls = animate(wipe, 1, {
      duration: 2.8,
      ease: sweepEase,
      onComplete: () => {
        setIndex(transition.to);
        setLeftBorder(false);
        setRightBorder(false);
        setTransition(null);
        wipe.set(0);
      },
    });
    return () => controls.stop();
  }, [transition, wipe]);

  const next = () => goTo(index + 1, 1);
  const prev = () => goTo(index - 1, -1);

  useAnimationFrame((_, delta) => {
    if (!canAutoplay || transition || hovered || focused || stopped || document.hidden) return;
    const value = progress.get() + Math.min(delta, 50) / delayMs;
    if (value >= 1) next();
    else progress.set(value);
  });

  if (!count) return null;
  const activeSlide = slides[(transition ? transition.to : index) % count];
  const baseSlide = slides[(transition ? transition.from : index) % count];
  const outgoingScale = useTransform(wipe, [0, 1], [1, 0.97]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-roledescription="carousel"
        aria-label="FreshMart BD highlights"
        tabIndex={0}
        className="relative isolate overflow-hidden focus-visible:outline-2 focus-visible:outline-[var(--hero-accent)]"
        style={
          {
            background: activeSlide.colors.background,
            "--hero-accent": activeSlide.colors.accent,
            touchAction: "pan-y",
          } as React.CSSProperties
        }
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
        onPointerLeave={() => {
          setHovered(false);
          rawX.set(0);
          rawY.set(0);
        }}
        onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || reduced) return;
          const r = e.currentTarget.getBoundingClientRect();
          rawX.set((e.clientX - r.left) / r.width - 0.5);
          rawY.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") start.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current.x;
          const dy = e.clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") next();
          if (e.key === "ArrowLeft") prev();
        }}
      >
        <div
          className="relative min-h-[760px] md:min-h-[900px] lg:min-h-[660px]"
          aria-live={canAutoplay && !stopped ? "off" : "polite"}
        >
          {/* Base / Outgoing slide — always fully opaque (opacity: 1) */}
          <motion.div
            style={transition ? { scale: outgoingScale } : undefined}
            className="absolute inset-0 z-10 will-change-transform"
          >
            <RestingSlideLayer
              slide={baseSlide}
              index={transition ? transition.from : index}
              total={count}
              pointer={{ x, y }}
              eager
              hideDivider={Boolean(transition)}
              ariaHidden={Boolean(transition)}
            />
          </motion.div>

          {/* Dual-sided rotational wipe overlay — mounts only the active border */}
          {transition && (
            <RotationalWipe
              fromSlide={slides[transition.from % count]}
              toSlide={slides[transition.to % count]}
              toIndex={transition.to}
              total={count}
              leftBorder={leftBorder}
              rightBorder={rightBorder}
              progress={wipe}
              pointer={{ x, y }}
            />
          )}
        </div>

        {/* Atmospheric particles, desktop only */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 hidden motion-safe:lg:block">
          {[
            [12, 20],
            [34, 78],
            [52, 14],
            [67, 62],
            [83, 30],
            [91, 74],
          ].map(([l, t], i) => (
            <span
              key={i}
              className="absolute size-1 animate-pulse rounded-full bg-[var(--hero-accent)]/45"
              style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.4}s` }}
            />
          ))}
        </div>

        {count > 1 && (
          <HeroControls
            ids={slides.map((s) => s.id)}
            index={transition ? transition.to : index}
            progress={progress}
            autoplay={canAutoplay}
            paused={stopped}
            onToggle={() => setStopped((v) => !v)}
            onPrev={prev}
            onNext={next}
            onSelect={(i) => goTo(i, i > index ? 1 : -1)}
          />
        )}
      </section>
    </MotionConfig>
  );
}
