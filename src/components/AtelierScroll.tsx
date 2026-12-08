import { motion, useScroll, useTransform, useMotionValueEvent, type MotionValue } from "framer-motion";
import { useRef, useState } from "react";
import scene1 from "@/assets/scene-1.jpg";
import scene2 from "@/assets/scene-2.jpg";
import scene3 from "@/assets/scene-3.jpg";
import scene4 from "@/assets/scene-4.jpg";

type Movement = {
  img: string;
  index: string;
  kicker: string;
  title: [string, string];
  body?: string;
  specLabel: string;
  spec: string;
  side: "left" | "right";
};

const MOVEMENTS: Movement[] = [
  {
    img: scene1,
    index: "01",
    kicker: "The Foundation",
    title: ["Design,", "Drawn by Hand"],
    body: "Every project begins with a sketch and a question. Brand systems, layouts and campaigns built on clear ideas before a single pixel moves.",
    specLabel: "Discipline",
    spec: "Graphic Design · Brand Identity",
    side: "left",
  },
  {
    img: scene2,
    index: "02",
    kicker: "The Cut",
    title: ["Stories,", "Edited Close"],
    body: "Pacing, rhythm and sound shaped frame by frame — UGC ads and brand films cut so the message lands and never drags.",
    specLabel: "Toolkit",
    spec: "Premiere Pro · After Effects · CapCut",
    side: "right",
  },
  {
    img: scene3,
    index: "03",
    kicker: "The Motion",
    title: ["Built in", "Full Motion"],
    specLabel: "Craft",
    spec: "Motion Graphics · AI Content",
    side: "left",
  },
  {
    img: scene4,
    index: "04",
    kicker: "The Director",
    title: ["Made to", "Be Seen"],
    body: "From concept to final export, one creative eye across every frame. Work made for brands that refuse to look ordinary.",
    specLabel: "Direction",
    spec: "Creative Direction · Campaigns",
    side: "right",
  },
];

const N = MOVEMENTS.length;

function Scene({ m, i, progress }: { m: Movement; i: number; progress: MotionValue<number> }) {
  const seg = 1 / N;
  const start = i * seg;
  const end = start + seg;
  const fade = seg * 0.25;
  const opacity = useTransform(
    progress,
    i === 0 ? [0, end - fade, end] : i === N - 1 ? [start - fade, start, 1] : [start - fade, start, end - fade, end],
    i === 0 ? [1, 1, 0] : i === N - 1 ? [0, 1, 1] : [0, 1, 1, 0],
  );
  const scale = useTransform(progress, [start - fade, end], [1.18, 1.0]);
  const y = useTransform(progress, [start - fade, end], ["4%", "-4%"]);
  return (
    <motion.div className="absolute inset-0" style={{ opacity }}>
      <motion.img
        src={m.img}
        alt=""
        width={1920}
        height={1088}
        loading={i === 0 ? "eager" : "lazy"}
        className="h-full w-full object-cover"
        style={{ scale, y }}
      />
    </motion.div>
  );
}

function Panel({ m, i, progress }: { m: Movement; i: number; progress: MotionValue<number> }) {
  const seg = 1 / N;
  const a = i * seg + seg * 0.12;
  const b = (i + 1) * seg - seg * 0.12;
  const f = seg * 0.12;
  const opacity = useTransform(progress, [a - f, a, b, b + f], [0, 1, 1, 0]);
  const x = useTransform(progress, [a - f, a, b, b + f], m.side === "left" ? [-40, 0, 0, -20] : [40, 0, 0, 20]);
  const blur = useTransform(progress, [a - f, a, b, b + f], ["blur(8px)", "blur(0px)", "blur(0px)", "blur(6px)"]);
  const left = m.side === "left";
  return (
    <motion.article
      style={{ opacity, x, filter: blur }}
      className={`pointer-events-none absolute top-1/2 z-20 w-[min(88vw,420px)] -translate-y-1/2 ${
        left ? "left-6 md:left-16 text-left" : "right-6 md:right-16 text-right"
      }`}
    >
      <span className="font-serif italic text-2xl text-gold">{m.index}</span>
      <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.4em] text-bone/70">{m.kicker}</p>
      <h2 className="mt-4 font-serif text-5xl md:text-7xl font-light leading-[0.95] text-bone">
        {m.title[0]}
        <br />
        <em className="font-normal">{m.title[1]}</em>
      </h2>
      {m.body && <p className="mt-6 text-sm leading-relaxed text-bone/70">{m.body}</p>}
      <div className={`mt-6 h-px w-full bg-gradient-to-r ${left ? "from-gold/70 to-transparent" : "from-transparent to-gold/70"}`} />
      <p className="mt-4 text-[11px] uppercase tracking-[0.3em] text-bone/60">
        <i className="not-italic text-gold mr-2">{m.specLabel}</i>
        {m.spec}
      </p>
    </motion.article>
  );
}

export function AtelierScroll() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [no, setNo] = useState(1);
  useMotionValueEvent(scrollYProgress, "change", (p) => setNo(Math.min(N, Math.floor(p * N) + 1)));
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const beam = useTransform(scrollYProgress, [0, 0.5, 1], [0.5, 0.9, 0.6]);

  return (
    <section ref={ref} id="atelier" aria-label="The anatomy of a creative" style={{ height: `${N * 110}vh` }} className="relative">
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-background">
        {MOVEMENTS.map((m, i) => (
          <Scene key={m.index} m={m} i={i} progress={scrollYProgress} />
        ))}
        {/* cinematic grade */}
        <motion.div style={{ opacity: beam }} className="pointer-events-none absolute inset-0 atelier-beam" />
        <div className="pointer-events-none absolute inset-0 atelier-vignette" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-background to-transparent" />
        <div className="pointer-events-none absolute inset-0 atelier-grain" />

        {MOVEMENTS.map((m, i) => (
          <Panel key={m.index} m={m} i={i} progress={scrollYProgress} />
        ))}

        <div className="absolute bottom-0 left-0 right-0 z-30 h-px bg-bone/10">
          <motion.span style={{ width: bar }} className="block h-full bg-gold" />
        </div>
        <div className="absolute bottom-6 right-6 md:right-16 z-30 font-serif text-bone/80">
          <span className="text-xl">{String(no).padStart(2, "0")}</span>
          <i className="ml-2 text-sm text-bone/40">/ {String(N).padStart(2, "0")}</i>
        </div>
        <div className="absolute bottom-6 left-6 md:left-16 z-30 text-[10px] uppercase tracking-[0.4em] text-bone/50">
          The Anatomy of a Creative
        </div>
      </div>
    </section>
  );
}
