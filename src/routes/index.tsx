// @ts-nocheck -- ported source written without exactOptionalPropertyTypes
import { createFileRoute } from "@tanstack/react-router";
import { AtelierScroll } from "@/components/AtelierScroll";
import { PodcastShortsShowcase } from "@/components/PodcastShortsShowcase";
import { getMediaAspectRatio } from "@/lib/media-aspect-ratio";
import {
  deduplicateAndSortVideos,
  FALLBACK_PODSWISH_SHORTS,
  MOTION_GRAPHICS_CATEGORY,
  PODCAST_CATEGORY,
  YOUTUBE_CHANNELS,
  syncPodswishShorts,
  type AssignablePortfolioCategory,
  type PortfolioCategory,
  type YouTubeShort,
} from "@/lib/youtube-shorts";
import { motion, useScroll, useTransform, AnimatePresence, useReducedMotion, useInView } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, forwardRef } from "react";
import {
  ArrowUpRight,
  Sparkles,
  Palette,
  Video,
  Wand2,
  Film,
  Megaphone,
  Lightbulb,
  Mail,
  Phone,
  MapPin,
  Linkedin,
  ExternalLink,
  ArrowUp,
  Menu,
  X,
  Zap,
  Layers,
  MessageSquare,
  Target,
  GraduationCap,
  Briefcase,
  Check,
  FileText,
  Download,
  Eye,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Star,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  ChevronsLeftRight,
  Split,
  RefreshCw,
  ChevronDown,
} from "lucide-react";
const francisImg = "https://i.ibb.co/LBJhyTp/Francis.jpg";
const RESUME_URL = "/Francis-Galang-Resume.pdf";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Francis Galang — Graphic Designer & Video Editor" },
      { name: "description", content: "Portfolio of Francis Galang — Graphic Designer, Video Editor, and AI Content Creator specializing in UGC ads, motion graphics, and premium creative production." },
      { property: "og:title", content: "Francis Galang — Graphic Designer & Video Editor" },
      { property: "og:description", content: "Graphic design, video editing, UGC ads and motion graphics portfolio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortfolioPage,
});

const ROLES = [
  "AI Content Creator",
  "UGC Ads Specialist",
  "Creative Designer",
  "Motion Graphics Editor",
  "Video Enhancement Specialist",
];

const NAV = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Transformations", href: "#transformations" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Services", href: "#services" },
  { label: "Portfolio", href: "#portfolio" },
  { label: "Why Me", href: "#why-work-with-me" },
  { label: "Contact", href: "#contact" },
];

const PORTFOLIO_URL = "https://drive.google.com/drive/folders/196sDYoa8XP-Oo7qvKbLArPvsL3kOgSm9?usp=sharing";
const LINKEDIN_URL = "https://www.linkedin.com/in/francis-galang-nonin/";

