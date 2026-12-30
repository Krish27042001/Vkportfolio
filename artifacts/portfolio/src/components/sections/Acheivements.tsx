import { useEffect, useRef, useState } from "react";
import styles from "../../styles/Acheivements.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stat {
  num: string;
  label: string;
  highlight?: boolean;
}

interface Award {
  icon: string;
  title: string;
  meta: string;
  year: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────
// TODO: replace with your real numbers / certifications / awards

const achievementStats: Stat[] = [
  { num: "3+ yrs", label: "Performance marketing" },
  { num: "₹2Cr+", label: "Ad spend managed in total" }, 
  { num: "50+", label: "Campaigns launched" },
  { num: "7", label: "Industries served", highlight: true },
];

const awards: Award[] = [
  {
    icon: "🏆",
    title: "Google Ads Certified — Search & Display",
    meta: "Google Skillshop",
    year: "2024",
  },
  {
    icon: "🎯",
    title: "Meta Certified Digital Marketing Associate",
    meta: "Meta Blueprint",
    year: "2023",
  },
  {
    icon: "📈",
    title: "Top Performer — Q3 campaign ROAS",
    meta: "Agency-wide recognition",
    year: "2024",
  },
  {
    icon: "🚀",
    title: "HubSpot Inbound Marketing Certification",
    meta: "HubSpot Academy",
    year: "2023",
  },
];

// ─── Hook: intersection observer ─────────────────────────────────────────────

function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, inView };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatChip({
  stat,
  index,
  triggered,
}: {
  stat: Stat;
  index: number;
  triggered: boolean;
}) {
  return (
    <div
      className={`${styles.statChip} ${triggered ? styles.statChipVisible : ""} ${
        stat.highlight ? styles.statChipGreen : ""
      }`}
      style={{ transitionDelay: `${index * 80}ms` }}
    >
      <span className={styles.statNum}>{stat.num}</span>
      <span className={styles.statLabel}>{stat.label}</span>
    </div>
  );
}

function AwardCard({
  award,
  index,
  triggered,
}: {
  award: Award;
  index: number;
  triggered: boolean;
}) {
  return (
    <div
      className={`${styles.awardCard} ${triggered ? styles.awardCardVisible : ""}`}
      style={{ transitionDelay: `${index * 70}ms` }}
    >
      <span className={styles.awardIcon}>{award.icon}</span>

      <div className={styles.awardBody}>
        <p className={styles.awardTitle}>{award.title}</p>
        <p className={styles.awardMeta}>{award.meta}</p>
      </div>

      <span className={styles.awardYear}>{award.year}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function Acheivements() {
  const stats = useInView(0.1);
  const awardsView = useInView(0.05);

  return (
    <section className={styles.wrapper}>

      {/* ── By the numbers ── */}
      <div ref={stats.ref} className={styles.block}>
        <p className={styles.sectionLabel}>Achievements · by the numbers</p>

        <div className={styles.card}>
          <p className={styles.cardSub}>
            A snapshot of the impact delivered across campaigns and industries
          </p>

          <div className={styles.statsGrid}>
            {achievementStats.map((s, i) => (
              <StatChip
                key={s.label}
                stat={s}
                index={i}
                triggered={stats.inView}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Awards & certifications ── */}
      <div ref={awardsView.ref} className={styles.block}>
        <p className={styles.sectionLabel}>Awards & certifications</p>

        <div className={styles.awardsGrid}>
          {awards.map((a, i) => (
            <AwardCard
              key={a.title}
              award={a}
              index={i}
              triggered={awardsView.inView}
            />
          ))}
        </div>
      </div>

    </section>
  );
}