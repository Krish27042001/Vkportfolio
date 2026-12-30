import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import profileImg   from "@/assets/Vamsi-hero section.png";
import signatureImg from "@/assets/Vamsi_krishna_Signature_website.png";
import "../../styles/hero.css";

/*
  Two-phase hero scroll:

  PHASE 1 — SHRINK (shrinkProgress 0 → 1)
    Photo shrinks from full-screen to a left-anchored card.

  PHASE 2 — REVEAL (revealProgress 0 → 1)
    Photo holds its shrunk position — no further movement.
    The right-side block (eyebrow tags + name + desc + signature)
    fades IN quickly at the start of this phase (revealP 0 → 0.15),
    then HOLDS at full opacity for the rest of the scroll, and only
    fades OUT right at the very end (revealP 0.88 → 1), as the hero
    section finishes and the next section takes over. Everything is
    driven per-frame off scroll position, not timers, so pacing
    always matches REVEAL_VH.
*/

const SHRINK_VH = 80;    // scroll distance (vh) for the shrink phase
const REVEAL_VH = 280;    // scroll distance (vh) for the reveal phase — extended again
const TOTAL_VH  = SHRINK_VH + REVEAL_VH;

// re-map a 0–1 progress value into a narrower window
const remap = (v: number, start: number, end: number) => {
  if (end <= start) return v >= end ? 1 : 0;
  return Math.min(Math.max((v - start) / (end - start), 0), 1);
};