/* ---------------- External Link Confirm Popup ---------------- */
type ExtTarget = { url: string; label: string; description?: string } | null;
let _extSetter: ((t: ExtTarget) => void) | null = null;
function openExternal(t: NonNullable<ExtTarget>) {
  _extSetter?.(t);
}
function ExternalLinkModal() {
  const [target, setTarget] = useState<ExtTarget>(null);
  useEffect(() => {
    _extSetter = setTarget;
    return () => {
      _extSetter = null;
    };
  }, []);
  const close = () => setTarget(null);
  const isDrive = target?.url.includes("drive.google.com");
  return (
    <AnimatePresence>
      {target && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", damping: 24, stiffness: 240 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl glass-strong p-6 shadow-2xl"
          >
            <button
              onClick={close}
              className="absolute right-4 top-4 rounded-full glass p-2 hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/30 to-accent/30 ring-1 ring-white/10">
                {isDrive ? <ExternalLink className="h-5 w-5 text-primary" /> : <Linkedin className="h-5 w-5 text-primary" />}
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  {isDrive ? "Google Drive" : "External Link"}
                </div>
                <div className="text-lg font-semibold">{target.label}</div>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {target.description ||
                (isDrive
                  ? "You're about to open this project's files on Google Drive in a new tab."
                  : "You're about to leave this site and continue in a new tab.")}
            </p>
            <div className="mt-3 truncate rounded-xl bg-white/5 px-3 py-2 text-xs text-muted-foreground">
              {target.url}
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={close}
                className="rounded-full glass px-5 py-2.5 text-sm font-medium hover:bg-white/10"
              >
                Cancel
              </button>
              <a
                href={target.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-medium text-white shadow-glow hover:opacity-95"
              >
                Continue <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Resume Popup ---------------- */
let _resumeSetter: ((open: boolean) => void) | null = null;
function openResume() {
  _resumeSetter?.(true);
}
function ResumeModal() {
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"pdf" | "interactive">("interactive");

  useEffect(() => {
    _resumeSetter = setOpen;
    return () => {
      _resumeSetter = null;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          {/* Backdrop with animated gradient orbs */}
          <div className="absolute inset-0 bg-black/85 backdrop-blur-xl" />
          <motion.div
            className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-primary/25 blur-3xl"
            animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-accent/25 blur-3xl"
            animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />

          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 25, scale: 0.95 }}
            transition={{ type: "spring", damping: 24, stiffness: 240 }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl glass-strong border border-white/10 shadow-2xl bg-neutral-950/90"
          >
            {/* Header Bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-primary/10 via-transparent to-accent/10 p-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent shadow-glow text-white">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">
                    Curriculum Vitae
                  </div>
                  <div className="text-sm font-bold text-white sm:text-base">Francis Galang — Resume</div>
                </div>
              </div>

              {/* View mode toggle tabs */}
              <div className="flex items-center gap-1 rounded-full bg-white/5 p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => setViewMode("pdf")}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "pdf"
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-white"
                  }`}
                >
                  PDF Document
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("interactive")}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "interactive"
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted-foreground hover:text-white"
                  }`}
                >
                  Interactive Resume
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <a
                  href={RESUME_URL}
                  download="Francis-Galang-Resume.pdf"
                  className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-glow transition hover:opacity-95 sm:inline-flex"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </a>
                <a
                  href={RESUME_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden items-center gap-2 rounded-full glass border border-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/10 text-white sm:inline-flex"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-primary" /> New Tab
                </a>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-full glass p-2 hover:bg-white/10 text-white transition"
                  aria-label="Close resume"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="relative flex-1 overflow-y-auto bg-black/50 p-2 sm:p-6">
              {viewMode === "pdf" ? (
                <div className="h-full w-full min-h-[500px] rounded-2xl overflow-hidden border border-white/10 bg-neutral-900">
                  <object
                    data={RESUME_URL}
                    type="application/pdf"
                    className="h-full w-full"
                  >
                    <iframe
                      src={`${RESUME_URL}#toolbar=1`}
                      className="h-full w-full border-none"
                      title="Francis Galang Resume PDF"
                    />
                  </object>
                </div>
              ) : (
                /* Interactive Document View matching PDF exactly */
                <div className="mx-auto max-w-4xl rounded-2xl bg-[#1a2332] text-white shadow-2xl border border-white/10 overflow-hidden font-sans">
                  {/* Top Dark Header */}
                  <div className="bg-[#131b27] p-6 sm:p-8 border-b border-white/10">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                      {/* Round Profile Picture */}
                      <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-full border-2 border-white/20 shadow-xl bg-neutral-900 ring-4 ring-white/5">
                        <img
                          src={francisImg}
                          alt="Francis Galang"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>

                      {/* Name & Title */}
                      <div className="text-center sm:text-left flex-1">
                        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white uppercase leading-none">
                          FRANCIS<br className="hidden sm:block" /> GALANG
                        </h1>
                        <p className="text-xs sm:text-sm font-semibold text-primary uppercase tracking-[0.25em] mt-2">
                          GRAPHIC DESIGNER & VIDEO EDITOR
                        </p>
                      </div>
                    </div>

                    {/* Contact Pill Bar */}
                    <div className="mt-6 flex flex-wrap items-center justify-center sm:justify-start gap-4 rounded-xl bg-[#233144] p-3 text-xs text-white/90 border border-white/10">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        <span>09392542882</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-primary" />
                        <span>samanthacollin30@gmail.com</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span>679 Malinis St. Sto. Nino San Simon Pampanga</span>
                      </div>
                    </div>
                  </div>

                  {/* Two Column Layout */}
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] divide-y md:divide-y-0 md:divide-x divide-white/10">
                    {/* Left Column - Education & Skills */}
                    <div className="bg-[#182230] p-6 space-y-6">
                      {/* Education */}
                      <div>
                        <h2 className="text-base font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1 mb-3">
                          Education
                        </h2>
                        <div className="text-xs font-semibold text-white">Bachelor of Science in Information Technology</div>
                        <div className="text-[11px] text-white/70">Samar College | 2014-2017</div>
                      </div>

                      {/* Skills */}
                      <div>
                        <h2 className="text-base font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1 mb-3">
                          Skills
                        </h2>
                        <ul className="space-y-2 text-xs text-white/85">
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>AI Content Creation (Image & Video Editing, Lip Sync, Automation)</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>AI Tools & Prompt Engineering</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Video Enhancement & Visual Effects using AI</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>AI UGC Ad Video Editing with B-Roll Integration</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Short-Form Video Editing for TikTok, YouTube Shorts, & Reels</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Motion Graphics & Visual Effects Editing</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>CapCut Video Editing and Post-Production</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Creative Storytelling Through Video Content</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Audio Synchronization & Voiceover Integration</span>
                          </li>
                          <li className="flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>Microsoft Office & Google Suite / Data Entry</span>
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Right Column - About, Experience & Reference */}
                    <div className="p-6 space-y-6 bg-[#1a2433]">
                      {/* About Me */}
                      <div>
                        <h2 className="text-base font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1 mb-3">
                          About Me
                        </h2>
                        <p className="text-xs leading-relaxed text-white/85">
                          Motivated and detail-oriented Virtual Assistant skilled in data entry, graphic design, AI content creation, and video editing. Experienced in creating UGC ads and engaging social media content, with a strong focus on accuracy, creativity, and efficiency.
                        </p>
                      </div>

                      {/* Experience */}
                      <div>
                        <h2 className="text-base font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1 mb-4">
                          Experience
                        </h2>
                        <div className="space-y-4">
                          <div>
                            <div className="text-sm font-bold text-white">Graphic Design & Video Editing</div>
                            <div className="text-[11px] font-semibold text-primary/90">Remote / Work-From-Home</div>
                            <p className="text-xs leading-relaxed text-white/80 mt-1">
                              Created graphic designs and edited videos using AI-generated images and videos. Produced UGC-style content, integrated B-roll footage, implemented client revisions, and delivered engaging content for social media and advertising campaigns.
                            </p>
                          </div>

                          <div>
                            <div className="text-sm font-bold text-white">Office Clerk</div>
                            <div className="text-[11px] font-semibold text-primary/90">PhilHealth Insurance Corporation</div>
                            <p className="text-xs leading-relaxed text-white/80 mt-1">
                              Inputted data into the PhilHealth system with a high level of accuracy and attention to detail. Communicated effectively with colleagues and supervisors to provide status updates and address any concerns related to data entry tasks.
                            </p>
                          </div>

                          <div>
                            <div className="text-sm font-bold text-white">Office Staff</div>
                            <div className="text-[11px] font-semibold text-primary/90">Land Transportation Office (LTO)</div>
                            <p className="text-xs leading-relaxed text-white/80 mt-1">
                              Provided IT troubleshooting and technical support for computer systems across LTO branches. Delivered on-site support, software installation, updates, and system configuration assistance.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Reference */}
                      <div>
                        <h2 className="text-base font-bold uppercase tracking-wider text-white border-b border-white/20 pb-1 mb-3">
                          Reference
                        </h2>
                        <div className="text-xs text-white/90">
                          <div className="font-bold">Kimberly Catalan</div>
                          <div className="text-white/70">Associate III | Ingram Micro Philippines</div>
                          <div className="text-primary mt-1">kemscatalan@gmail.com • +639260922435</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Bar */}
            <div className="flex items-center justify-between border-t border-white/10 bg-black/60 px-4 py-3">
              <div className="text-xs text-muted-foreground font-medium">
                Official PDF Document • Francis Galang
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={RESUME_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full glass border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-primary" /> New Tab
                </a>
                <a
                  href={RESUME_URL}
                  download="Francis-Galang-Resume.pdf"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-glow"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function PortfolioPage() {
  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <AmbientBackground />
      <Nav />
      <Hero />
      <AtelierScroll />
      <StatsCredibilitySection />
      <About />
      <BeforeAfterSection />
      <Experience />
      <Skills />
      <Services />
      <PortfolioSection />
      <Tools />
      <WhyMe />
      <Contact />
      <Footer />
      <BackToTop />
      <ExternalLinkModal />
      <ResumeModal />
    </main>
  );
}

/* ---------------- Ambient BG ---------------- */
function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-primary/20 blur-[120px] animate-pulse-glow" />
      <div className="absolute top-1/3 -right-40 h-[600px] w-[600px] rounded-full bg-accent/20 blur-[140px] animate-pulse-glow" style={{ animationDelay: "2s" }} />
      <div className="absolute bottom-0 left-1/3 h-[400px] w-[400px] rounded-full bg-primary/15 blur-[120px] animate-pulse-glow" style={{ animationDelay: "1s" }} />
      <div
        className="absolute inset-0 opacity-[0.035] grid-fade"
        style={{
          backgroundImage:
            "linear-gradient(oklch(1 0 0 / 1) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 1) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />
    </div>
  );
}

/* ---------------- Nav ---------------- */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  const { scrollYProgress } = useScroll();
  const waterFlowX = useTransform(scrollYProgress, [0, 1], ["-40%", "140%"]);
  const waterSheenOpacity = useTransform(scrollYProgress, [0, 0.02, 0.98, 1], [0.2, 0.85, 0.85, 0.2]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = NAV.map((n) => n.href.replace("#", ""));
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-25% 0px -50% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));

    const handleScroll = () => {
      if (window.scrollY < 80) {
        setActiveSection("home");
      } else if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        setActiveSection("contact");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      sections.forEach((section) => observer.unobserve(section));
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const id = href.replace("#", "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setActiveSection(id);
    }
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled ? "py-3" : "py-5"}`}>
      <div className="mx-auto max-w-7xl px-5">
        <div
          className={`relative overflow-hidden flex items-center justify-between rounded-full px-5 py-3 transition-all duration-500 ${
            scrolled
              ? "glass-strong shadow-[0_10px_35px_-10px_rgba(0,0,0,0.8),0_0_20px_rgba(56,189,248,0.12)] border border-white/20"
              : "bg-transparent"
          }`}
        >
          {/* Water-like scrolling liquid wave & caustic sheen */}
          {scrolled && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full z-0">
              {/* Flowing liquid caustic refraction wave responding to scroll */}
              <motion.div
                style={{ x: waterFlowX, opacity: waterSheenOpacity }}
                className="absolute -inset-y-full -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-amber-400/20 via-amber-500/25 via-amber-300/20 to-transparent blur-md transform -skew-x-12"
              />

              {/* Dynamic water wave ripple glowing along the navbar bottom edge */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden opacity-90">
                <motion.div
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ repeat: Infinity, duration: 3.5, ease: "linear" }}
                  className="h-full w-full bg-gradient-to-r from-transparent via-amber-400/90 via-amber-300/90 via-primary/80 to-transparent shadow-[0_0_12px_rgba(56,189,248,0.9)]"
                />
              </div>
            </div>
          )}

          {/* Logo Brand */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, "#home")}
            className="relative z-10 flex items-center gap-2 font-display text-lg font-semibold"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-gradient-to-br from-primary to-accent shadow-glow" />
            <span>Francis<span className="text-muted-foreground">.</span></span>
          </a>

          {/* Nav Links with Liquid Active Pill Indicator */}
          <nav className="relative z-10 hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const sectionId = n.href.replace("#", "");
              const isActive = activeSection === sectionId;
              return (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={(e) => handleNavClick(e, n.href)}
                  className={`relative rounded-full px-3.5 py-1.5 text-sm transition-colors duration-200 ${
                    isActive
                      ? "font-semibold text-white"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="liquidNavPill"
                      transition={{ type: "spring", stiffness: 380, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/25 via-amber-500/20 to-accent/25 border border-amber-400/35 backdrop-blur-md shadow-[0_0_15px_rgba(56,189,248,0.25)]"
                    />
                  )}
                  <span className="relative z-10">{n.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Contact CTA */}
          <a
            href="#contact"
            onClick={(e) => handleNavClick(e, "#contact")}
            className="relative z-10 hidden md:inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90 shadow-sm"
          >
            Hire me <ArrowUpRight className="h-3.5 w-3.5" />
          </a>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setOpen((v) => !v)}
            className="relative z-10 rounded-full p-2 md:hidden glass"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-strong mt-2 rounded-3xl p-3 md:hidden border border-white/15 shadow-2xl overflow-hidden relative"
            >
              <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
              {NAV.map((n) => {
                const sectionId = n.href.replace("#", "");
                const isActive = activeSection === sectionId;
                return (
                  <a
                    key={n.href}
                    href={n.href}
                    onClick={(e) => {
                      setOpen(false);
                      handleNavClick(e, n.href);
                    }}
                    className={`block rounded-2xl px-4 py-3 text-sm transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-primary/20 via-amber-500/15 to-accent/20 font-semibold text-white border border-amber-400/30"
                        : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                    }`}
                  >
                    {n.label}
                  </a>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

/* ---------------- Hero ---------------- */
function Hero() {

  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.4]);

  // Mouse-follow spotlight
  const spotRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = spotRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    el.addEventListener("mousemove", onMove);
    return () => el.removeEventListener("mousemove", onMove);
  }, []);

  // 3D tilt on portrait
  const cardRef = useRef<HTMLDivElement>(null);
  const onTilt = (e: React.MouseEvent) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg)`;
  };
  const resetTilt = () => {
    if (cardRef.current) cardRef.current.style.transform = "perspective(1000px) rotateY(0) rotateX(0)";
  };

  return (
    <section id="home" ref={ref} className="relative pt-36 pb-24 md:pt-44 md:pb-32">
      {/* Spotlight layer */}
      <div
        ref={spotRef}
        className="pointer-events-none absolute inset-0 -z-0"
        style={{
          background:
            "radial-gradient(600px circle at var(--mx, 50%) var(--my, 30%), oklch(0.65 0.22 265 / 0.15), transparent 45%)",
        }}
      />
      {/* Aurora rings */}
      <div className="pointer-events-none absolute left-1/2 top-40 -z-10 h-[520px] w-[520px] -translate-x-1/2">
        <div className="absolute inset-0 rounded-full border border-white/5" />
        <div className="absolute inset-6 rounded-full border border-white/5" />
        <div className="absolute inset-14 rounded-full border border-white/5" />
        <div className="absolute inset-24 rounded-full border border-white/[0.03]" />
      </div>

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-5 lg:grid-cols-[1.15fr_1fr]">
        <motion.div style={{ y, opacity }}>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs text-muted-foreground"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Available for freelance projects
            <span className="mx-1 h-3 w-px bg-white/10" />
            <span className="text-foreground/80">Based in PH</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.6 }}
            className="mt-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.32em] text-muted-foreground"
          >
            <span className="h-px w-8 bg-gradient-to-r from-primary to-accent" />
            <span className="text-foreground/80">Graphic Designer</span>
            <span className="text-primary">·</span>
            <span className="text-foreground/80">Video Editor</span>
          </motion.div>

          <h1 className="mt-5 font-semibold uppercase leading-[0.95] tracking-tight text-5xl md:text-7xl lg:text-[5.75rem]">
            {["CREATIVE CONTENT", "THAT MAKES BRANDS", "STAND OUT."].map((line, i) => (
              <motion.span
                key={line}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 + i * 0.12, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                {i === 2 ? (
                  <span className="relative inline-block text-gradient-accent">
                    {line}
                    <svg className="absolute -bottom-3 left-0 w-full" height="14" viewBox="0 0 300 14" fill="none">
                      <motion.path
                        d="M2 8 Q 75 2, 150 7 T 298 6"
                        stroke="url(#heroLine)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        fill="none"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.4, delay: 1.1, ease: "easeInOut" }}
                      />
                      <defs>
                        <linearGradient id="heroLine" x1="0" x2="1">
                          <stop offset="0%" stopColor="var(--gold)" />
                          <stop offset="100%" stopColor="var(--accent)" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </span>
                ) : (
                  <span className={i === 0 ? "text-gradient" : "text-foreground"}>{line}</span>
                )}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.7 }}
            className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
          >
            Graphic Designer and Video Editor creating scroll-stopping visuals, short-form videos, UGC ads, and modern digital content for brands and businesses.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.7 }}
            className="mt-9 flex flex-wrap gap-3"
          >
            <a
              href="#portfolio"
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-primary to-accent px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-glow transition duration-300 hover:scale-[1.03] hover:shadow-glow-purple"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative">View My Work</span>
              <ArrowUpRight className="relative h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
            <button
              type="button"
              onClick={openResume}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full glass-strong px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition duration-300 hover:bg-white/10 hover:scale-[1.02]"
            >
              <span
                className="pointer-events-none absolute inset-0 rounded-full opacity-60"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent, oklch(0.65 0.22 265 / 0.5), transparent, oklch(0.6 0.25 300 / 0.5), transparent)",
                }}
              />
              <span className="absolute inset-[1px] rounded-full bg-background/80" />
              <FileText className="relative h-4 w-4 text-primary" />
              <span className="relative">View Resume</span>
            </button>
            <a
              href="#contact"
              className="group inline-flex items-center gap-2 rounded-full glass px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition duration-300 hover:bg-white/10 hover:scale-[1.02]"
            >
              Let's Work Together
              <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </motion.div>

          {/* Credibility & Core Capabilities */}
          <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-white/10 pt-6">
            {[
              { label: "CREATIVE PROJECTS", icon: Wand2 },
              { label: "GRAPHIC DESIGN", icon: Palette },
              { label: "VIDEO EDITING", icon: Video },
              { label: "DIGITAL CONTENT", icon: Sparkles },
            ].map((pillar) => (
              <div
                key={pillar.label}
                className="inline-flex items-center gap-2 rounded-full glass border border-white/10 px-3.5 py-2 transition hover:border-primary/40 hover:bg-white/[0.06]"
              >
                <pillar.icon className="h-3.5 w-3.5 text-primary" />
                <span className="text-[11px] font-bold tracking-wider text-white uppercase">{pillar.label}</span>
              </div>
            ))}
          </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          <HeroWorkspaceVisual cardRef={cardRef} onTilt={onTilt} resetTilt={resetTilt} />
        </motion.div>
      </div>

      <CreativeShowcase />



      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        className="mt-16 flex justify-center"
      >
        <div className="flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          <span>Scroll</span>
          <span className="relative h-8 w-[1px] overflow-hidden bg-white/10">
            <motion.span
              className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-primary to-transparent"
              animate={{ y: [-12, 32] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
        </div>
      </motion.div>
    </section>
  );
}

/* ---------------- Hero Workspace Visual Signature ---------------- */
function HeroWorkspaceVisual({
  cardRef,
  onTilt,
  resetTilt,
}: {
  cardRef: React.RefObject<HTMLDivElement | null>;
  onTilt: (e: React.MouseEvent<HTMLDivElement>) => void;
  resetTilt: () => void;
}) {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
      {/* Conic Ambient Background Glow */}
      <div className="absolute -inset-10 rounded-3xl bg-gradient-to-tr from-primary/30 via-accent/20 to-stone-900/10 blur-3xl opacity-70 pointer-events-none" />

      {/* Main Container - Framed like a Video & Graphic Production Deck */}
      <div
        ref={cardRef}
        onMouseMove={onTilt}
        onMouseLeave={resetTilt}
        className="relative overflow-hidden rounded-2xl border border-white/15 glass-strong shadow-2xl transition-transform duration-200 ease-out will-change-transform"
      >
        {/* Top Window/Editor Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-neutral-950/80 px-4 py-2.5 text-[11px] font-mono">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
            <span className="ml-2 font-sans font-medium text-white/80 hidden sm:inline">
              FRANCIS_GALANG_EDIT_STUDIO.prproj
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase text-primary font-bold tracking-wider">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>4K 60FPS · COLOR GRADED</span>
          </div>
        </div>

        {/* Main Display Frame: Francis's Portrait */}
        <div className="relative aspect-[4/4.8] w-full overflow-hidden bg-neutral-950">
          <img
            src={francisImg}
            alt="Francis Galang — Graphic Designer & Video Editor"
            width={900}
            height={1100}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top filter brightness-[102%] contrast-[105%]"
          />

          {/* Subtly animated Scanlines */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, oklch(1 0 0 / 0.8) 0 1px, transparent 1px 3px)",
            }}
          />

          {/* Vignette & Gradient Overlays */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />

          {/* Viewfinder Crosshair & HUD Corner Ticks */}
          <div className="pointer-events-none absolute inset-4 rounded-xl">
            <span className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-primary/60" />
            <span className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-primary/60" />
            <span className="absolute left-0 bottom-0 h-4 w-4 border-l-2 border-b-2 border-primary/60" />
            <span className="absolute right-0 bottom-0 h-4 w-4 border-r-2 border-b-2 border-primary/60" />
            {/* Timecode indicator */}
            <span className="absolute left-1/2 top-3 -translate-x-1/2 text-[9px] font-mono text-white/40 tracking-widest">
              REC ● 00:01:24:18
            </span>
          </div>

          {/* Status Badge inside main frame */}
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl glass border border-white/10 p-3 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20 text-primary border border-primary/30">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-white leading-tight">
                  Francis Galang
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Graphic Designer & Video Editor
                </div>
              </div>
            </div>
            <a
              href="#contact"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary/20 border border-primary/40 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-primary hover:bg-primary hover:text-white transition duration-300"
            >
              <span>Hire Me</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Bottom Interactive Video Editor Timeline Track Signature */}
        <div className="border-t border-white/10 bg-neutral-950/90 p-3 sm:p-4">
          <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground mb-2">
            <div className="flex items-center gap-2">
              <span className="text-primary font-bold">TIMELINE</span>
              <span className="text-white/40">|</span>
              <span>30 FPS</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 font-bold">● LIVE RENDER</span>
            </div>
          </div>

          {/* Timeline Track Bars */}
          <div className="relative space-y-1.5 rounded-lg bg-black/40 p-2 border border-white/5 overflow-hidden">
            {/* Animated Playhead Line */}
            <motion.div
              className="absolute top-0 bottom-0 z-20 w-[2px] bg-gradient-to-b from-red-500 via-primary to-accent shadow-[0_0_8px_rgba(239,68,68,0.8)]"
              initial={{ left: "0%" }}
              animate={{ left: ["0%", "100%"] }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            >
              <div className="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-red-500" />
            </motion.div>

            {/* Track V2: Motion & Hooks */}
            <div className="flex items-center gap-2 text-[9px] font-mono">
              <span className="w-5 text-stone-400 font-bold">V2</span>
              <div className="flex-1 h-3.5 rounded bg-stone-500/20 border border-stone-500/40 flex items-center px-2 text-stone-200 truncate">
                <span>Text Hooks & Motion Overlay</span>
              </div>
            </div>

            {/* Track V1: Video & Visuals */}
            <div className="flex items-center gap-2 text-[9px] font-mono">
              <span className="w-5 text-primary font-bold">V1</span>
              <div className="flex-1 h-3.5 rounded bg-primary/20 border border-primary/40 flex items-center px-2 text-primary-foreground truncate">
                <span>Raw Footage & Color Grade</span>
              </div>
            </div>

            {/* Track A1: Voiceover & Audio */}
            <div className="flex items-center gap-2 text-[9px] font-mono">
              <span className="w-5 text-emerald-400 font-bold">A1</span>
              <div className="flex-1 h-3.5 rounded bg-emerald-500/20 border border-emerald-500/40 flex items-center px-2 text-emerald-200 truncate justify-between">
                <span>Voiceover Sync & BGM</span>
                <span className="text-[8px] opacity-70">48kHz 24-bit</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FloatingChip({ className = "", icon, label, delay = 0 }: { className?: string; icon: React.ReactNode; label: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.6 + delay, type: "spring" }}
      whileHover={{ scale: 1.08, y: -2 }}
      className={`glass-strong flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium shadow-elevated ${className}`}
    >
      <span className="text-primary">{icon}</span>
      {label}
    </motion.div>
  );
}

/* ---------------- Subtle Animated Counter for Verified Numerical Stats ---------------- */
function AnimatedCounter({ value, suffix = "", duration = 1.2 }: { value: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-20px" });

  useEffect(() => {
    if (!isInView) return;
    let startTime: number | null = null;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easedProgress * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(value);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [isInView, value, duration]);

  return (
    <span ref={ref} className="font-mono">
      {count}{suffix}
    </span>
  );
}

/* ---------------- Statistics & Credibility Section ---------------- */
function StatsCredibilitySection() {
  const shouldReduceMotion = useHydratedReducedMotion();

  // Verified numeric stats strictly backed by the portfolio
  const verifiedStats = [
    {
      number: 8,
      suffix: "",
      label: "Featured Case Studies",
      description: "Interactive portfolio projects across video, design, & AI",
      icon: Film,
    },
    {
      number: 3,
      suffix: "",
      label: "Product Line Systems",
      description: "Static and video ad systems designed for PRACTS lines",
      icon: Layers,
    },
    {
      number: 5,
      suffix: "",
      label: "Localized Markets",
      description: "European languages adapted (DE, FR, FI, SE, NO)",
      icon: Target,
    },
  ];

  // Non-numerical credibility points as requested by the user
  const credibilityPoints = [
    { label: "CREATIVE PROJECTS", icon: Wand2, sub: "Concept to Execution" },
    { label: "GRAPHIC DESIGN", icon: Palette, sub: "Brand & Ad Visuals" },
    { label: "VIDEO EDITING", icon: Video, sub: "Short-Form & Motion" },
    { label: "DIGITAL CONTENT", icon: Sparkles, sub: "Social-First Assets" },
  ];

  return (
    <section className="relative py-14 bg-neutral-950/80 border-y border-white/10 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,oklch(0.65_0.22_265/0.08),transparent_70%)]" />

      <div className="mx-auto max-w-7xl px-5">
        {/* Verified Numerical Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 md:gap-8 pb-10 border-b border-white/10">
          {verifiedStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              {...getFadeUp(shouldReduceMotion, i * 0.1, 0.5, 16)}
              className="glass-strong rounded-2xl p-6 border border-white/10 flex flex-col justify-between group hover:border-primary/40 transition duration-300 shadow-xl"
            >
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="text-3xl sm:text-4xl font-extrabold font-display text-white group-hover:text-primary transition-colors">
                  <AnimatedCounter value={stat.number} suffix={stat.suffix} />
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                  {stat.label}
                </h4>
                <p className="mt-1 text-[11px] text-muted-foreground/80 font-normal">
                  {stat.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Non-Numerical Credibility Points */}
        <div className="pt-8">
          <div className="text-center mb-5 text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground/80">
            Core Creative Focus & Capability Pillars
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {credibilityPoints.map((point, i) => (
              <motion.div
                key={point.label}
                {...getFadeUp(shouldReduceMotion, i * 0.05, 0.4, 10)}
                className="inline-flex items-center gap-3 rounded-2xl glass border border-white/10 px-4 py-2.5 transition-all duration-300 hover:border-primary/40 hover:bg-white/[0.06] hover:scale-[1.02]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <point.icon className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-extrabold tracking-wider text-white uppercase">
                    {point.label}
                  </div>
                  <div className="text-[10px] text-muted-foreground/70 font-medium">
                    {point.sub}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Creative Showcase ---------------- */
function CreativeShowcase() {
  const items = useMemo(
    () =>
      PROJECTS.map((p) => ({
        title: p.title,
        cat: p.categories.join(" · "),
        thumb: driveThumb(p.cover.id, 1000),
        isVideo: p.cover.type === "video",
      })),
    [],
  );
  const [idx, setIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 3800);
    return () => clearInterval(t);
  }, [items.length]);

  const onMove = (e: React.MouseEvent) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setParallax({ x: px, y: py });
  };
  const onLeave = () => setParallax({ x: 0, y: 0 });

  const at = (offset: number) => items[(idx + offset + items.length) % items.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.05, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto mt-20 max-w-7xl px-5"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full glass px-3.5 py-1.5 text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_oklch(0.65_0.22_265)]" />
            Creative reel
          </div>
          <h3 className="mt-3 font-display text-xl font-medium tracking-tight md:text-2xl">
            Selected work, on <span className="text-gradient-accent">auto-play</span>
          </h3>
        </div>
        <div className="hidden items-center gap-1.5 md:flex">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              aria-label={`Show project ${i + 1}`}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === idx ? "w-8 bg-gradient-to-r from-primary to-accent" : "w-3 bg-white/15 hover:bg-white/30"
              }`}
            />
          ))}
        </div>
      </div>

      <div
        ref={wrapRef}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        className="relative h-[280px] overflow-hidden rounded-3xl border border-white/10 glass-strong md:h-[380px]"
      >
        {/* soft ambient */}
        <div className="pointer-events-none absolute -inset-24 bg-[radial-gradient(closest-side,oklch(0.65_0.22_265/0.18),transparent_70%)]" />

        {/* mobile: single featured card */}
        <div className="relative flex h-full w-full items-center justify-center md:hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-full"
            >
              <img
                src={at(0).thumb}
                alt={at(0).title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="text-[10px] uppercase tracking-[0.28em] text-primary">{at(0).cat}</div>
                <div className="mt-1 font-display text-lg font-medium">{at(0).title}</div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* desktop: 3-card parallax stage */}
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-center md:flex">
          {[-1, 0, 1].map((offset) => {
            const item = at(offset);
            const isCenter = offset === 0;
            const baseX = offset * 320;
            const scale = isCenter ? 1 : 0.82;
            const opacity = isCenter ? 1 : 0.42;
            return (
              <motion.div
                key={`${idx}-${offset}`}
                initial={{ opacity: 0, x: baseX + offset * 40 }}
                animate={{
                  opacity,
                  x: baseX + parallax.x * (isCenter ? 18 : 30),
                  y: parallax.y * (isCenter ? 10 : 18),
                  scale,
                }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-[300px] w-[440px] overflow-hidden rounded-2xl border border-white/10 shadow-elevated"
                style={{ zIndex: isCenter ? 10 : 5 }}
              >
                <img
                  src={item.thumb}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                {isCenter && (
                  <>
                    <div
                      className="pointer-events-none absolute -inset-[1px] rounded-2xl opacity-70"
                      style={{
                        background:
                          "conic-gradient(from 140deg, oklch(0.65 0.22 265 / 0.6), transparent 30%, oklch(0.6 0.25 300 / 0.6), transparent 70%, oklch(0.65 0.22 265 / 0.6))",
                        filter: "blur(1px)",
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <div className="text-[10px] uppercase tracking-[0.28em] text-primary">{item.cat}</div>
                      <div className="mt-1 font-display text-lg font-medium">{item.title}</div>
                    </div>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* edge fades */}
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-32 bg-gradient-to-r from-background to-transparent md:block" />
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-32 bg-gradient-to-l from-background to-transparent md:block" />
      </div>
    </motion.div>
  );
}



/* ---------------- Animation Utilities & Section Helpers ---------------- */
const EASE_CUBIC = [0.16, 1, 0.3, 1] as const;

function useHydratedReducedMotion() {
  const prefersReduced = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated ? Boolean(prefersReduced) : false;
}

function getFadeUp(reduced: boolean | null, delay = 0, duration = 0.5, distance = 16) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport: { once: true, margin: "-60px" },
      transition: { delay, duration: Math.min(duration, 0.25) },
    };
  }
  return {
    initial: { opacity: 0, y: distance },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { delay, duration, ease: EASE_CUBIC },
  };
}

function getSlideIn(reduced: boolean | null, direction: "left" | "right" = "left", delay = 0, duration = 0.5) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport: { once: true, margin: "-60px" },
      transition: { delay, duration: Math.min(duration, 0.25) },
    };
  }
  const x = direction === "left" ? -20 : 20;
  return {
    initial: { opacity: 0, x },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true, margin: "-60px" },
    transition: { delay, duration, ease: EASE_CUBIC },
  };
}

function getImageReveal(reduced: boolean | null, delay = 0) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      whileInView: { opacity: 1 },
      viewport: { once: true, margin: "-60px" },
      transition: { delay, duration: 0.35 },
    };
  }
  return {
    initial: { opacity: 0, scale: 1.05 },
    whileInView: { opacity: 1, scale: 1 },
    viewport: { once: true, margin: "-60px" },
    transition: { delay, duration: 0.7, ease: EASE_CUBIC },
  };
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: React.ReactNode; subtitle?: string }) {
  const shouldReduceMotion = useHydratedReducedMotion();
  return (
    <div className="mx-auto mb-14 max-w-2xl text-center">
      <motion.div
        {...getFadeUp(shouldReduceMotion, 0, 0.45, 12)}
        className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs uppercase tracking-widest text-muted-foreground"
      >
        <span className="h-1 w-1 rounded-full bg-primary" /> {eyebrow}
      </motion.div>
      <motion.h2
        {...getFadeUp(shouldReduceMotion, 0.08, 0.55, 20)}
        className="mt-5 text-4xl font-semibold tracking-tight md:text-6xl"
      >
        {title}
      </motion.h2>
      {subtitle && (
        <motion.p
          {...getFadeUp(shouldReduceMotion, 0.16, 0.55, 16)}
          className="mt-4 text-muted-foreground md:text-lg"
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}

/* ---------------- About & Credibility ---------------- */
function About() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const disciplines = [
    "Graphic Design",
    "Video Editing",
    "Motion Graphics",
    "AI Content Creation",
    "Short-Form Video (Reels / Shorts)",
    "Ad Creatives & UGC",
  ];

  const focusPillars = [
    {
      title: "GRAPHIC DESIGN",
      subtitle: "Brand & Ad Visuals",
      desc: "Clean, eye-catching static visuals and marketing collateral.",
      icon: Palette,
    },
    {
      title: "VIDEO EDITING",
      subtitle: "Short-Form & Motion",
      desc: "Dynamic cuts, kinetic text, audio sync, and motion effects.",
      icon: Video,
    },
    {
      title: "AI WORKFLOWS",
      subtitle: "Enhanced Production",
      desc: "AI image/video generation, enhancement, and lip-sync integration.",
      icon: Sparkles,
    },
    {
      title: "CREATIVE STRATEGY",
      subtitle: "Engagement-Focused",
      desc: "Turning concepts into clear, engaging content built to hold attention.",
      icon: Wand2,
    },
  ];

  return (
    <section id="about" className="relative py-24 md:py-32 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[500px] w-full max-w-7xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-primary/10 via-accent/5 to-transparent blur-3xl opacity-50" />

      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="About Me"
          title={
            <>
              CREATIVE THINKING.<br />
              <span className="text-gradient-accent">VISUAL EXECUTION.</span>
            </>
          }
        />

        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] items-center">
          {/* Personal Portrait Visual */}
          <motion.div
            {...getSlideIn(shouldReduceMotion, "left", 0, 0.6)}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <div className="group relative overflow-hidden rounded-3xl glass-strong border border-white/10 shadow-2xl p-3 bg-gradient-to-b from-white/[0.06] to-white/[0.01]">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-neutral-900">
                <img
                  src={francisImg}
                  alt="Francis Galang — Graphic Designer & Video Editor"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Overlaid Badges on Portrait */}
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-400 backdrop-blur-md mb-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Available for Work & Collaborations
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">Francis Galang</h3>
                  <p className="text-xs text-muted-foreground">Graphic Designer & Video Editor</p>
                </div>
              </div>
            </div>

            {/* Subtle glow orb under card */}
            <div className="pointer-events-none absolute -bottom-6 -right-6 -z-10 h-48 w-48 rounded-full bg-primary/20 blur-3xl" />
          </motion.div>

          {/* Bio & Professional Statement */}
          <motion.div
            {...getSlideIn(shouldReduceMotion, "right", 0.08, 0.6)}
            className="flex flex-col justify-center space-y-6"
          >
            <div className="glass-strong rounded-3xl border border-white/10 p-8 sm:p-10 shadow-xl space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
                  Professional Profile
                </span>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white leading-tight">
                  CREATIVE THINKING.<br />
                  <span className="text-gradient-accent">VISUAL EXECUTION.</span>
                </h3>
              </div>

              <p className="text-base sm:text-lg leading-relaxed text-muted-foreground/90 font-normal">
                I’m Francis, a Graphic Designer and Video Editor focused on creating modern visual content for brands, businesses, and digital platforms. I enjoy turning ideas, raw footage, and creative concepts into polished visuals that are clear, engaging, and built to capture attention.
              </p>

              {/* Core Disciplines List */}
              <div className="pt-4 border-t border-white/10">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/70 mb-3">
                  Core Skills & Capabilities
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {disciplines.map((d, i) => (
                    <motion.div
                      key={d}
                      {...getFadeUp(shouldReduceMotion, i * 0.04, 0.35, 10)}
                      className="flex items-center gap-2 rounded-xl glass px-3 py-2 text-xs font-medium text-white/90 border border-white/5"
                    >
                      <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{d}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Pillars of Focus */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {focusPillars.map((p, i) => (
                <motion.div
                  key={p.title}
                  {...getFadeUp(shouldReduceMotion, 0.12 + i * 0.06, 0.45, 14)}
                  className="group rounded-2xl glass p-4 border border-white/5 transition-all duration-300 hover:border-primary/40 hover:bg-white/[0.04]"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 mb-3 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                    <p.icon className="h-4 w-4" />
                  </div>
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white group-hover:text-primary transition-colors">
                    {p.title}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground font-normal line-clamp-2">
                    {p.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Before / After Transformation Section ---------------- */
function BeforeAfterSection() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const [activeTab, setActiveTab] = useState(0);
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 - 100
  const [isDragging, setIsDragging] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(6);

  const containerRef = useRef<HTMLDivElement>(null);
  const afterVideoRef = useRef<HTMLVideoElement>(null);
  const beforeVideoRef = useRef<HTMLVideoElement>(null);

  const showcases = [
    {
      id: "ugc",
      category: "UGC Video Ads",
      mediaType: "video" as const,
      aspectRatio: "9:16",
      formatBadge: "9:16 Vertical Video · 6s Ad Cut",
      icon: Video,
      title: "Raw Creator Clip → High-Converting UGC Ad",
      description:
        "Transformed ungraded, unedited smartphone footage of a skincare creator into a thumb-stopping Reels & TikTok ad with warm color grading, tight punch-cut pacing, scroll-stopping hooks, and dynamic captions.",
      beforeLabel: "Before · Raw Clip",
      afterLabel: "After · UGC Ad",
      beforeSrc: "/transformations/ugc-before.mp4",
      afterSrc: "/transformations/ugc-after.mp4",
      beforePoster: "/transformations/ugc-before-poster.jpg",
      afterPoster: "/transformations/ugc-after-poster.jpg",
      beforeNotes: [
        "Flat ungraded bathroom lighting",
        "Loose static smartphone framing",
        "No hook, captions, or product CTA",
      ],
      afterNotes: [
        "Warm skin-true commercial grade",
        "Tight punch-in cuts & synced captions",
        "Native Reels hook & product tag",
      ],
      highlights: [
        "3-Second Scroll-Stopping Hook Framing",
        "Skin-Flattering Color & Exposure Grade",
        "Beat-Synced Dynamic Social Captions",
        "Native Reels/TikTok Conversion Tag",
      ],
    },
    {
      id: "graphic",
      category: "Graphic Design",
      mediaType: "image" as const,
      aspectRatio: "4:3",
      formatBadge: "4:3 Campaign Poster · Print & Social",
      icon: Palette,
      title: "Cluttered Amateur Flyer → Editorial Brand Design",
      description:
        "Redesigned an overcrowded, poorly balanced promotional layout into a cohesive specialty coffee campaign with deliberate typographic hierarchy, balanced negative space, and refined tonal harmony.",
      beforeLabel: "Before · Amateur Layout",
      afterLabel: "After · Brand Redesign",
      beforeSrc: "/transformations/graphic-before.jpg",
      afterSrc: "/transformations/graphic-after.jpg",
      beforeNotes: [
        "Clashing borders & boxed stickers",
        "Crowded, unbalanced typography",
        "Flat contrast with weak legibility",
      ],
      afterNotes: [
        "Editorial serif & tracked sans hierarchy",
        "Warm espresso tonal color harmony",
        "Intentional whitespace & clean grid",
      ],
      highlights: [
        "Editorial Visual Hierarchy & Type Pairing",
        "Balanced Whitespace & Grid Alignment",
        "Rich Color Grading & Contrast Control",
        "Cohesive Commercial Brand Positioning",
      ],
    },
    {
      id: "product",
      category: "Product Ad Creative",
      mediaType: "image" as const,
      aspectRatio: "4:3",
      formatBadge: "4:3 Paid Social · Performance Static",
      icon: Wand2,
      title: "Plain Product Photo → Studio Performance Ad",
      description:
        "Elevated a dull, unretouched tabletop smartphone snapshot into a studio-grade paid social creative with sculpted lighting, natural depth shadows, clear benefit callouts, and conversion-focused typography.",
      beforeLabel: "Before · Raw Snapshot",
      afterLabel: "After · Studio Ad",
      beforeSrc: "/transformations/product-before.jpg",
      afterSrc: "/transformations/product-after.jpg",
      beforeNotes: [
        "Dull fluorescent flat exposure",
        "No depth contrast or lighting polish",
        "Zero value props or conversion hierarchy",
      ],
      afterNotes: [
        "Sculpted studio light & micro-detail",
        "Clean scannable benefit callouts",
        "Verified social proof & launch CTA",
      ],
      highlights: [
        "Studio Lighting Sculpt & Surface Retouching",
        "Clean Benefit Callout Architecture",
        "Social Proof & Conversion Offer Strip",
        "Feed-Ready Visual Contrast & Polish",
      ],
    },
    {
      id: "motion",
      category: "Motion & Short-Form",
      mediaType: "video" as const,
      aspectRatio: "9:16",
      formatBadge: "9:16 Vertical Reel · 6s Motion Cut",
      icon: Film,
      title: "Static Raw Footage → Dynamic Short-Form Edit",
      description:
        "Turned a flat, low-energy raw rooftop clip into an energetic short-form motion piece using beat-synced zoom ramps, bold kinetic typography, animated pace telemetry UI, and punchy editorial grading.",
      beforeLabel: "Before · Flat Static Clip",
      afterLabel: "After · Motion Edit",
      beforeSrc: "/transformations/motion-before.mp4",
      afterSrc: "/transformations/motion-after.mp4",
      beforePoster: "/transformations/motion-before-poster.jpg",
      afterPoster: "/transformations/motion-after-poster.jpg",
      beforeNotes: [
        "Static single-frame lockoff",
        "Washed-out desaturated flat profile",
        "No kinetic titles or pacing rhythm",
      ],
      afterNotes: [
        "Beat-synced zoom ramps & reframing",
        "Kinetic sky-locked editorial titles",
        "Animated pace HUD & punchy grade",
      ],
      highlights: [
        "Dynamic Zoom Ramps & Rhythm Pacing",
        "Kinetic Typography Locked to Negative Space",
        "Clean Animated Telemetry & Callout UI",
        "High-Contrast Athletic Editorial Grade",
      ],
    },
  ];

  const current = showcases[activeTab];
  const isVideo = current.mediaType === "video";

  // Synchronize dual video playback on tab mount & reduced-motion preference
  useEffect(() => {
    setVideoTime(0);
    setVideoDuration(6);

    if (!isVideo) {
      setIsPlaying(false);
      return;
    }

    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl) return;

    try {
      afterEl.muted = true;
      beforeEl.muted = true;
      afterEl.currentTime = 0;
      beforeEl.currentTime = 0;
    } catch {
      // ignore unsupported media seeks
    }

    if (shouldReduceMotion) {
      try {
        afterEl.pause?.();
        beforeEl.pause?.();
      } catch {
        // ignore pause errors
      }
      setIsPlaying(false);
      return;
    }

    let cancelled = false;
    const startSynced = async () => {
      try {
        afterEl.muted = true;
        beforeEl.muted = true;
        const p1 = afterEl.play?.();
        const p2 = beforeEl.play?.();
        await Promise.all([
          p1 && typeof p1.then === "function" ? p1.catch(() => {}) : Promise.resolve(),
          p2 && typeof p2.then === "function" ? p2.catch(() => {}) : Promise.resolve(),
        ]);
        if (!cancelled && !afterEl.paused) {
          setIsPlaying(true);
        }
      } catch {
        if (!cancelled) setIsPlaying(false);
      }
    };
    startSynced();

    return () => {
      cancelled = true;
      try {
        afterEl.pause?.();
        beforeEl.pause?.();
      } catch {
        // ignore cleanup pause errors
      }
    };
  }, [activeTab, isVideo, shouldReduceMotion]);

  const togglePlayPause = () => {
    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl) return;

    if (isPlaying) {
      try {
        afterEl.pause?.();
        beforeEl.pause?.();
      } catch {
        // ignore pause errors
      }
      setIsPlaying(false);
    } else {
      try {
        afterEl.muted = true;
        beforeEl.muted = true;
        beforeEl.currentTime = afterEl.currentTime;
        const p1 = afterEl.play?.();
        const p2 = beforeEl.play?.();
        if (p1 && typeof p1.catch === "function") p1.catch(() => {});
        if (p2 && typeof p2.catch === "function") p2.catch(() => {});
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const restartVideos = () => {
    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl || !beforeEl) return;

    try {
      afterEl.muted = true;
      beforeEl.muted = true;
      afterEl.currentTime = 0;
      beforeEl.currentTime = 0;
      setVideoTime(0);
      const p1 = afterEl.play?.();
      const p2 = beforeEl.play?.();
      if (p1 && typeof p1.catch === "function") p1.catch(() => {});
      if (p2 && typeof p2.catch === "function") p2.catch(() => {});
      setIsPlaying(true);
    } catch {
      // ignore restart errors
    }
  };

  const handleVideoSeek = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(nextTime, videoDuration || 6));
    setVideoTime(clamped);
    try {
      if (afterVideoRef.current) afterVideoRef.current.currentTime = clamped;
      if (beforeVideoRef.current) beforeVideoRef.current.currentTime = clamped;
    } catch {
      // ignore seek errors
    }
  };

  const handleAfterTimeUpdate = () => {
    const afterEl = afterVideoRef.current;
    const beforeEl = beforeVideoRef.current;
    if (!afterEl) return;

    const t = afterEl.currentTime || 0;
    setVideoTime(t);
    if (afterEl.duration && Number.isFinite(afterEl.duration)) {
      setVideoDuration(afterEl.duration);
    }
    if (beforeEl && Math.abs((beforeEl.currentTime || 0) - t) > 0.08) {
      try {
        beforeEl.currentTime = t;
      } catch {
        // ignore drift sync errors
      }
    }
  };

  // Mouse / touch position calculator for slider
  const updateSliderPos = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width) return;
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.round((x / rect.width) * 100);
    setSliderPos(percent);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    updateSliderPos(e.clientX);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture fallback
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      updateSliderPos(e.clientX);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore pointer release fallback
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSliderPos((prev) => Math.max(0, prev - 5));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setSliderPos((prev) => Math.min(100, prev + 5));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSliderPos(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setSliderPos(100);
    }
  };

  // Time-synced cues for UGC & Motion overlays (6s loop)
  const ugcStep = videoTime < 2.0 ? 0 : videoTime < 4.1 ? 1 : 2;
  const ugcHooks = [
    "POV: You cut your morning routine down to 20 seconds",
    "Zero sticky residue — absorbs before SPF",
    "12-hour barrier glow with just three drops",
  ];
  const ugcCaptions = [
    { lead: "I stopped layering", highlight: "five serums", tail: "every morning." },
    { lead: "Three drops of", highlight: "Barrier C", tail: "right after cleansing." },
    { lead: "Look at that", highlight: "natural glow", tail: "— zero filter." },
  ];

  const motionStep = videoTime < 1.5 ? 0 : videoTime < 3.1 ? 1 : videoTime < 4.6 ? 2 : 3;
  const motionTitles = [
    { top: "BUILT FOR", bottom: "THE DAWN." },
    { top: "PACE", bottom: "LOCKED IN." },
    { top: "ZERO", bottom: "EXCUSES." },
    { top: "OWN THE", bottom: "ROOFTOP." },
  ];
  const motionPaces = ["4:58", "4:52", "4:46", "4:41"];
  const motionSubtitles = [
    "Quiet city. Clean cadence.",
    "Every mile builds rhythm.",
    "Hold form through the final split.",
    "Consistency outperforms intensity.",
  ];
  const progressPct = Math.min(100, Math.max(0, (videoTime / (videoDuration || 6)) * 100));

  const formatSec = (s: number) => `0:0${Math.min(6, Math.floor(s))}`;

  // Category-specific razor-sharp HTML/CSS overlays for the AFTER layer
  const renderAfterOverlay = () => {
    if (current.id === "ugc") {
      const cap = ugcCaptions[ugcStep];
      return (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
          {/* Top-right subtle Reels hook safe area */}
          <div className="pt-9 flex justify-center">
            <div className="max-w-[88%] rounded-lg bg-white/95 px-3 py-1.5 text-center shadow-[0_6px_20px_rgba(0,0,0,0.32)]">
              <p className="text-[11px] sm:text-xs font-bold leading-snug tracking-tight text-neutral-950">
                {ugcHooks[ugcStep]}
              </p>
            </div>
          </div>

          {/* Lower third: dynamic social captions + clean native product card */}
          <div className="space-y-3">
            <div className="bg-gradient-to-t from-black/80 via-black/40 to-transparent -mx-5 -mb-5 px-5 pt-10 pb-10">
              <div className="mb-3 text-center">
                <span className="inline-block rounded-md bg-black/75 px-2.5 py-1 text-[13px] sm:text-sm font-extrabold leading-snug tracking-tight text-white shadow-lg">
                  {cap.lead}{" "}
                  <span className="text-amber-300 underline decoration-amber-300/60 underline-offset-2">
                    {cap.highlight}
                  </span>{" "}
                  {cap.tail}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-neutral-950/85 backdrop-blur-md border border-white/15 px-3 py-2 shadow-xl">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                    Soléa Skincare
                  </div>
                  <div className="truncate text-xs font-semibold text-white">
                    Barrier C Serum · 30ml
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-950">
                  Shop Now
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (current.id === "graphic") {
      return (
        <div className="pointer-events-none absolute inset-0">
          {/* Subtle left editorial gradient scrim for crisp WCAG AA readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d0b09]/90 via-[#0d0b09]/52 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b09]/70 via-transparent to-[#0d0b09]/35" />

          <div className="relative flex h-full w-full flex-col justify-between p-5 sm:p-8">
            {/* Top editorial masthead */}
            <div className="flex items-center justify-between pt-5 sm:pt-0">
              <div className="space-y-0.5">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d6b98c]">
                  Kōhī Roastery · Kyoto
                </p>
                <p className="text-[9px] uppercase tracking-[0.22em] text-stone-300/75">
                  Autumn Harvest · Lot 04
                </p>
              </div>
            </div>

            {/* Middle editorial typography locked to left negative space */}
            <div className="max-w-[56%] sm:max-w-[52%] space-y-2.5 sm:space-y-3.5">
              <h4 className="font-display text-3xl sm:text-5xl font-light leading-[0.95] tracking-tight text-[#f7f2ea]">
                Single Origin
                <span className="block italic text-[#d8b482]">Reserve.</span>
              </h4>
              <div className="h-px w-12 bg-[#d8b482]/70" />
              <p className="text-[10px] sm:text-xs leading-relaxed text-stone-200/85 font-normal">
                Hand-roasted in micro-batches for a velvet pour-over finish.
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.18em] text-[#e8d6bc]">
                <span>Dark Cacao</span>
                <span className="text-[#d8b482]/60">·</span>
                <span>Hazelnut</span>
                <span className="text-[#d8b482]/60">·</span>
                <span>Blood Orange</span>
              </div>
            </div>

            {/* Bottom refined print-style footer */}
            <div className="flex items-end justify-between border-t border-white/15 pt-3">
              <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-stone-300/80">
                250g Whole Bean · Washed Process
              </span>
              <span className="border border-[#d8b482]/60 bg-[#0d0b09]/70 px-3 py-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f5e7cf]">
                Order Roast
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (current.id === "product") {
      return (
        <div className="pointer-events-none absolute inset-0">
          {/* Subtle top & bottom framing scrims preserving product studio clarity */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/75" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/35" />

          <div className="relative flex h-full w-full flex-col justify-between p-4 sm:p-7">
            {/* Top-left brand + verified social proof */}
            <div className="flex items-start justify-between gap-4 pt-6 sm:pt-2">
              <div className="space-y-1">
                <div className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.26em] text-white">
                  Aura Studio Pro
                </div>
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-amber-200/95">
                  <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                  <span>4.9 · 2,400+ Reviews</span>
                </div>
              </div>
            </div>

            {/* Clean side benefit callouts arranged in open backdrop space */}
            <div className="my-auto flex items-center justify-between gap-3">
              <div className="space-y-2 sm:space-y-2.5 max-w-[42%]">
                <div className="border-l-2 border-amber-300/80 bg-black/55 backdrop-blur-sm pl-2.5 pr-3 py-1.5">
                  <div className="text-xs sm:text-sm font-bold text-white tabular-nums">40H Battery</div>
                  <div className="text-[9px] sm:text-[10px] text-stone-300">Adaptive Hybrid ANC</div>
                </div>
                <div className="border-l-2 border-white/50 bg-black/55 backdrop-blur-sm pl-2.5 pr-3 py-1.5">
                  <div className="text-xs sm:text-sm font-bold text-white tabular-nums">240g Titanium</div>
                  <div className="text-[9px] sm:text-[10px] text-stone-300">Zero-Clamp Comfort</div>
                </div>
              </div>

              <div className="hidden sm:block text-right">
                <div className="border-r-2 border-amber-300/80 bg-black/55 backdrop-blur-sm pr-2.5 pl-3 py-1.5">
                  <div className="text-xs sm:text-sm font-bold text-white tabular-nums">10-Min Charge</div>
                  <div className="text-[9px] sm:text-[10px] text-stone-300">6 Hours Playback</div>
                </div>
              </div>
            </div>

            {/* Bottom studio performance ad conversion bar */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-neutral-950/85 backdrop-blur-md border border-white/15 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div>
                <div className="text-[11px] sm:text-sm font-bold tracking-tight text-white">
                  Studio-Grade Sound. Total Silence.
                </div>
                <div className="text-[9px] sm:text-[11px] text-stone-300">
                  Launch Offer · Free 2-Day Shipping & 30-Day Trial
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-950">
                Shop Now
              </span>
            </div>
          </div>
        </div>
      );
    }

    // Motion & Short-Form ("motion")
    const titleCue = motionTitles[motionStep];
    return (
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
        {/* Top sky-locked kinetic editorial typography */}
        <div className="pt-9 space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.26em] text-amber-300 drop-shadow">
            <span>EP. 04</span>
            <span className="h-px w-5 bg-amber-300/80" />
            <span>CITY RUN CLUB</span>
          </div>
          <div
            key={motionStep}
            className="font-display text-3xl sm:text-4xl font-bold uppercase leading-[0.9] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] transition-all duration-200"
          >
            <div>{titleCue.top}</div>
            <div className="text-amber-300">{titleCue.bottom}</div>
          </div>
        </div>

        {/* Lower kinetic UI telemetry card + beat-synced caption */}
        <div className="-mx-5 -mb-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-5 pt-10 pb-10 space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-neutral-950/80 backdrop-blur-md border border-white/15 px-3 py-2">
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                Live Split
              </div>
              <div className="font-mono text-sm font-bold text-white tabular-nums">
                {motionPaces[motionStep]} <span className="text-[10px] font-normal text-stone-400">/ km</span>
              </div>
            </div>
            <div className="h-6 w-px bg-white/15" />
            <div className="text-right">
              <div className="text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                Cadence
              </div>
              <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                176 <span className="text-[10px] font-normal text-stone-400">spm</span>
              </div>
            </div>
          </div>

          <div className="text-center">
            <span className="inline-block rounded bg-black/80 px-2.5 py-1 text-xs font-bold tracking-tight text-white">
              {motionSubtitles[motionStep]}
            </span>
          </div>

          {/* Animated rhythm progress bar */}
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full bg-amber-300 transition-[width] duration-150 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  // Category-specific authentic BEFORE overlay (amateur cluttered flyer ONLY for graphic; raw clean footage/photo for others)
  const renderBeforeOverlay = () => {
    if (current.id === "graphic") {
      return (
        <div className="pointer-events-none absolute inset-0 p-3 sm:p-5">
          {/* Deliberately amateur, cluttered, poorly balanced flyer layout */}
          <div className="h-full w-full border-4 border-dashed border-yellow-300/80 p-2.5 sm:p-4 flex flex-col justify-between bg-black/15">
            <div className="flex items-start justify-between gap-2 pt-7 sm:pt-6">
              <div className="bg-red-600 text-yellow-200 px-2 py-1 text-[10px] sm:text-xs font-black uppercase tracking-normal -rotate-2 shadow">
                HOT NEW COFFEE!!
              </div>
              <div className="bg-yellow-300 text-red-700 border-2 border-red-600 px-2 py-0.5 text-[10px] sm:text-xs font-extrabold rotate-3">
                20% OFF TODAY!
              </div>
            </div>

            <div className="space-y-1 bg-white/80 text-neutral-900 px-2.5 py-2 max-w-[78%] border-2 border-neutral-800">
              <div className="text-xs sm:text-base font-extrabold leading-tight font-sans">
                FRESH ROASTED COFFEE BEANS AVAILABLE NOW
              </div>
              <div className="text-[9px] sm:text-[11px] font-semibold text-red-700 leading-tight">
                Best Taste • Great Aroma • Dark Chocolate & Nuts Flavor!
              </div>
              <div className="text-[9px] sm:text-[10px] text-neutral-700">
                Visit our shop or call us today for limited promo discount!!
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold">
              <span className="bg-blue-700 text-white px-2 py-0.5">BUY NOW!!</span>
              <span className="bg-black/75 text-yellow-300 px-2 py-0.5">www.kohi-coffee-shop.com</span>
            </div>
          </div>
        </div>
      );
    }

    // UGC, Product, and Motion "Before" states stay genuinely raw, clean, and unedited
    return null;
  };

  return (
    <section
      id="transformations"
      className="relative py-24 md:py-32 overflow-hidden bg-neutral-950/60 border-y border-white/5"
    >
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[600px] w-full max-w-7xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-primary/10 via-accent/5 to-transparent blur-3xl opacity-60" />

      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="Interactive Showcase"
          title={
            <>
              FROM RAW MATERIAL
              <br />
              <span className="text-gradient-accent">TO FINAL CREATIVE.</span>
            </>
          }
          subtitle="Slide across each real-world production piece to compare raw unedited inputs against the finished commercial output."
        />

        {/* Category Tabs Selector */}
        <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
          {showcases.map((sc, idx) => {
            const Icon = sc.icon;
            const isActive = activeTab === idx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setActiveTab(idx);
                  setSliderPos(50);
                }}
                className={`group inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-primary to-accent text-white shadow-glow"
                    : "glass text-muted-foreground hover:bg-white/10 hover:text-white border border-white/5"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-white" : "text-primary"}`} />
                <span>{sc.category}</span>
              </button>
            );
          })}
        </div>

        {/* Main Interactive Grid */}
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] items-center">
          {/* Left Column: Native-Ratio Interactive Before / After Stage */}
          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="space-y-4"
          >
            {/* Stage wrapper keeps 9:16 vertical videos centered & crisp and 4:3 images full-width */}
            <div
              className={
                isVideo
                  ? "relative mx-auto w-full rounded-3xl border border-white/10 bg-neutral-950/80 p-4 sm:p-6 flex flex-col items-center justify-center"
                  : "w-full"
              }
            >
              {/* Interactive Slider Frame locked to exact native aspect ratio */}
              <div
                ref={containerRef}
                role="slider"
                tabIndex={0}
                aria-label={`${current.category} Before and After comparison`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={sliderPos}
                onKeyDown={handleSliderKeyDown}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className={`relative overflow-hidden rounded-2xl border border-white/15 bg-neutral-900 shadow-2xl select-none cursor-ew-resize group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isVideo
                    ? "aspect-[9/16] w-full max-w-[320px] sm:max-w-[355px]"
                    : "aspect-[4/3] w-full"
                }`}
              >
                {/* AFTER (FINAL CREATIVE) LAYER */}
                <div className="absolute inset-0 h-full w-full">
                  {isVideo ? (
                    <video
                      ref={afterVideoRef}
                      src={current.afterSrc}
                      poster={current.afterPoster}
                      playsInline
                      loop
                      preload="metadata"
                      onTimeUpdate={handleAfterTimeUpdate}
                      onLoadedMetadata={(e) => {
                        const dur = e.currentTarget.duration;
                        if (dur && Number.isFinite(dur)) setVideoDuration(dur);
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={current.afterSrc}
                      alt={`${current.title} — Final Creative`}
                      className="h-full w-full object-cover"
                    />
                  )}

                  {renderAfterOverlay()}

                  {/* Crisp After Label */}
                  <div className="pointer-events-none absolute top-3 right-3 z-10">
                    <span className="inline-block rounded-md bg-neutral-950/80 backdrop-blur-md border border-emerald-400/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                      {current.afterLabel}
                    </span>
                  </div>
                </div>

                {/* BEFORE (RAW) LAYER — Pixel-locked CSS clipPath */}
                <div
                  data-testid="before-after-raw-layer"
                  className="absolute inset-0 z-10 h-full w-full overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  {isVideo ? (
                    <video
                      ref={beforeVideoRef}
                      src={current.beforeSrc}
                      poster={current.beforePoster}
                      playsInline
                      loop
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={current.beforeSrc}
                      alt={`${current.title} — Raw Material`}
                      className="h-full w-full object-cover"
                    />
                  )}

                  {renderBeforeOverlay()}

                  {/* Crisp Before Label */}
                  <div className="pointer-events-none absolute top-3 left-3 z-10">
                    <span className="inline-block rounded-md bg-neutral-950/80 backdrop-blur-md border border-amber-400/35 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                      {current.beforeLabel}
                    </span>
                  </div>
                </div>

                {/* SLIDER HANDLE LINE & THUMB */}
                <div
                  className="absolute inset-y-0 z-20 pointer-events-none -translate-x-1/2"
                  style={{ left: `${sliderPos}%` }}
                >
                  <div className="h-full w-0.5 bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-1/2 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-neutral-950/95 border border-primary text-white shadow-glow transition-transform duration-200 group-hover:scale-105">
                    <ChevronsLeftRight className="h-4 w-4 text-primary" />
                  </div>
                </div>

                {/* Subtle Drag Prompt */}
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-neutral-950/75 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-medium text-white/80 whitespace-nowrap">
                    <SlidersHorizontal className="h-3 w-3 text-primary" /> Drag to compare
                  </span>
                </div>
              </div>

              {/* Synchronized Video Playback Controls (for Video Categories) */}
              {isVideo && (
                <div className="mt-4 flex w-full max-w-[355px] items-center gap-2.5 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? "Pause comparison video" : "Play comparison video"}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={restartVideos}
                    aria-label="Restart comparison video"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={videoDuration || 6}
                    step={0.05}
                    value={Math.min(videoTime, videoDuration || 6)}
                    onChange={(e) => handleVideoSeek(parseFloat(e.target.value))}
                    aria-label="Seek comparison video timeline"
                    className="h-1 flex-1 cursor-pointer accent-primary"
                  />

                  <span className="shrink-0 font-mono text-[11px] text-stone-300 tabular-nums">
                    {formatSec(videoTime)} / {formatSec(videoDuration)}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Position Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSliderPos(100)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    sliderPos === 100
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                      : "glass text-muted-foreground hover:text-white"
                  }`}
                >
                  Show Raw (Before)
                </button>
                <button
                  type="button"
                  onClick={() => setSliderPos(50)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    sliderPos === 50
                      ? "bg-primary/20 text-primary border border-primary/40"
                      : "glass text-muted-foreground hover:text-white"
                  }`}
                >
                  50/50 Split
                </button>
                <button
                  type="button"
                  onClick={() => setSliderPos(0)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    sliderPos === 0
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "glass text-muted-foreground hover:text-white"
                  }`}
                >
                  Final Creative (After)
                </button>
              </div>

              <div className="text-xs font-semibold text-primary font-mono tabular-nums hidden sm:block">
                {sliderPos}% Before · {100 - sliderPos}% After
              </div>
            </div>
          </motion.div>

          {/* Right Column: Key Improvements & Transformation Breakdown */}
          <motion.div
            key={current.id + "-details"}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6"
          >
            <div className="glass-strong rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                    Transformation Breakdown
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-stone-400">
                    {current.formatBadge}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold text-white">
                  {current.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground font-normal">
                  {current.description}
                </p>
              </div>

              {/* Before vs After Contrast Comparison Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-white/[0.02] border border-amber-500/20 p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Before (Raw)
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-muted-foreground">
                    {current.beforeNotes.map((n) => (
                      <li key={n} className="flex items-start gap-1.5 leading-snug">
                        <span className="mt-0.5 text-amber-400/80">•</span>
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-white/[0.02] border border-emerald-500/20 p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    After (Final)
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-white/90 font-medium">
                    {current.afterNotes.map((n) => (
                      <li key={n} className="flex items-start gap-1.5 leading-snug">
                        <Check className="mt-0.5 h-3 w-3 text-emerald-400 shrink-0" />
                        <span>{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Specific Techniques Applied */}
              <div className="pt-2 border-t border-white/10">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/70 mb-3">
                  Key Enhancements Applied
                </div>
                <div className="space-y-2">
                  {current.highlights.map((h) => (
                    <div key={h} className="flex items-center gap-2.5 text-xs font-medium text-white/90">
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                        <Check className="h-3 w-3" />
                      </div>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <a
                  href="#contact"
                  className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-primary via-stone-500 to-accent px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-glow transition duration-300 hover:shadow-glow-purple"
                >
                  <Zap className="h-4 w-4 text-white transition-transform group-hover:rotate-12" />
                  <span>Request Custom Creative Edit</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Experience & Education ---------------- */
function Experience() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const exp = [
    {
      role: "Graphic Designer & Video Editor",
      org: "Remote / Work From Home",
      period: "Present",
      bullets: [
        "Created graphic designs for brands and campaigns",
        "Edited videos using AI-generated assets",
        "Produced engaging UGC advertisements",
        "Integrated B-roll footage and motion graphics",
        "Applied client revisions with fast turnaround",
        "Delivered social media advertising content",
      ],
    },
    {
      role: "Office Clerk",
      org: "PhilHealth Insurance Corporation",
      period: "Previous",
      bullets: [
        "Accurate data entry & recordkeeping",
        "File management and documentation",
        "Administrative support",
        "Communication with supervisors",
        "Status reporting and follow-ups",
      ],
    },
    {
      role: "Office Staff",
      org: "Land Transportation Office (LTO)",
      period: "Previous",
      bullets: [
        "Technical support to office staff",
        "Computer troubleshooting",
        "Software installation and updates",
        "System maintenance",
        "General IT assistance",
      ],
    },
  ];
  return (
    <section id="experience" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="Journey"
          title={<>Experience <span className="text-gradient-accent">& Education</span></>}
          subtitle="A path shaped by design, discipline, and a curiosity for what's next."
        />
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="mb-6 flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground">
              <Briefcase className="h-4 w-4 text-primary" /> Work Experience
            </div>
            <div className="relative space-y-5 border-l border-white/10 pl-6">
              {exp.map((e, i) => (
                <motion.div
                  key={e.role + i}
                  {...getSlideIn(shouldReduceMotion, "left", i * 0.08, 0.55)}
                  className="relative"
                >
                  <span className="absolute -left-[31px] top-4 h-3 w-3 rounded-full bg-gradient-to-br from-primary to-accent shadow-glow" />
                  <div className="glass-strong rounded-3xl p-6 md:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-xl font-semibold">{e.role}</h3>
                        <div className="text-sm text-muted-foreground">{e.org}</div>
                      </div>
                      <span className="rounded-full glass px-3 py-1 text-xs text-muted-foreground">{e.period}</span>
                    </div>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {e.bullets.map((b) => (
                        <li key={b} className="flex gap-2 text-sm text-muted-foreground">
                          <span className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full bg-primary" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-6 flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground">
              <GraduationCap className="h-4 w-4 text-accent" /> Education
            </div>
            <motion.div
              {...getSlideIn(shouldReduceMotion, "right", 0.1, 0.55)}
              className="glass-strong overflow-hidden rounded-3xl p-8"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="font-display text-2xl font-semibold">Bachelor of Science in Information Technology</h3>
              <div className="mt-1 text-muted-foreground">Samar College</div>
              <div className="mt-3 inline-block rounded-full glass px-3 py-1 text-xs">2014 – 2017</div>
              <div className="mt-6 rounded-2xl bg-white/[0.02] p-5 text-sm text-muted-foreground">
                A foundation in technology and problem-solving that fuels a disciplined,
                systems-minded approach to creative work.
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Skills ---------------- */
function Skills() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const skills = [
    "Graphic Design", "Video Editing", "AI Content Creation", "AI Prompt Engineering",
    "AI Image Editing", "AI Video Editing", "Lip Sync", "Motion Graphics",
    "Visual Effects", "UGC Ad Creation", "Short-form Video Editing", "CapCut",
    "Creative Storytelling", "Microsoft Office", "Google Workspace",
    "Data Entry", "File Management", "Technical Support",
  ];
  return (
    <section id="skills" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="Capabilities"
          title={<>Skills <span className="text-gradient-accent">& Craft</span></>}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {skills.map((s, i) => (
            <motion.div
              key={s}
              {...getFadeUp(shouldReduceMotion, (i % 6) * 0.04, 0.45, 18)}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group relative overflow-hidden rounded-2xl glass p-4 text-center transition hover:border-primary/40 hover:bg-primary/5"
            >
              <div className="absolute inset-x-0 -bottom-8 h-16 bg-gradient-to-t from-primary/30 to-transparent opacity-0 blur-xl transition group-hover:opacity-100" />
              <div className="relative text-sm font-medium">{s}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Services ---------------- */
function Services() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const services = [
    {
      num: "01",
      icon: Video,
      title: "SHORT-FORM VIDEO EDITING",
      desc: "Turning raw footage into engaging videos for TikTok, Instagram Reels, and YouTube Shorts.",
      tag: "TikTok • Reels • Shorts",
      gradient: "from-amber-500/20 via-stone-500/10 to-primary/20",
    },
    {
      num: "02",
      icon: Palette,
      title: "GRAPHIC DESIGN",
      desc: "Creating clean, modern, and attention-grabbing visuals for brands and digital platforms.",
      tag: "Branding • Social • Digital Assets",
      gradient: "from-stone-500/20 via-stone-500/10 to-accent/20",
    },
    {
      num: "03",
      icon: Megaphone,
      title: "UGC AD EDITING",
      desc: "Transforming raw UGC footage into polished and engaging advertising creatives.",
      tag: "Hooks • Subtitles • Conversions",
      gradient: "from-emerald-500/20 via-teal-500/10 to-primary/20",
    },
    {
      num: "04",
      icon: Share2,
      title: "SOCIAL MEDIA CREATIVE CONTENT",
      desc: "Designing content that helps brands maintain a consistent and professional online presence.",
      tag: "Feeds • Stories • Brand Presence",
      gradient: "from-amber-500/20 via-orange-500/10 to-accent/20",
    },
    {
      num: "05",
      icon: ShoppingBag,
      title: "PRODUCT AD CREATIVES",
      desc: "Creating visually focused advertisements designed to capture attention and communicate product benefits clearly.",
      tag: "E-Commerce • Meta Ads • Benefits",
      gradient: "from-rose-500/20 via-stone-500/10 to-primary/20",
    },
  ];

  return (
    <section id="services" className="relative py-24 md:py-32 overflow-hidden">
      {/* Background ambient glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[800px] rounded-full bg-primary/10 blur-[140px]" />

      <div className="relative mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="Services & Capabilities"
          title={<>What I <span className="text-gradient">Can Do For Clients</span></>}
          subtitle="Focused, high-impact creative production services built for digital brands and social channels."
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <motion.div
              key={s.title}
              {...getFadeUp(shouldReduceMotion, i * 0.08, 0.55, 28)}
              whileHover={{ y: -6, transition: { duration: 0.3, ease: "easeOut" } }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl glass-strong border border-white/10 p-7 transition-all duration-300 hover:border-primary/40 hover:shadow-2xl ${
                i === 4 ? "md:col-span-2 lg:col-span-1" : ""
              }`}
            >
              {/* Subtle spotlight gradient on hover */}
              <div
                className={`pointer-events-none absolute -inset-24 rounded-full bg-gradient-to-br ${s.gradient} opacity-0 blur-3xl transition duration-500 group-hover:opacity-100`}
              />

              <div className="relative z-10">
                {/* Icon & Index Badge */}
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] p-2.5 text-primary ring-1 ring-white/10 transition-all duration-500 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white group-hover:shadow-glow">
                    <s.icon className="h-5 w-5 transition-transform duration-500 group-hover:rotate-6" />
                  </div>
                  <span className="font-display text-[11px] font-bold tracking-widest text-muted-foreground/50 uppercase">
                    {s.num}
                  </span>
                </div>

                {/* Service Title */}
                <h3 className="font-display text-base font-bold tracking-tight text-white group-hover:text-primary transition-colors">
                  {s.title}
                </h3>

                {/* Short Description */}
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground/90 font-normal">
                  {s.desc}
                </p>
              </div>

              {/* Tag / Footer */}
              <div className="relative z-10 mt-8 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-muted-foreground">
                <span className="text-[11px] font-medium tracking-wide text-white/50 group-hover:text-white/80 transition-colors">
                  {s.tag}
                </span>
                <ArrowUpRight className="h-4 w-4 text-primary/70 opacity-60 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Subtle CTA Moment after Services */}
        <motion.div
          {...getFadeUp(shouldReduceMotion, 0.15, 0.5, 20)}
          className="mt-16 flex flex-col md:flex-row items-center justify-between gap-6 rounded-3xl border border-white/10 bg-white/[0.02] p-8 md:p-10 backdrop-blur-md shadow-2xl transition-all duration-300 hover:border-primary/30"
        >
          <div className="text-center md:text-left">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-accent">
              Ready to Collaborate
            </span>
            <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              NEED CREATIVE SUPPORT?
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground/80">
              Let's tailor a dedicated video editing or graphic design solution for your brand.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("contact");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
            className="group shrink-0 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-primary to-accent px-7 py-3.5 text-xs sm:text-sm font-black uppercase tracking-wider text-white shadow-glow hover:scale-[1.03] transition-all duration-300"
          >
            <span>START A PROJECT</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Portfolio ---------------- */
const CATEGORIES: readonly PortfolioCategory[] = [
  PODCAST_CATEGORY,
  MOTION_GRAPHICS_CATEGORY,
  "UGC & Short-Form Ads",
  "AI Video & Commercials",
  "Video Editing & Post-Production",
  "Static Ad Creatives",
  "All",
] as const;
type Cat = PortfolioCategory;
type ProjectCategory = AssignablePortfolioCategory;
type ProjectOrientation = "vertical" | "horizontal" | "square";

type Media = { type: "video" | "image"; id: string; label?: string };
type Project = {
  id: string;
  title: string;
  categories: ProjectCategory[];
  orientation: ProjectOrientation;
  desc: string;
  myRole: string;
  objective: string;
  whatIDid: string[];
  finalResult: string;
  tools: string[];
  gradient: string;
  icon: any;
  driveUrl: string;
  cover: Media;
  media: Media[];
  isFeatured?: boolean;
};

const PROJECTS: Project[] = [
  // ==================== UGC & SHORT-FORM ADS (4 vertical 9:16 projects) ====================
  {
    id: "short-form-video-creative",
    title: "Short-Form Video Creative",
    categories: ["UGC & Short-Form Ads"],
    orientation: "vertical",
    desc: "Direct-response short-form video edit featuring dynamic pacing, hook structure, and kinetic captions.",
    myRole: "Video Editor & Motion Specialist",
    isFeatured: true,
    objective: "To edit an engaging, high-retention short-form video creative designed for social media ad testing.",
    whatIDid: [
      "Crafted an attention-grabbing hook and paced cuts to optimize watch time",
      "Applied kinetic text overlays, captions, and audio enhancement",
      "Formatted in 9:16 vertical ratio for TikTok, Instagram Reels, and YouTube Shorts",
    ],
    finalResult: "A high-performing short-form video ad creative ready for direct-response marketing.",
    tools: ["Premiere Pro", "CapCut", "After Effects"],
    gradient: "from-amber-500/40 to-teal-500/30",
    icon: Video,
    driveUrl: "https://drive.google.com/file/d/1p9KzeLwm2f0mlCJOB5Ao6PhkoLnxrGbB/view?usp=drive_link",
    cover: { type: "video", id: "1p9KzeLwm2f0mlCJOB5Ao6PhkoLnxrGbB" },
    media: [
      { type: "video", id: "1p9KzeLwm2f0mlCJOB5Ao6PhkoLnxrGbB", label: "Sample Video Edit" },
      { type: "video", id: "19HaASxAqGeSFzeBdfmQxjgefx7sjfmS8", label: "Short-Form Creative Cut" },
    ],
  },
  {
    id: "caq-all-white-shoes-ugc",
    title: "CAQ All-White Shoes UGC",
    categories: ["UGC & Short-Form Ads"],
    orientation: "vertical",
    desc: "High-converting UGC-style ad for CAQ all-white sneakers, edited for TikTok and Reels.",
    myRole: "Video Editor & UGC Ads Specialist",
    isFeatured: true,
    objective: "To produce a high-energy short-form video ad highlighting the style, comfort, and versatility of CAQ sneakers.",
    whatIDid: [
      "Structured a 3-second visual hook to capture feed attention immediately",
      "Cut B-roll to dynamic music beats and integrated kinetic captions",
      "Enhanced audio clarity and integrated on-screen product benefit callouts",
    ],
    finalResult: "A 9:16 short-form UGC video advertisement formatted for TikTok, Instagram Reels, and YouTube Shorts.",
    tools: ["CapCut", "Premiere Pro", "Photoshop"],
    gradient: "from-stone-500/40 to-orange-500/30",
    icon: Megaphone,
    driveUrl: "https://drive.google.com/file/d/1HzfBj3ajuyjfp9JjtTVxxImsh3qA0ZXq/view?usp=drive_link",
    cover: { type: "video", id: "1HzfBj3ajuyjfp9JjtTVxxImsh3qA0ZXq" },
    media: [
      { type: "video", id: "1HzfBj3ajuyjfp9JjtTVxxImsh3qA0ZXq", label: "New Sample Video Ad" },
      { type: "video", id: "13eQF7GARJeE_o0wHB1vpML-6Ht8UWuxR", label: "CAQ Sneakers Cut" },
    ],
  },
  {
    id: "ugc-ads-collection",
    title: "UGC Ads Collection",
    categories: ["UGC & Short-Form Ads"],
    orientation: "vertical",
    desc: "Multi-brand UGC ad portfolio spanning Beeswax bags, foundation, SmartMow, and remineralizing gum.",
    myRole: "UGC Video Editor & Multi-Language Localizer",
    isFeatured: true,
    objective: "To edit and produce UGC-style ad creatives across five consumer product brands for international paid social campaigns.",
    whatIDid: [
      "Edited raw creator footage into hook-focused ad variations",
      "Synced voice-over tracks and created localized subtitles across multiple European languages",
      "Applied color correction and motion graphics to maintain brand alignment",
    ],
    finalResult: "A multi-brand portfolio of localized UGC video ad creatives configured for European paid social ad platforms.",
    tools: ["CapCut", "Premiere Pro", "ElevenLabs"],
    gradient: "from-rose-500/40 to-red-500/30",
    icon: Wand2,
    driveUrl: "https://drive.google.com/drive/folders/1dSRWi33u_VhYWXvSZBqqTrSSE_9ISW-Q",
    cover: { type: "video", id: "1cAyJqdTDplQFE9L6c6VhHbwer46uu5Qg" },
    media: [
      { type: "video", id: "1cAyJqdTDplQFE9L6c6VhHbwer46uu5Qg", label: "Beeswax Bread Bags — DE" },
      { type: "video", id: "1J4Vg5ecRMlskJKP-rGpM-CSYnUnUpwCG", label: "Beeswax Bread Bags — FR" },
      { type: "video", id: "1DmkVUg2iLudc_l5wvnKtZYhsnMqhwegz", label: "Incontinence Underwear — FI" },
      { type: "video", id: "1TTZEkH4RfYeGqHRjNdUbkiv1-JokKWZu", label: "Incontinence Underwear — FR" },
      { type: "video", id: "1OabOvC1uKUXPuyGXMoe7JagbUtaiPc-H", label: "PRACTS Color-Changing Foundation — FR" },
      { type: "video", id: "1eKNwAWN1PZrctS-46VltvsRiZr9DgCVV", label: "PRACTS Color-Changing Foundation — DE" },
      { type: "video", id: "1qNmjnGadF3JbEvFi_atHVIBYB5Z3-vw-", label: "PRACTS SmartMow 3X — DE" },
      { type: "video", id: "18wrNBOtvntXMGyX3dam-0QXB6Y2z1NeE", label: "PRACTS SmartMow 3X — SE" },
      { type: "video", id: "1oi3kADxPVt-RjxMuoigmd8hyJMeD36El", label: "Remineralizing Gum — DE" },
      { type: "video", id: "18oiYfEQC7EdXege2Lw4YdktGrLJkZM5d", label: "Remineralizing Gum — FR" },
    ],
  },
  {
    id: "multi-language-ugc-ultimate-videos",
    title: "Multi-Language UGC Ultimate Videos",
    categories: ["UGC & Short-Form Ads"],
    orientation: "vertical",
    desc: "Long-form 'Ultimate Video' UGC cuts localized across German, French, and Norwegian markets.",
    myRole: "Video Editor & Post-Production Lead",
    isFeatured: false,
    objective: "To build comprehensive 'Ultimate Video' ad cuts adapted for German, French, and Norwegian consumer markets.",
    whatIDid: [
      "Re-timed master video cuts to match localized voice-over narration",
      "Designed native on-screen text overlays, captions, and call-to-action end cards",
      "Balanced audio mixes and B-roll pacing across all language versions",
    ],
    finalResult: "Long-form localized UGC video ad edits formatted for multi-market direct-response advertising.",
    tools: ["CapCut", "Premiere Pro", "ElevenLabs"],
    gradient: "from-amber-500/40 to-orange-500/30",
    icon: Megaphone,
    driveUrl: "https://drive.google.com/drive/folders/1gokT1IupwajC2wVSPivKaWS7v1Bcy-9c",
    cover: { type: "video", id: "1iGO7TJdMwrwjOVw_br428wvrXBnpQ8gZ" },
    media: [
      { type: "video", id: "1iGO7TJdMwrwjOVw_br428wvrXBnpQ8gZ", label: "Ultimate Video — DE" },
      { type: "video", id: "1xnwAycVfTnWm6g4_YVUfG7rdAX_O0_NE", label: "Ultimate Video — FR" },
      { type: "video", id: "1AR2k4ztgHqMf3_QdHolFDi9YTPKZ0xx9", label: "Ultimate Video — NO" },
    ],
  },

  // ==================== AI VIDEO & COMMERCIALS (01 -> 02 -> 03 vertical + 16:9 horizontal) ====================
  {
    id: "ai-cinematic-ad-01",
    title: "AI Cinematic Ad 01 — Interrogation Concept",
    categories: ["AI Video & Commercials"],
    orientation: "vertical",
    desc: "Dramatic narrative commercial crafted with AI cinematography and sound design.",
    myRole: "AI Commercial Director & Editor",
    isFeatured: true,
    objective: "To direct a suspenseful, cinema-grade vertical commercial using AI-generated scenes, lighting continuity, and layered sound design.",
    whatIDid: [
      "Storyboarded dramatic camera angles and interrogation lighting beats for maximum tension",
      "Generated consistent character performances and matched color grading across cuts",
      "Layered cinematic foley, room tone, and score swells for a theatrical finish",
    ],
    finalResult: "A vertical 9:16 narrative AI commercial built to stop scrollers with film-level atmosphere.",
    tools: ["Runway", "Midjourney", "Premiere Pro", "ElevenLabs"],
    gradient: "from-amber-500/40 to-stone-500/30",
    icon: Sparkles,
    driveUrl: "https://drive.google.com/file/d/1Pu64TwenatqRkWL_hPOyF9wg1FfPHYug/view?usp=drive_link",
    cover: { type: "video", id: "1Pu64TwenatqRkWL_hPOyF9wg1FfPHYug" },
    media: [
      {
        type: "video",
        id: "1Pu64TwenatqRkWL_hPOyF9wg1FfPHYug",
        label: "AI Cinematic Ad 01 — Interrogation Concept",
      },
    ],
  },
  {
    id: "ai-cinematic-ad-02",
    title: "AI Cinematic Ad 02 — Athletic Footwear Spec",
    categories: ["AI Video & Commercials"],
    orientation: "vertical",
    desc: "High-energy AI-generated footwear commercial focused on product motion and lighting.",
    myRole: "AI Commercial Director & Editor",
    isFeatured: true,
    objective: "To craft a bold, kinetic footwear spec commercial showcasing dynamic camera movement and studio product lighting.",
    whatIDid: [
      "Directed high-speed macro product transitions with controlled specular lighting",
      "Cut motion sequences to punchy percussive sound design and rhythmic pacing",
      "Graded highlights and shadow roll-off for a commercial sportswear look",
    ],
    finalResult: "An energetic 9:16 footwear spec ad demonstrating studio-level product visualization via AI.",
    tools: ["Runway", "Kling AI", "Premiere Pro", "After Effects"],
    gradient: "from-amber-500/40 to-stone-500/30",
    icon: Sparkles,
    driveUrl: "https://drive.google.com/file/d/1_H8mSouobUapOmIoHPZXB1Kk8lV3oN2J/view?usp=drive_link",
    cover: { type: "video", id: "1_H8mSouobUapOmIoHPZXB1Kk8lV3oN2J" },
    media: [
      {
        type: "video",
        id: "1_H8mSouobUapOmIoHPZXB1Kk8lV3oN2J",
        label: "AI Cinematic Ad 02 — Athletic Footwear Spec",
      },
    ],
  },
  {
    id: "ai-cinematic-ad-03",
    title: "AI Cinematic Ad 03 — Apparel Brand Story",
    categories: ["AI Video & Commercials"],
    orientation: "vertical",
    desc: "Story-driven fashion commercial produced with realistic AI characters and pacing.",
    myRole: "AI Commercial Director & Editor",
    isFeatured: true,
    objective: "To produce an editorial apparel brand story combining lifelike AI talent, wardrobe consistency, and measured visual pacing.",
    whatIDid: [
      "Developed cohesive editorial styling and lifelike character framing across scenes",
      "Built a narrative arc balancing wide lifestyle establishing shots with garment close-ups",
      "Finished with filmic grain, warm skin-tone grading, and atmospheric sound design",
    ],
    finalResult: "A vertical 9:16 fashion commercial tailored for paid social brand awareness campaigns.",
    tools: ["Runway", "Midjourney", "Premiere Pro", "DaVinci Resolve"],
    gradient: "from-amber-500/40 to-stone-500/30",
    icon: Sparkles,
    driveUrl: "https://drive.google.com/file/d/1R870BFkyhNvISMBkeCWlwFyYbXNzoF_e/view?usp=drive_link",
    cover: { type: "video", id: "1R870BFkyhNvISMBkeCWlwFyYbXNzoF_e" },
    media: [
      {
        type: "video",
        id: "1R870BFkyhNvISMBkeCWlwFyYbXNzoF_e",
        label: "AI Cinematic Ad 03 — Apparel Brand Story",
      },
    ],
  },
  {
    id: "ai-lip-sync-testimonials",
    title: "AI Lip-Sync Testimonials",
    categories: ["AI Video & Commercials"],
    orientation: "horizontal",
    desc: "Before/after AI lip-sync testimonials engineered for multi-market D2C advertising creatives.",
    myRole: "AI Video & Audio Specialist",
    isFeatured: true,
    objective: "To transform raw talking-head footage into hyper-realistic, platform-native AI video testimonials for direct-response paid social ad campaigns.",
    whatIDid: [
      "Retimed raw video footage and generated frame-accurate AI lip-synchronization",
      "Matched color, grain, and ambient lighting between source clips and AI-generated passes",
      "Delivered side-by-side before/after comparison cuts ready for paid social creative testing",
    ],
    finalResult: "A widescreen before-and-after AI lip-sync showcase proving natural speech accuracy for D2C ad scaling.",
    tools: ["ElevenLabs", "Runway", "CapCut", "Photoshop"],
    gradient: "from-stone-500/50 to-primary/40",
    icon: Sparkles,
    driveUrl: "https://drive.google.com/drive/folders/1-qx7RAGL5tv0Dr3VFvNyAcmQTGc5hHrA",
    cover: { type: "video", id: "1hm2v0iLSyZ-C7L5VjnP9DYE2_J9cOfPO" },
    media: [
      { type: "video", id: "1YjjRxSqGPnsAGXPeqeb4WczvQlchrDcb", label: "Before" },
      { type: "video", id: "1hm2v0iLSyZ-C7L5VjnP9DYE2_J9cOfPO", label: "After (AI Lip-Sync)" },
    ],
  },

  // ==================== VIDEO EDITING & POST-PRODUCTION (2 horizontal 16:9 projects) ====================
  {
    id: "video-enhancement-reel",
    title: "Video Enhancement Reel",
    categories: ["Video Editing & Post-Production"],
    orientation: "horizontal",
    desc: "Post-production enhancement and finishing pass — color grading, stabilization, upscaling, and sound design.",
    myRole: "Post-Production Specialist",
    isFeatured: true,
    objective: "To enhance raw mobile-captured footage into a high-definition, broadcast-ready visual showcase.",
    whatIDid: [
      "Applied AI-assisted upscaling and noise reduction on mobile video source clips",
      "Executed custom color grading, contrast balancing, and cinematic grain pass",
      "Layered ambient audio and sound effects to elevate the visual experience",
    ],
    finalResult: "A high-resolution post-production video reel demonstrating side-by-side video enhancement capabilities.",
    tools: ["DaVinci Resolve", "Topaz Video AI", "Premiere Pro"],
    gradient: "from-emerald-500/40 to-teal-500/30",
    icon: Film,
    driveUrl: "https://drive.google.com/file/d/1Js_d11U_3m53-Aqwv7h_UdZSePlUrpBY/view",
    cover: { type: "video", id: "1Js_d11U_3m53-Aqwv7h_UdZSePlUrpBY" },
    media: [{ type: "video", id: "1Js_d11U_3m53-Aqwv7h_UdZSePlUrpBY", label: "Enhancement reel" }],
  },
  {
    id: "one-roofing-short-ads",
    title: "One Roofing Short Ads",
    categories: ["Video Editing & Post-Production"],
    orientation: "horizontal",
    desc: "Direct-response commercial edits for a roofing brand — problem, proof, and clear call-to-action.",
    myRole: "Video Editor & Motion Designer",
    isFeatured: false,
    objective: "To edit direct-response short ads that clearly communicate roofing services, build trust, and drive client inquiries.",
    whatIDid: [
      "Edited raw service footage into a problem-solution-CTA video sequence",
      "Cleaned and normalized voice-over tracks for crisp audio clarity",
      "Designed custom lower thirds and graphic callouts to reinforce key service trust cues",
    ],
    finalResult: "Direct-response short-form video ad deliverables produced in widescreen and social ratios for cross-platform distribution.",
    tools: ["Premiere Pro", "CapCut", "After Effects"],
    gradient: "from-amber-500/40 to-amber-500/40",
    icon: Video,
    driveUrl: "https://drive.google.com/file/d/19czW4uhNYNpTd82YhDULqCmbSss235FD/view",
    cover: { type: "video", id: "19czW4uhNYNpTd82YhDULqCmbSss235FD" },
    media: [{ type: "video", id: "19czW4uhNYNpTd82YhDULqCmbSss235FD", label: "Roofing Ad Cut" }],
  },

  // ==================== STATIC AD CREATIVES (2 static ad systems) ====================
  {
    id: "practs-static-product-ads",
    title: "PRACTS Static Product Ads",
    categories: ["Static Ad Creatives"],
    orientation: "square",
    desc: "Static ad creative system across three product lines: fountain, milk thistle, and calming lotion.",
    myRole: "Graphic Designer",
    isFeatured: true,
    objective: "To design a high-impact static ad creative suite across three distinct PRACTS product lines.",
    whatIDid: [
      "Created clean graphic layouts featuring product renders and key benefit callouts",
      "Adapted graphics across 1:1 square, 4:5 vertical, and 9:16 story formats",
      "Formatted typography and prepared localized text layers for ad testing",
    ],
    finalResult: "A cohesive static display ad creative system organized by product SKU and aspect ratio for paid social media campaigns.",
    tools: ["Photoshop", "Illustrator", "Figma"],
    gradient: "from-stone-500/40 to-stone-500/30",
    icon: Palette,
    driveUrl: "https://drive.google.com/drive/folders/1dvpNc-5_6DNCZvu71iqUs6ZS8kpJcEL0",
    cover: { type: "image", id: "1bt4b7oPNFuAfmtFBBCfRd1SDlPNuQ3R3" },
    media: [
      { type: "image", id: "1bt4b7oPNFuAfmtFBBCfRd1SDlPNuQ3R3", label: "Concept 1" },
      { type: "image", id: "1RaTnSC-DfpikcUKLbeHIJrIXuyolWA0f", label: "Concept 2" },
      { type: "image", id: "1mbC36g-yL3W-C7CO-X2Lk3yjE7rDpfd9", label: "Hero product shot" },
      { type: "image", id: "1yBQ8EqE2vqBWS94V9VfWA88eA1yAYINY", label: "1:1 variant" },
      { type: "image", id: "1mkexhvaI5IAaj10p0ZBNCBRqZdFk8yRV", label: "Localized variant" },
    ],
  },
  {
    id: "localized-static-ad-creatives",
    title: "Localized Static Ad Creatives",
    categories: ["Static Ad Creatives"],
    orientation: "square",
    desc: "Static ad creatives localized across three PRACTS product lines and five European languages.",
    myRole: "Graphic Designer & Production Specialist",
    isFeatured: false,
    objective: "To adapt static ad campaign graphics across multiple language markets while preserving brand consistency.",
    whatIDid: [
      "Standardized product hero shots and benefit badges across 3 product lines",
      "Translated and typeset German, French, Finnish, Swedish, and Norwegian ad copy",
      "Prepared export-ready graphic assets optimized for Meta and TikTok ad managers",
    ],
    finalResult: "A comprehensive library of localized static ad creatives formatted for launch on global digital advertising platforms.",
    tools: ["Photoshop", "Illustrator", "Figma"],
    gradient: "from-amber-500/40 to-stone-500/30",
    icon: Palette,
    driveUrl: "https://drive.google.com/drive/folders/1ximQKZYFwqmAVj8AkABjkdWWkIauyopw",
    cover: { type: "image", id: "1GIaRmeLGBbHdcocO1zCOLsAEDS3PxmtW" },
    media: [
      { type: "image", id: "1GIaRmeLGBbHdcocO1zCOLsAEDS3PxmtW", label: "Filterless Fountain — DE" },
      { type: "image", id: "10ToVmoL2dPAuQS4FTeuZiYA3wh0X-2LO", label: "Filterless Fountain — FR" },
      { type: "image", id: "1KiC4hrbYCGDGcNFFBSTMKLCeMVl9_oao", label: "Filterless Fountain — NO" },
      { type: "image", id: "1r7VWwuMWSbxtTb2aG2qAOVMw1ujUUMpy", label: "Organic Milk Thistle — DE" },
      { type: "image", id: "1LV3kQTohgIPBir-ebvh3AfbNUon_OKgo", label: "Organic Milk Thistle — FR" },
      { type: "image", id: "1PexsacMCCAKHOP762GRbTDUDuac6bERg", label: "Organic Milk Thistle — SE" },
      { type: "image", id: "1SG6KKJVtSU-1j3tb_6aT50APx1NPgErp", label: "Calming Lotion — DE" },
      { type: "image", id: "1yzoWj8HOqGr2CFwX36q06prgmNHyjw7K", label: "Calming Lotion — FI" },
      { type: "image", id: "1IFcePGKZkcE0rjkLpkD89ryH3Ftpu86l", label: "Calming Lotion — FR" },
    ],
  },
];

const driveThumb = (id: string, w = 1200) =>
  `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;
const drivePreview = (id: string) => `https://drive.google.com/file/d/${id}/preview`;

// Module-level thumbnail cache so tab switches never re-shimmer already-loaded Drive covers
const LOADED_PROJECT_THUMBS = new Set<string>();

function useCachedThumb(url: string) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(() => LOADED_PROJECT_THUMBS.has(url));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (LOADED_PROJECT_THUMBS.has(url)) {
      setLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      LOADED_PROJECT_THUMBS.add(url);
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [url]);

  return {
    imgRef,
    loaded,
    failed,
    onLoad: () => {
      LOADED_PROJECT_THUMBS.add(url);
      setLoaded(true);
    },
    onError: () => {
      setFailed(true);
      setLoaded(false);
    },
  };
}

function getOrientationFrameClass(orientation: ProjectOrientation): string {
  if (orientation === "vertical") return "aspect-[9/16]";
  if (orientation === "horizontal") return "aspect-[16/9]";
  return "aspect-[4/3]";
}

function getOrientationLabel(project: Project): string {
  if (project.orientation === "vertical") return "9:16";
  if (project.orientation === "horizontal") return "16:9";
  return `${project.media.length} ${project.media.length === 1 ? "Asset" : "Assets"}`;
}

function ProjectCard({
  project,
  index,
  onSelect,
  shouldReduceMotion,
}: {
  project: Project;
  index: number;
  onSelect: () => void;
  shouldReduceMotion?: boolean;
}) {
  const isVideo = project.cover.type === "video";
  const thumbUrl = driveThumb(project.cover.id, 1200);
  const { imgRef, loaded, failed, onLoad, onError } = useCachedThumb(thumbUrl);
  const frameClass = getOrientationFrameClass(project.orientation);
  const isStaticCreative = project.orientation === "square";

  return (
    <motion.button
      type="button"
      data-testid="portfolio-project-card"
      data-project-title={project.title}
      data-project-orientation={project.orientation}
      onClick={onSelect}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index, 5) * 0.035, ease: EASE_CUBIC }}
      whileHover={shouldReduceMotion ? undefined : { y: -4, transition: { duration: 0.22, ease: "easeOut" } }}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 text-left shadow-lg transition-all duration-300 hover:border-white/25 hover:shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950"
    >
      {/* Strict Aspect-Ratio Preview Frame with Smooth Dark Shimmer Skeleton */}
      <div className={`relative ${frameClass} w-full overflow-hidden bg-neutral-900`}>
        {!loaded && !failed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-neutral-900 via-neutral-800/80 to-neutral-950"
          />
        )}

        {!failed ? (
          <img
            ref={imgRef}
            src={thumbUrl}
            alt={project.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={onLoad}
            onError={onError}
            className={`h-full w-full transition-all duration-500 ease-out ${
              isStaticCreative
                ? "object-contain p-3 group-hover:scale-[1.02]"
                : "object-cover group-hover:scale-[1.03]"
            } ${loaded ? "opacity-100" : "opacity-0"}`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-neutral-900 to-neutral-950 p-6 text-center">
            <span className="text-xs font-medium text-stone-400">{project.categories.join(" · ")}</span>
            <p className="mt-2 font-display text-base font-semibold text-white">{project.title}</p>
          </div>
        )}

        {/* Measured Dark Scrim for Clean Contrast */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/15 opacity-70 transition-opacity duration-300 group-hover:opacity-90" />

        {/* Centered Hover Action Trigger */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-250 group-hover:opacity-100">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-950 shadow-xl translate-y-1.5 transition-transform duration-250 ease-out group-hover:translate-y-0">
            {isVideo ? <Play className="h-3.5 w-3.5 fill-current" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{isVideo ? "Play Video" : "View Creatives"}</span>
          </div>
        </div>

        {/* Unboxed Bottom Format Metadata */}
        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-10 flex items-center justify-between text-[11px] font-medium text-white/85 drop-shadow">
          <span>{isVideo ? "Video Case Study" : "Static Ad Suite"}</span>
          <span className="tabular-nums text-white/75">{getOrientationLabel(project)}</span>
        </div>
      </div>

      {/* Equal-Height Editorial Metadata Footer */}
      <div className="flex flex-1 flex-col justify-between gap-3 border-t border-white/10 bg-neutral-950 p-5 transition-colors duration-300 group-hover:bg-neutral-900/50">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-stone-400">
            <span className="text-primary">{project.categories.join(" · ")}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{project.myRole}</span>
          </div>
          <h3 className="font-display text-base font-bold leading-snug text-white transition-colors duration-200 group-hover:text-primary">
            {project.title}
          </h3>
          <p className="text-xs leading-relaxed text-stone-400 line-clamp-2">
            {project.desc}
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/5 pt-3 text-xs">
          <span className="font-medium text-stone-300 transition-colors group-hover:text-white">
            {project.media.length > 1
              ? `${project.media.length} Deliverables`
              : isVideo
                ? "Watch Preview"
                : "Inspect Case Study"}
          </span>
          <span className="inline-flex items-center gap-1 text-stone-400 transition-colors group-hover:text-primary">
            <span>Open</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function HorizontalFeatureProjectCard({
  project,
  onSelect,
  shouldReduceMotion,
}: {
  project: Project;
  onSelect: () => void;
  shouldReduceMotion?: boolean;
}) {
  const thumbUrl = driveThumb(project.cover.id, 1200);
  const { imgRef, loaded, failed, onLoad, onError } = useCachedThumb(thumbUrl);

  return (
    <motion.button
      type="button"
      data-testid="ai-horizontal-showcase"
      data-project-title={project.title}
      data-project-orientation={project.orientation}
      onClick={onSelect}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_CUBIC }}
      whileHover={shouldReduceMotion ? undefined : { y: -3, transition: { duration: 0.22, ease: "easeOut" } }}
      className="group grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 text-left shadow-lg transition-all duration-300 hover:border-white/25 hover:shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950 lg:grid-cols-[1.35fr_1fr]"
    >
      {/* Strict 16:9 Widescreen Preview Frame */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-neutral-900">
        {!loaded && !failed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-neutral-900 via-neutral-800/80 to-neutral-950"
          />
        )}

        {!failed ? (
          <img
            ref={imgRef}
            src={thumbUrl}
            alt={project.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={onLoad}
            onError={onError}
            className={`h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.03] ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-neutral-900 to-neutral-950 p-6 text-center">
            <span className="text-xs font-medium text-stone-400">{project.categories.join(" · ")}</span>
            <p className="mt-2 font-display text-lg font-semibold text-white">{project.title}</p>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/15 opacity-70 transition-opacity duration-300 group-hover:opacity-85" />

        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-neutral-950 shadow-[0_10px_32px_rgba(0,0,0,0.5)] transition-transform duration-200 ease-out group-hover:scale-110">
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </span>
        </div>

        <div className="pointer-events-none absolute inset-x-4 bottom-3 z-10 flex items-center justify-between text-[11px] font-medium text-white/85 drop-shadow">
          <span>Widescreen Showcase · Before &amp; After</span>
          <span className="tabular-nums text-white/75">16:9</span>
        </div>
      </div>

      {/* Editorial Description Panel */}
      <div className="flex flex-col justify-between gap-6 border-t border-white/10 bg-neutral-950 p-6 sm:p-8 lg:border-t-0 lg:border-l">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-400">
            <span className="text-primary">{project.categories.join(" · ")}</span>
            <span aria-hidden="true">·</span>
            <span>{project.myRole}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">16:9 Widescreen</span>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white transition-colors duration-200 group-hover:text-primary">
            {project.title}
          </h3>

          <p className="text-sm leading-relaxed text-stone-300">
            {project.desc}
          </p>

          <p className="text-xs leading-relaxed text-stone-400">
            {project.objective}
          </p>

          {project.tools.length > 0 && (
            <div className="pt-1 text-xs text-stone-400">
              <span className="text-stone-500">Tools: </span>
              <span>{project.tools.join(" · ")}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs sm:text-sm">
          <span className="font-medium text-stone-300">
            {project.media.length} Comparison Cuts (Before &amp; After)
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-white transition-colors group-hover:text-primary whitespace-nowrap">
            <span>Watch Comparison</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function PortfolioGroupHeader({
  title,
  countLabel,
  formatLabel,
}: {
  title: string;
  countLabel: string;
  formatLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-400">
        <span className="font-semibold text-white">{title}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{countLabel}</span>
      </div>
      <span className="text-xs font-medium text-stone-500 tabular-nums">{formatLabel}</span>
    </div>
  );
}

function PortfolioSection() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const [activeCat, setActiveCat] = useState<Cat>(PODCAST_CATEGORY);
  const [open, setOpen] = useState<Project | null>(null);
  const [shorts, setShorts] = useState<YouTubeShort[]>(FALLBACK_PODSWISH_SHORTS);
  const [isLoadingShorts, setIsLoadingShorts] = useState(false);
  const [isSyncingShorts, setIsSyncingShorts] = useState(false);

  const runShortsSync = useCallback(async (forceRefresh = false, signal?: AbortSignal) => {
    setIsSyncingShorts(true);
    if (forceRefresh) {
      setIsLoadingShorts(false);
    }
    try {
      const result = await syncPodswishShorts({ forceRefresh, signal });
      if (!signal?.aborted && result.items.length > 0) {
        setShorts(deduplicateAndSortVideos(result.items));
      }
    } finally {
      if (!signal?.aborted) {
        setIsSyncingShorts(false);
        setIsLoadingShorts(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void runShortsSync(false, controller.signal);
    return () => controller.abort();
  }, [runShortsSync]);

  // Preload project Drive cover thumbnails in the background so switching tabs feels instant
  useEffect(() => {
    if (typeof window === "undefined") return;
    const preloaders: HTMLImageElement[] = [];
    for (const project of PROJECTS) {
      const url = driveThumb(project.cover.id, 1200);
      if (LOADED_PROJECT_THUMBS.has(url)) continue;
      const img = new window.Image();
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        LOADED_PROJECT_THUMBS.add(url);
      };
      img.src = url;
      preloaders.push(img);
    }
    return () => {
      for (const img of preloaders) {
        img.onload = null;
      }
    };
  }, []);

  // Deduplicated unique YouTube videos & manual case studies (guarantees zero duplicates in "All")
  const uniqueShorts = useMemo(() => deduplicateAndSortVideos(shorts), [shorts]);

  const uniqueProjects = useMemo(() => {
    const seen = new Set<string>();
    return PROJECTS.filter((project) => {
      if (seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    });
  }, []);

  // Synced YouTube videos & matching channels for the active category tab
  const activeSyncedVideos = useMemo(() => {
    if (activeCat === "All") return uniqueShorts;
    return uniqueShorts.filter((video) => video.categories.includes(activeCat));
  }, [uniqueShorts, activeCat]);

  const activeYouTubeChannels = useMemo(() => {
    if (activeCat === "All") return YOUTUBE_CHANNELS;
    return YOUTUBE_CHANNELS.filter((channel) => channel.categories.includes(activeCat));
  }, [activeCat]);

  const hasSyncedForActiveTab =
    activeYouTubeChannels.length > 0 || activeSyncedVideos.length > 0;

  // Standalone manual case studies per category (supporting multi-category arrays)
  const ugcProjects = useMemo(
    () => uniqueProjects.filter((p) => p.categories.includes("UGC & Short-Form Ads")),
    [uniqueProjects],
  );
  const aiVerticalProjects = useMemo(
    () =>
      uniqueProjects.filter(
        (p) => p.categories.includes("AI Video & Commercials") && p.orientation === "vertical",
      ),
    [uniqueProjects],
  );
  const aiHorizontalProjects = useMemo(
    () =>
      uniqueProjects.filter(
        (p) => p.categories.includes("AI Video & Commercials") && p.orientation === "horizontal",
      ),
    [uniqueProjects],
  );
  const videoEditingProjects = useMemo(
    () => uniqueProjects.filter((p) => p.categories.includes("Video Editing & Post-Production")),
    [uniqueProjects],
  );
  const staticAdProjects = useMemo(
    () => uniqueProjects.filter((p) => p.categories.includes("Static Ad Creatives")),
    [uniqueProjects],
  );
  const podcastManualProjects = useMemo(
    () => uniqueProjects.filter((p) => p.categories.includes(PODCAST_CATEGORY)),
    [uniqueProjects],
  );
  const motionManualProjects = useMemo(
    () => uniqueProjects.filter((p) => p.categories.includes(MOTION_GRAPHICS_CATEGORY)),
    [uniqueProjects],
  );

  // Deduplicated case-study groups for "All" tab so multi-tagged manual projects never render twice
  const allTabManualGroups = useMemo(() => {
    const renderedIds = new Set<string>();
    const takeUnique = (list: Project[]) =>
      list.filter((project) => {
        if (renderedIds.has(project.id)) return false;
        renderedIds.add(project.id);
        return true;
      });

    return {
      ugc: takeUnique(ugcProjects),
      aiVertical: takeUnique(aiVerticalProjects),
      aiHorizontal: takeUnique(aiHorizontalProjects),
      editing: takeUnique(videoEditingProjects),
      staticAds: takeUnique(staticAdProjects),
    };
  }, [ugcProjects, aiVerticalProjects, aiHorizontalProjects, videoEditingProjects, staticAdProjects]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const renderUgcGrid = (projects: Project[], showHeading: boolean) => {
    if (projects.length === 0) return null;
    return (
      <div className="space-y-6" data-testid="portfolio-group-ugc">
        {showHeading && (
          <PortfolioGroupHeader
            title="UGC & Short-Form Ads"
            countLabel={`${projects.length} Projects`}
            formatLabel="9:16 Vertical"
          />
        )}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onSelect={() => setOpen(project)}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderAiCommercialsSection = (
    verticalList: Project[],
    horizontalList: Project[],
    showHeading: boolean,
  ) => {
    if (verticalList.length === 0 && horizontalList.length === 0) return null;
    return (
      <div className="space-y-8" data-testid="portfolio-group-ai">
        {showHeading && (
          <PortfolioGroupHeader
            title="AI Video & Commercials"
            countLabel={`${verticalList.length + horizontalList.length} Projects`}
            formatLabel="9:16 Vertical + 16:9 Showcase"
          />
        )}

        {/* Sequential 01 -> 02 -> 03 Vertical AI Commercials Row */}
        {verticalList.length > 0 && (
          <div
            data-testid="ai-vertical-grid"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {verticalList.map((project, index) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={index}
                onSelect={() => setOpen(project)}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        )}

        {/* Dedicated 16:9 Horizontal Showcase Row so 16:9 never breaks 9:16 alignment */}
        {horizontalList.length > 0 && (
          <div className="space-y-4">
            {horizontalList.map((project) => (
              <HorizontalFeatureProjectCard
                key={project.id}
                project={project}
                onSelect={() => setOpen(project)}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderVideoEditingGrid = (projects: Project[], showHeading: boolean) => {
    if (projects.length === 0) return null;
    return (
      <div className="space-y-6" data-testid="portfolio-group-editing">
        {showHeading && (
          <PortfolioGroupHeader
            title="Video Editing & Post-Production"
            countLabel={`${projects.length} Projects`}
            formatLabel="16:9 Widescreen"
          />
        )}
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onSelect={() => setOpen(project)}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderStaticAdsGrid = (projects: Project[], showHeading: boolean) => {
    if (projects.length === 0) return null;
    return (
      <div className="space-y-6" data-testid="portfolio-group-static">
        {showHeading && (
          <PortfolioGroupHeader
            title="Static Ad Creatives"
            countLabel={`${projects.length} Systems`}
            formatLabel="1:1 & 4:5 Display Suites"
          />
        )}
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onSelect={() => setOpen(project)}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderStandaloneProjects = (title: string, projects: Project[]) => {
    if (projects.length === 0) return null;
    const gridClass =
      projects.length <= 2
        ? "mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8"
        : projects.length === 3
          ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6";

    return (
      <div className="space-y-6">
        <PortfolioGroupHeader
          title={`${title} Case Studies`}
          countLabel={`${projects.length} ${projects.length === 1 ? "Project" : "Projects"}`}
          formatLabel="Curated Deliverables"
        />
        <div className={gridClass}>
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              onSelect={() => setOpen(project)}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <section id="portfolio" className="relative py-24 md:py-32 bg-neutral-950/60">
      <div className="mx-auto max-w-7xl px-5 space-y-16 md:space-y-20">
        {/* ==================== UNIFIED PORTFOLIO SHOWCASE ==================== */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary mb-2.5">
                Selected Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                CREATIVE <span className="text-gradient-accent">PORTFOLIO</span>
              </h2>
              <p className="mt-3 text-base text-muted-foreground max-w-2xl leading-relaxed">
                Explore podcast edits and motion graphics synced live from YouTube alongside UGC ads, AI commercials, post-production reels, and static ad systems.
              </p>
            </div>
            <div className="text-xs text-stone-400 tabular-nums md:text-right">
              <span>{uniqueShorts.length} Synced Videos</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{uniqueProjects.length} Case Studies</span>
            </div>
          </div>

          {/* 7-Tab Portfolio Filter Bar — Defaults to "Podcast" */}
          <div
            role="tablist"
            aria-label="Portfolio categories"
            className="mb-8 flex flex-wrap items-center gap-2"
          >
            {CATEGORIES.map((c) => {
              const isActive = activeCat === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCat(c)}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold tracking-wide transition-all duration-200 whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-gradient-to-r from-primary to-accent text-white shadow-glow"
                      : "border border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div className="space-y-16">
            {/* Synced YouTube Showcase + Channel Filter Bar whenever the active tab contains synced YouTube videos */}
            {hasSyncedForActiveTab && (
              <PodcastShortsShowcase
                shorts={activeSyncedVideos}
                channels={activeYouTubeChannels}
                activeCategoryLabel={activeCat}
                isLoading={isLoadingShorts}
                isSyncing={isSyncingShorts}
                onRefresh={() => void runShortsSync(true)}
              />
            )}

            {activeCat === PODCAST_CATEGORY &&
              renderStandaloneProjects(PODCAST_CATEGORY, podcastManualProjects)}

            {activeCat === MOTION_GRAPHICS_CATEGORY &&
              renderStandaloneProjects(MOTION_GRAPHICS_CATEGORY, motionManualProjects)}

            {activeCat === "UGC & Short-Form Ads" && renderUgcGrid(ugcProjects, true)}

            {activeCat === "AI Video & Commercials" &&
              renderAiCommercialsSection(aiVerticalProjects, aiHorizontalProjects, true)}

            {activeCat === "Video Editing & Post-Production" &&
              renderVideoEditingGrid(videoEditingProjects, true)}

            {activeCat === "Static Ad Creatives" && renderStaticAdsGrid(staticAdProjects, true)}

            {activeCat === "All" && (
              <div className="space-y-16" data-testid="portfolio-all-grouped">
                {renderUgcGrid(allTabManualGroups.ugc, true)}
                {renderAiCommercialsSection(
                  allTabManualGroups.aiVertical,
                  allTabManualGroups.aiHorizontal,
                  true,
                )}
                {renderVideoEditingGrid(allTabManualGroups.editing, true)}
                {renderStaticAdsGrid(allTabManualGroups.staticAds, true)}
              </div>
            )}
          </div>
        </div>

        {/* View Full Portfolio Button */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() =>
              openExternal({
                url: PORTFOLIO_URL,
                label: "Full Portfolio",
                description: "Browse the full selection of case studies and source files on Google Drive.",
              })
            }
            className="inline-flex items-center gap-2 rounded-full glass-strong border border-white/15 px-8 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-white hover:bg-white/10 hover:border-primary/50 transition duration-300 shadow-xl group"
          >
            <span>View Full Archive on Google Drive</span>
            <ExternalLink className="h-4 w-4 text-primary transition-transform duration-300 group-hover:scale-110" />
          </button>
        </div>

        {/* Premium CTA Section immediately after Portfolio */}
        <motion.div
          {...getFadeUp(shouldReduceMotion, 0.1, 0.6, 24)}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-neutral-900/60 p-10 sm:p-14 md:p-16 text-center backdrop-blur-xl shadow-2xl transition-all duration-500 hover:border-white/20"
        >
          {/* Subtle background ambient radial glows */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-primary/15 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-accent/15 blur-[100px]" />

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h3 className="font-display text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white uppercase leading-none">
              LIKE WHAT YOU <span className="text-gradient-accent">SEE?</span>
            </h3>

            <p className="text-base sm:text-lg text-muted-foreground font-normal tracking-wide">
              Let's create something great together.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("contact");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="group relative inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-primary via-red-500 to-accent p-[1px] font-bold shadow-2xl transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(239,68,68,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-center gap-2.5 rounded-full bg-neutral-950 px-8 py-4 text-xs sm:text-sm uppercase tracking-widest text-white transition-all duration-300 group-hover:bg-transparent">
                  <span>START A PROJECT</span>
                  <ArrowRight className="h-4 w-4 text-accent transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:text-white" />
                </div>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <ProjectModal project={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [mediaAspectRatio, setMediaAspectRatio] = useState("16 / 9");

  // Reset active media tab when opening a new project
  useEffect(() => {
    setActiveMediaIndex(0);
  }, [project]);

  const currentMedia = project ? project.media[activeMediaIndex] || project.cover : null;

  useEffect(() => {
    setMediaAspectRatio("16 / 9");
  }, [currentMedia?.id]);

  if (!project || !currentMedia) return null;

  const [ratioWidth = 16, ratioHeight = 9] = mediaAspectRatio.split("/").map((part) => Number(part.trim()));
  const ratioValue = ratioWidth > 0 && ratioHeight > 0 ? ratioWidth / ratioHeight : 16 / 9;
  const mediaFrameStyle = {
    aspectRatio: mediaAspectRatio,
    maxWidth: `${70 * ratioValue}vh`,
  };

  const updateMediaAspectRatio = (image: HTMLImageElement) => {
    const aspectRatio = getMediaAspectRatio(image.naturalWidth, image.naturalHeight);
    if (aspectRatio) setMediaAspectRatio(aspectRatio);
  };

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          {/* Backdrop blur */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-2xl" />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={project.title}
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl glass-strong border border-white/10 shadow-2xl"
          >
            {/* Header bar with Back button */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-black/40 px-5 py-4 md:px-7">
              <button
                onClick={onClose}
                type="button"
                className="inline-flex items-center gap-2 rounded-full glass px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/15"
              >
                <ArrowLeft className="h-4 w-4 text-primary" /> Back to Portfolio
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openExternal({
                      url: project.driveUrl,
                      label: project.title,
                      description: "Access high-resolution source files, deliverables, and assets on Google Drive.",
                    })
                  }
                  className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  Source Files <ExternalLink className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={onClose}
                  aria-label="Close project view"
                  type="button"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Main Content */}
            <div className="flex-1 overflow-y-auto p-5 md:p-8">
              <div className="grid gap-8 lg:grid-cols-12">
                {/* PROJECT PREVIEW SECTION (Visual Focus) */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
                      PROJECT PREVIEW
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {project.media.length > 1 ? `${activeMediaIndex + 1} of ${project.media.length} variations` : "Primary deliverable"}
                    </span>
                  </div>

                  {/* Main Player / Showcase Frame */}
                  <div className="relative flex w-full justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/90 p-3 shadow-2xl">
                    {currentMedia.type === "video" ? (
                      <>
                        <img
                          src={driveThumb(currentMedia.id, 400)}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none absolute h-px w-px opacity-0"
                          onLoad={(event) => updateMediaAspectRatio(event.currentTarget)}
                        />
                        <div className="relative z-10 w-full max-h-[70vh] overflow-hidden rounded-lg" style={mediaFrameStyle}>
                          <iframe
                            src={drivePreview(currentMedia.id)}
                            allow="autoplay"
                            allowFullScreen
                            className="absolute inset-0 h-full w-full border-0"
                            title={currentMedia.label || project.title}
                          />
                        </div>
                      </>
                    ) : (
                      <img
                        src={driveThumb(currentMedia.id, 1600)}
                        alt={currentMedia.label || project.title}
                        className="relative z-10 max-h-[70vh] max-w-full rounded-lg object-contain shadow-2xl"
                        loading="lazy"
                        onLoad={(event) => updateMediaAspectRatio(event.currentTarget)}
                      />
                    )}

                    {currentMedia.label && (
                      <div className="border-t border-white/10 bg-black/60 px-4 py-2 text-xs font-medium text-white/90">
                        {currentMedia.label}
                      </div>
                    )}
                  </div>

                  {/* Media Variant Switcher Tabs */}
                  {project.media.length > 1 && (
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                        Select Variation / Asset:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {project.media.map((m, idx) => (
                          <button
                            key={m.id + idx}
                            type="button"
                            onClick={() => setActiveMediaIndex(idx)}
                            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                              activeMediaIndex === idx
                                ? "bg-gradient-to-r from-primary to-accent text-white shadow-glow ring-1 ring-white/20"
                                : "glass text-muted-foreground hover:bg-white/10 hover:text-foreground"
                            }`}
                          >
                            {m.type === "video" ? <Play className="h-3 w-3" /> : <Palette className="h-3 w-3" />}
                            <span>{m.label || `Variation ${idx + 1}`}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* External Drive Action Banner */}
                  <div className="mt-2 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 p-4 border border-white/10 flex items-center justify-between gap-4">
                    <div className="text-xs text-muted-foreground">
                      Need source edits or HD exports?
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openExternal({
                          url: project.driveUrl,
                          label: project.title,
                          description: "Open full resolution files, source project, and variants on Google Drive.",
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-white/90"
                    >
                      View on Drive <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* STRUCTURED PROJECT DETAILS PANEL */}
                <div className="lg:col-span-5 space-y-6 border-t lg:border-t-0 lg:border-l border-white/10 pt-6 lg:pt-0 lg:pl-8">
                  {/* PROJECT NAME */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      PROJECT
                    </div>
                    <h2 className="mt-1 font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
                      {project.title}
                    </h2>
                  </div>

                  {/* CATEGORY */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      CATEGORY
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-2 rounded-full glass px-3.5 py-1 text-xs font-semibold text-primary">
                      <project.icon className="h-3.5 w-3.5" />
                      <span>{project.categories.join(" · ")}</span>
                    </div>
                  </div>

                  {/* MY ROLE */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      MY ROLE
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-foreground/90">
                      {project.myRole}
                    </p>
                  </div>

                  {/* OBJECTIVE */}
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      OBJECTIVE
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {project.objective}
                    </p>
                  </div>

                  {/* WHAT I DID */}
                  {project.whatIDid.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      WHAT I DID
                    </div>
                    <ul className="mt-2 space-y-2">
                      {project.whatIDid.map((task, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/85">
                          <span className="mt-1 flex h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <span>{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  )}

                  {project.finalResult && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      FINAL RESULT / CREATIVE OUTPUT
                    </div>
                    <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-foreground/90">
                      {project.finalResult}
                    </div>
                  </div>
                  )}

                  {project.tools.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted-foreground">
                      TOOLS USED
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {project.tools.map((tool) => (
                        <span key={tool} className="rounded-full glass px-3 py-1 text-xs text-muted-foreground">
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Tools ---------------- */
function Tools() {
  const tools = [
    "CapCut", "Adobe Photoshop", "Adobe Illustrator", "Microsoft Office",
    "Google Workspace", "AI Tools", "Prompt Engineering",
    "Video Enhancement Tools", "Graphic Design Tools",
  ];
  const marquee = [...tools, ...tools];
  return (
    <section className="relative py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading eyebrow="Toolkit" title={<>Tools <span className="text-gradient-accent">& Software</span></>} />
        <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="flex animate-marquee gap-4 whitespace-nowrap">
            {marquee.map((t, i) => (
              <div
                key={i}
                className="flex shrink-0 items-center gap-3 rounded-2xl glass-strong px-6 py-4"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 to-accent/30">
                  <Layers className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Why Work With Me ---------------- */
function WhyMe() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const points = [
    {
      num: "01",
      icon: Lightbulb,
      title: "CREATIVE THINKING",
      desc: "Creating visuals that are clear, engaging, and designed to capture attention.",
      gradient: "from-amber-500/20 via-orange-500/10 to-primary/20",
    },
    {
      num: "02",
      icon: SlidersHorizontal,
      title: "ADAPTABILITY",
      desc: "Comfortable working across different formats, styles, and creative requirements.",
      gradient: "from-amber-500/20 via-stone-500/10 to-accent/20",
    },
    {
      num: "03",
      icon: Target,
      title: "ATTENTION TO DETAIL",
      desc: "Focused on composition, pacing, typography, visual consistency, and polish.",
      gradient: "from-emerald-500/20 via-teal-500/10 to-primary/20",
    },
    {
      num: "04",
      icon: Briefcase,
      title: "CLIENT-FOCUSED",
      desc: "Understanding the purpose behind each project and creating content that supports the client's goal.",
      gradient: "from-stone-500/20 via-stone-500/10 to-accent/20",
    },
  ];

  return (
    <section id="why-work-with-me" className="relative py-24 md:py-32 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[500px] w-full max-w-7xl -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-primary/10 via-accent/5 to-transparent blur-3xl opacity-50" />

      <div className="mx-auto max-w-7xl px-5">
        <SectionHeading
          eyebrow="Value Proposition"
          title={<>WHY <span className="text-gradient-accent">WORK WITH ME</span></>}
          subtitle="A grounded, reliable, and detail-oriented creative partner for your brand."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {points.map((pt, i) => (
            <motion.div
              key={pt.title}
              {...getFadeUp(shouldReduceMotion, i * 0.08, 0.55, 20)}
              whileHover={shouldReduceMotion ? undefined : { y: -6, transition: { duration: 0.25, ease: "easeOut" } }}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl glass-strong border border-white/10 p-7 transition-all duration-300 hover:border-primary/40 hover:shadow-2xl"
            >
              {/* Subtle ambient hover background glow */}
              <div
                className={`pointer-events-none absolute -inset-24 rounded-full bg-gradient-to-br ${pt.gradient} opacity-0 blur-3xl transition duration-500 group-hover:opacity-100`}
              />

              <div className="relative z-10">
                {/* Header: Icon & Index badge */}
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] p-2.5 text-primary ring-1 ring-white/10 transition-all duration-500 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white group-hover:shadow-glow">
                    <pt.icon className="h-5 w-5 transition-transform duration-500 group-hover:rotate-6" />
                  </div>
                  <span className="font-mono text-xs font-bold tracking-widest text-primary/70 bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-md">
                    {pt.num}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-display text-base font-bold tracking-tight text-white group-hover:text-primary transition-colors">
                  {pt.title}
                </h3>

                {/* Description */}
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground/90 font-normal">
                  {pt.desc}
                </p>
              </div>

              {/* Bottom accent line */}
              <div className="relative z-10 mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40 group-hover:text-white/80 transition-colors">
                  Core Principle
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-primary/40 group-hover:bg-primary transition-colors" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Contact ---------------- */
const EMAILJS_SERVICE_ID = "service_moyqh1w";
const EMAILJS_TEMPLATE_ID = "template_3mw5oo7";
const EMAILJS_PUBLIC_KEY = "BIOQ1B-sicwiUS405";

const PROJECT_TYPE_OPTIONS = [
  PODCAST_CATEGORY,
  MOTION_GRAPHICS_CATEGORY,
  "UGC & Short-Form Ads",
  "AI Video & Commercials",
  "Video Editing & Post-Production",
  "Static Ad Creatives",
  "Other",
] as const;

function ProjectTypeDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (val: string) => void;
  options: readonly string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative w-full">
      {/* Hidden input for standard HTML form submission */}
      <input type="hidden" name="project_type" value={value} />

      {/* Animated Filter Bar Trigger */}
      <button
        type="button"
        id="contact-project-type-trigger"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`group flex w-full items-center justify-between rounded-2xl border px-4.5 py-3.5 text-sm font-medium transition-all duration-300 shadow-sm cursor-pointer ${
          isOpen
            ? "border-primary/60 bg-white/[0.08] ring-2 ring-primary/20 text-white shadow-glow"
            : "border-white/10 bg-white/[0.03] text-white hover:border-white/25 hover:bg-white/[0.06]"
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-300">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </span>
          <span className="font-semibold text-white tracking-wide">{value}</span>
        </div>

        {/* Down-Arrow Icon perfectly placed within the bar */}
        <div className="flex items-center justify-center pl-2">
          <ChevronDown
            className={`h-4.5 w-4.5 text-primary transition-transform duration-300 ease-out ${
              isOpen ? "rotate-180 scale-110" : "rotate-0"
            }`}
          />
        </div>
      </button>

      {/* Smooth Animated Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-white/15 bg-neutral-900/95 p-2 shadow-2xl backdrop-blur-xl space-y-1 divide-y divide-white/5"
          >
            {options.map((opt) => {
              const isSelected = opt === value;
              return (
                <li key={opt}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt);
                      setIsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "bg-gradient-to-r from-primary/30 to-accent/20 border border-primary/40 text-white font-bold"
                        : "text-muted-foreground hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? "bg-primary shadow-glow" : "bg-white/20"
                        }`}
                      />
                      {opt}
                    </span>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function Contact() {
  const shouldReduceMotion = useHydratedReducedMotion();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [projectType, setProjectType] = useState<string>("Video Editing");
  const nameInputRef = useRef<HTMLInputElement>(null);

  const handleStartProject = () => {
    const el = document.getElementById("contact-inquiry-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 500);
    }
  };

  const info = [
    { icon: Mail, label: "Email", value: "samanthacollin30@gmail.com", href: "mailto:samanthacollin30@gmail.com" },
    { icon: Phone, label: "Phone", value: "+63 939 254 2882", href: "tel:+639392542882" },
    { icon: MapPin, label: "Location", value: "San Simon, Pampanga, Philippines" },
    { icon: Linkedin, label: "LinkedIn", value: "francis-galang-nonin", href: LINKEDIN_URL },
  ];

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const userEmail = String(fd.get("email") || "").trim();
    const userName = String(fd.get("name") || "").trim();
    const rawMessage = String(fd.get("message") || "").trim();
    const selectedType = String(fd.get("project_type") || projectType || "General Project");

    // Format message so Project Type is explicitly included in the email body
    const fullFormattedMessage = `Project Type: ${selectedType}\n-----------------------------------\nMessage:\n${rawMessage}`;

    setStatus("sending");
    setErrorMsg("");

    try {
      const emailjs = (await import("@emailjs/browser")).default;
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: "samanthacollin30@gmail.com",
          to_name: "Samantha Collin",
          recipient_email: "samanthacollin30@gmail.com",
          from_name: userName,
          from_email: userEmail,
          reply_to: userEmail,
          subject: `Project Inquiry: ${selectedType} - ${userName}`,
          project_type: selectedType,
          service_type: selectedType,
          service: selectedType,
          type: selectedType,
          category: selectedType,
          message: fullFormattedMessage,
          user_message: fullFormattedMessage,
          content: fullFormattedMessage,
          details: `Name: ${userName}\nEmail: ${userEmail}\nProject Type: ${selectedType}\n\nMessage:\n${rawMessage}`,
        },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
      setStatus("sent");
      form.reset();
    } catch (err: any) {
      console.error("EmailJS error:", err);
      // Fallback: open user's default email client addressed directly to samanthacollin30@gmail.com with exact message text
      const mailtoUrl = `mailto:samanthacollin30@gmail.com?subject=${encodeURIComponent(
        `Project Inquiry: ${selectedType} - ${userName}`
      )}&body=${encodeURIComponent(
        `Name: ${userName}\nEmail: ${userEmail}\nProject Type: ${selectedType}\n\nMessage:\n${rawMessage}`
      )}`;
      window.location.href = mailtoUrl;
      setStatus("sent");
      form.reset();
    }
  };

  return (
    <section id="contact" className="relative py-24 md:py-32 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[500px] w-full max-w-7xl -translate-x-1/2 rounded-full bg-gradient-to-b from-primary/10 via-accent/5 to-transparent blur-3xl opacity-60" />

      <div className="mx-auto max-w-7xl px-5">
        {/* Strong Final CTA Hero Banner */}
        <motion.div
          {...getFadeUp(shouldReduceMotion, 0, 0.6, 28)}
          className="relative overflow-hidden rounded-3xl glass-strong border border-white/10 p-8 sm:p-12 md:p-16 mb-16 text-center shadow-2xl bg-gradient-to-b from-white/[0.04] via-white/[0.01] to-transparent"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />

          <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary border border-primary/20 bg-primary/5">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Let's Collaborate
          </div>

          <h2 className="mt-6 font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white uppercase leading-[1.08]">
            LET'S CREATE<br />
            <span className="text-gradient-accent">SOMETHING GREAT.</span>
          </h2>

          <p className="mt-5 text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-normal leading-relaxed">
            Have a project, idea, or creative challenge? I’d love to hear about it.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <motion.button
              type="button"
              onClick={handleStartProject}
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02, y: -1 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-primary via-stone-500 to-accent px-8 py-4 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-white shadow-glow transition duration-300 hover:shadow-glow-purple"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <Zap className="relative h-4 w-4 text-white transition-transform duration-300 group-hover:scale-110" />
              <span className="relative">START A PROJECT</span>
              <ArrowUpRight className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </motion.button>

            <motion.a
              href="mailto:samanthacollin30@gmail.com"
              whileHover={shouldReduceMotion ? undefined : { scale: 1.02, y: -1 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className="group inline-flex items-center gap-2 rounded-full glass border border-white/10 px-7 py-4 text-xs sm:text-sm font-semibold uppercase tracking-widest text-white transition hover:bg-white/10 hover:border-white/20"
            >
              <Mail className="h-4 w-4 text-primary" />
              Email Directly
            </motion.a>
          </div>
        </motion.div>

        {/* Contact Form & Info Cards Grid */}
        <div id="contact-inquiry-form" className="grid gap-8 lg:grid-cols-[1fr_1.25fr] items-start">
          {/* Info cards on the left */}
          <motion.div
            {...getSlideIn(shouldReduceMotion, "left", 0, 0.55)}
            className="flex flex-col gap-4"
          >
            <div className="rounded-3xl glass-strong border border-white/10 p-6 md:p-8">
              <h3 className="font-display text-xl font-bold text-white mb-2">Direct Contact Details</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Reach out directly via email, phone, or LinkedIn. I usually respond within 24 hours.
              </p>
              <div className="space-y-3.5">
                {info.map((it, i) => {
                  const Wrapper: any = it.href ? "a" : "div";
                  return (
                    <motion.div key={it.label} {...getFadeUp(shouldReduceMotion, i * 0.05, 0.45, 12)}>
                      <Wrapper
                        {...(it.href
                          ? {
                              href: it.href,
                              target: it.href.startsWith("http") ? "_blank" : undefined,
                              rel: "noreferrer",
                              onClick: it.href.startsWith("http")
                                ? (e: React.MouseEvent) => {
                                    e.preventDefault();
                                    openExternal({ url: it.href!, label: it.label });
                                  }
                                : undefined,
                            }
                          : {})}
                        className="group flex items-center gap-4 rounded-2xl glass p-4 transition-all duration-300 hover:border-primary/40 hover:bg-white/[0.06] hover:-translate-y-0.5"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 text-primary ring-1 ring-white/10 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                          <it.icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">{it.label}</div>
                          <div className="truncate text-sm font-semibold text-white/90 group-hover:text-primary transition-colors">{it.value}</div>
                        </div>
                        {it.href && <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-60 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />}
                      </Wrapper>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Google Drive Selected Portfolio Card */}
            <motion.button
              type="button"
              onClick={() =>
                openExternal({ url: PORTFOLIO_URL, label: "Selected Portfolio", description: "Open the curated portfolio folder on Google Drive to view all featured work." })
              }
              whileHover={shouldReduceMotion ? undefined : { scale: 1.01, y: -2 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
              className="group flex w-full items-center gap-4 rounded-3xl bg-gradient-to-r from-primary to-accent p-5 text-left shadow-glow transition duration-300 hover:shadow-glow-purple"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white">
                <ExternalLink className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 text-white">
                <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Google Drive</div>
                <div className="truncate text-sm font-bold">View Selected Work & Deliverables</div>
              </div>
              <ArrowUpRight className="h-5 w-5 text-white transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </motion.button>
          </motion.div>

          {/* Form on the right */}
          <motion.div
            {...getSlideIn(shouldReduceMotion, "right", 0.1, 0.55)}
            className="glass-strong rounded-3xl border border-white/10 p-6 sm:p-8 md:p-10 shadow-xl relative"
          >
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white mb-1">Start a Conversation</h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6">
              Fill in your project details below and I'll get back to you promptly.
            </p>

            <AnimatePresence mode="wait">
              {status === "sent" ? (
                <motion.div
                  key="success-state"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35 }}
                  className="flex flex-col items-center justify-center text-center py-10 px-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-8 ring-emerald-500/10 mb-4">
                    <Check className="h-8 w-8 stroke-[3]" />
                  </div>
                  <h4 className="font-display text-xl font-bold text-white">Message Sent Successfully!</h4>
                  <p className="mt-2 text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
                    Thank you for reaching out! Your exact message has been sent directly to <span className="text-white font-semibold">samanthacollin30@gmail.com</span> regarding <span className="text-white font-semibold">{projectType}</span>. I will respond within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatus("idle")}
                    className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white/10 transition duration-300"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-primary" />
                    <span>Send Another Message</span>
                  </button>
                </motion.div>
              ) : (
                <form key="form-state" onSubmit={onSubmit} className="space-y-5">
                  {/* Name & Email Fields */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      ref={nameInputRef}
                      id="contact-name"
                      label="Name *"
                      name="name"
                      placeholder="Your name"
                      required
                      autoComplete="name"
                    />
                    <Field
                      id="contact-email"
                      label="Email *"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      required
                      autoComplete="email"
                    />
                  </div>

                  {/* Project Type Field */}
                  <div>
                    <label htmlFor="contact-project-type-trigger" className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                      Project Type *
                    </label>

                    {/* Quick Selection Pills */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {PROJECT_TYPE_OPTIONS.map((typeOption) => (
                        <button
                          key={typeOption}
                          type="button"
                          onClick={() => setProjectType(typeOption)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200 border cursor-pointer ${
                            projectType === typeOption
                              ? "bg-primary/20 border-primary text-white shadow-sm font-semibold"
                              : "bg-white/[0.03] border-white/10 text-muted-foreground hover:text-white hover:border-white/20"
                          }`}
                        >
                          {typeOption}
                        </button>
                      ))}
                    </div>

                    {/* Animated Filter Bar Dropdown */}
                    <ProjectTypeDropdown
                      value={projectType}
                      onChange={setProjectType}
                      options={PROJECT_TYPE_OPTIONS}
                    />
                  </div>

                  {/* Project Message Field */}
                  <div>
                    <label htmlFor="contact-message" className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
                      Project Message *
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={4}
                      placeholder="Tell me about your project scope, goals, or timeline..."
                      className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm outline-none transition focus:border-primary/60 focus:bg-white/[0.06] text-white placeholder:text-muted-foreground/60"
                    />
                  </div>

                  {/* Error State Banner */}
                  {status === "error" && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs sm:text-sm text-red-300 flex items-start gap-3"
                    >
                      <span className="shrink-0 font-bold text-red-400">✕</span>
                      <div>
                        <p className="font-semibold text-white">Message Transmission Failed</p>
                        <p className="mt-0.5 text-xs text-red-300/80">{errorMsg}</p>
                      </div>
                    </motion.div>
                  )}

                  {/* Submit Button */}
                  <motion.button
                    type="submit"
                    disabled={status === "sending"}
                    whileHover={shouldReduceMotion ? undefined : { scale: 1.01 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    className="group inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-primary via-stone-500 to-accent px-8 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-white shadow-glow transition-all duration-300 hover:shadow-glow-purple disabled:opacity-60 cursor-pointer"
                  >
                    {status === "sending" ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin text-white" />
                        <span>Sending Message…</span>
                      </>
                    ) : (
                      <>
                        <span>Send Project Message</span>
                        <Zap className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                      </>
                    )}
                  </motion.button>
                </form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const Field = forwardRef<
  HTMLInputElement,
  {
    id: string;
    label: string;
    name: string;
    type?: string;
    placeholder?: string;
    required?: boolean;
    autoComplete?: string;
  }
>(({ id, label, name, type = "text", placeholder, required, autoComplete }, ref) => {
  return (
    <div>
      <label htmlFor={id} className="block text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-2">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm outline-none transition focus:border-primary/60 focus:bg-white/[0.06] text-white placeholder:text-muted-foreground/60"
      />
    </div>
  );
});
Field.displayName = "Field";

/* ---------------- Footer ---------------- */
function Footer() {
  return (
    <footer className="relative border-t border-white/10 py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 md:flex-row">
        <div className="text-center md:text-left">
          <div className="font-display text-base font-bold text-white">Francis Galang</div>
          <div className="text-xs text-muted-foreground mt-0.5">
            Graphic Designer & Video Editor • Built for the AI Era
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> Francis Galang. All rights reserved.
        </div>
        <div className="flex items-center gap-3">
          <FooterIcon href={LINKEDIN_URL} label="LinkedIn"><Linkedin className="h-4 w-4" /></FooterIcon>
          <FooterIcon href="mailto:samanthacollin30@gmail.com" label="Email"><Mail className="h-4 w-4" /></FooterIcon>
          <FooterIcon href={PORTFOLIO_URL} label="Google Drive Portfolio"><ExternalLink className="h-4 w-4" /></FooterIcon>
        </div>
      </div>
    </footer>
  );
}

function FooterIcon({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const isExternal = href.startsWith("http");
  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel="noreferrer"
      aria-label={label}
      onClick={(e) => {
        if (isExternal) {
          e.preventDefault();
          openExternal({ url: href, label });
        }
      }}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full glass transition hover:bg-white/10 hover:text-primary"
    >
      {children}
    </a>
  );
}

/* ---------------- Back to top ---------------- */
function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 800);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-glow hover:scale-105"
          aria-label="Back to top"
        >
          <ArrowUp className="h-5 w-5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