export default function Hero() {
  const trackRef      = useRef<HTMLDivElement>(null);
  const photoRef       = useRef<HTMLDivElement>(null);
  const fixedWrapRef   = useRef<HTMLDivElement>(null);
  const signatureRef   = useRef<HTMLImageElement>(null);
  const infoStackRef   = useRef<HTMLDivElement>(null);
  const eyebrowRef     = useRef<HTMLDivElement>(null);
  const roleRef        = useRef<HTMLHeadingElement>(null);
  const descRef        = useRef<HTMLParagraphElement>(null);

  // raw scroll-derived targets
  const targetShrink = useRef(0);
  const targetReveal = useRef(0);
  // smoothed values actually applied to styles
  const smoothShrink = useRef(0);
  const smoothReveal = useRef(0);
  const rafId = useRef<number | null>(null);

  const [shrunk, setShrunk] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const onScroll = () => {
      const rect = track.getBoundingClientRect();
      const vh   = window.innerHeight;

      const scrolled = Math.max(0, -rect.top);

      const shrinkScrollable = (SHRINK_VH / 200) * vh;
      targetShrink.current = Math.min(scrolled / shrinkScrollable, 1);

      const revealScrolled   = Math.max(0, scrolled - shrinkScrollable);
      const revealScrollable = Math.max((REVEAL_VH / 100) * vh, 1);
      targetReveal.current = Math.min(revealScrolled / revealScrollable, 1);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    // lower factor = softer, smoother easing on both shrink and reveal
    const LERP = 0.065;

    const tick = () => {
      const dShrink = targetShrink.current - smoothShrink.current;
      smoothShrink.current += Math.abs(dShrink) > 0.0005 ? dShrink * LERP : dShrink;

      const dReveal = targetReveal.current - smoothReveal.current;
      smoothReveal.current += Math.abs(dReveal) > 0.0005 ? dReveal * LERP : dReveal;

      const shrinkP = smoothShrink.current;
      const revealP = smoothReveal.current;

      const photo = photoRef.current;
      if (photo) {
        if (shrinkP < 0.01) {
          photo.style.width        = "100%";
          photo.style.height       = "100%";
          photo.style.borderRadius = "0px";
          photo.style.boxShadow    = "none";
          setShrunk(false);
        } else if (shrinkP < 0.985) {
          const w = 100 - shrinkP * 58;
          const h = 100 - shrinkP * 26;
          const r = shrinkP * 20;
          photo.style.width        = `${w}%`;
          photo.style.height       = `${h}%`;
          photo.style.borderRadius = `${r}px`;
          photo.style.boxShadow    = "none";
          setShrunk(false);
        } else {
          // fully shrunk — locked in place, no further movement
          photo.style.width        = "42%";
          photo.style.height       = "74%";
          photo.style.borderRadius = "20px";
          photo.style.boxShadow    = "none";
          setShrunk(true);
        }
      }

      // Right-side block (eyebrow + name + desc + signature):
      // fades in fast once reveal starts, holds at full opacity, and
      // only fades out right at the very end of the hero section.
      const fadeIn  = remap(revealP, 0, 0.15);
      const fadeOut = 1 - remap(revealP, 0.88, 1);
      const stackP  = fadeIn * fadeOut;

      if (infoStackRef.current) {
        infoStackRef.current.style.opacity = `${stackP}`;
      }

      // Individual entrance stagger — all complete early, well before the
      // parent's end-of-hero fade-out kicks in, so they read as one block.
      if (eyebrowRef.current) {
        const p = remap(revealP, 0, 0.16);
        eyebrowRef.current.style.opacity   = `${p}`;
        eyebrowRef.current.style.transform = `translateY(${(1 - p) * -24}px)`;
      }
      if (roleRef.current) {
        const p = remap(revealP, 0.04, 0.22);
        roleRef.current.style.opacity   = `${p}`;
        roleRef.current.style.transform = `translateY(${(1 - p) * -24}px)`;
      }
      if (descRef.current) {
        const p = remap(revealP, 0.08, 0.28);
        descRef.current.style.opacity   = `${p}`;
        descRef.current.style.transform = `translateY(${(1 - p) * -24}px)`;
      }
      if (signatureRef.current) {
        const p = remap(revealP, 0.12, 0.32);
        signatureRef.current.style.opacity   = `${p}`;
        signatureRef.current.style.transform = `translateY(${(1 - p) * -16}px)`;
      }

      rafId.current = requestAnimationFrame(tick);
    };

    rafId.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  return (
    // TOTAL_VH covers shrink phase + extended reveal phase before About kicks in
    <div className="hero-track" ref={trackRef} style={{ height: `${TOTAL_VH}vh` }}>
      <div className="hero-sticky">

        {/* Right-side block — eyebrow tags, name, description, then
            signature at the bottom, all left-aligned to the same edge.
            Behind the photo, opacity/position driven per-frame by scroll */}
        <div className="hero-info-stack" ref={infoStackRef} aria-hidden="true">
          {/* <div className="hero-bg-word">PORTFOLIO</div> */}

          <div className="hero-info-row hero-info-row--eyebrow" ref={eyebrowRef}>
            <span className="tag tag--accent">PERFORMANCE MARKETER</span>
            <span className="tag">DIGITAL MARKETING SPECIALIST</span>
          </div>

          <h2 className="hero-info-role" ref={roleRef}>
            Vamsi Krishna M.
          </h2>

          <p className="hero-info-desc" ref={descRef}>
            I build performance-driven campaigns and conversion-focused
            funnels that turn clicks into customers.
          </p>

          <img
            ref={signatureRef}
            src={signatureImg}
            alt="Vamsi Krishna signature"
            className="hero-signature"
          />
        </div>

        {/* Fixed wrapper — photo only. Once shrink completes,
            this no longer moves for the rest of the scroll. */}
        <div className="hero-slide-wrap" ref={fixedWrapRef}>

          <div className="hero-photo-frame" ref={photoRef}>
            <img
              src={profileImg}
              alt="Vamsi Krishna"
              className={`hero-photo${shrunk ? " hero-photo--shrunk" : ""}`}
              loading="lazy"
            />
            {!shrunk && <div className="hero-photo-vignette" />}

            {!shrunk && (
              <motion.p
                className="hero-scroll-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9, duration: 0.9 }}
              >
                scroll to explore ↓
              </motion.p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}