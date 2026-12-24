import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Compass,
  Gauge,
  Hammer,
  Keyboard,
  Stethoscope,
  Tag,
  Wrench,
  Zap,
} from "lucide-react";
import "@/app/pc-tools.css";
import { ContinueLearningSection } from "@/components/continue-learning-section";
import { HomeInteractiveShowcase } from "@/components/home-interactive-showcase";
import { FeatureCard, SectionHeader } from "@/components/site-ui";

const actions = [
  { icon: BookOpen, title: "Learn (54 Lessons)", description: "6 official paths across Explorer, Learner & Technical modes.", href: "/learn", area: "learn" as const },
  { icon: Compass, title: "Explore in 3D / 2D", description: "Virtual PC Assembly, Cable Sim, Laptop Teardown & 3D internals.", href: "/explore", area: "explore" as const },
  { icon: Wrench, title: "Fix With AI", description: "30 repair guides, safe decision trees & diagnostic reports.", href: "/fix", area: "fix" as const },
];

const pcToolCards = [
  { icon: Hammer, title: "PC Builder", description: "Create compatible PCs with Quick Build, 3D/2D & Exploded views.", href: "/build" },
  { icon: Tag, title: "Price Finder", description: "Compare honest regional prices across 8 markets & retailers.", href: "/build?tool=prices" },
  { icon: Wrench, title: "Upgrade Assistant", description: "Check what you can reuse before upgrading your current PC.", href: "/build?tool=upgrade" },
  { icon: Zap, title: "Power Calculator", description: "PSU wattage, ATX 3.x connectors & monthly electricity cost.", href: "/build?tool=power" },
  { icon: Gauge, title: "Performance Lab", description: "576 sourced benchmarks across 12 titles & 18 GPUs.", href: "/build?tool=performance" },
  { icon: Activity, title: "Bottleneck Explainer", description: "Workload-aware CPU/GPU balance without fake universal %.", href: "/build?tool=bottleneck" },
];

const popularTopics = [
  { label: "What is a computer?", href: "/learn/computer-basics/what-is-a-computer" },
  { label: "Virtual PC Assembly", href: "/explore?mode=assembly" },
  { label: "Passkeys & MFA", href: "/learn/cybersecurity/passwords-passkeys-and-mfa" },
  { label: "Wi-Fi bands & routers", href: "/learn/internet-and-networking/wifi-standards-and-bands" },
  { label: "Windows / Mac / Linux shortcuts", href: "/shortcuts" },
  { label: "Plan a compatible PC", href: "/build" },
  { label: "Laptop randomly shuts off", href: "/fix?guide=laptop-randomly-shuts-off" },
];

export default function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="page-width hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">A friendlier way to learn tech</p>
            <h1>Learn computers.<br />Explore hardware.<br />Fix problems.</h1>
            <p>Learn It helps everyone understand desktops and laptops — with 54 official-source lessons, interactive 3D hardware, virtual PC assembly, a full PC Tools suite, OS shortcuts, and AI troubleshooting.</p>
            <div className="hero-actions">
              <Link className="button-primary" href="/learn">Start learning <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="button-secondary" href="/explore?mode=assembly">Try Virtual PC Build</Link>
              <Link className="button-secondary" href="/build">Open PC Tools</Link>
            </div>
          </div>
          <div className="hero-art">
            <Image className="hero-art-pc" src="/art/pc.webp" width={844} height={900} alt="A white desktop PC with a glass side showing its parts" sizes="(max-width: 700px) 60vw, 400px" preload />
            <Image className="hero-art-laptop" src="/art/laptop.webp" width={900} height={759} alt="An open laptop showing a lesson" sizes="(max-width: 700px) 50vw, 320px" preload />
          </div>
        </div>
      </section>

      <section className="home-actions page-width" aria-label="Start here">
        <div className="action-grid">
          {actions.map((action) => <FeatureCard key={action.title} {...action} />)}
        </div>
      </section>

      <HomeInteractiveShowcase />

      <section className="content-section page-width">
        <SectionHeader eyebrow="Learn-It · PC Tools" title="Smarter PC Tools" action={{ label: "Open Troubleshooting", href: "/build?tool=troubleshoot" }} />
        <div className="pc-tools-home-grid">
          {pcToolCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.title} href={card.href} className="pc-tools-home-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="pc-tools-home-icon"><Icon size={18} aria-hidden="true" /></span>
                  <strong style={{ color: "var(--color-text)" }}>{card.title}</strong>
                </div>
                <p>{card.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="content-section page-width">
        <SectionHeader eyebrow="Pick up where you left off" title="Continue Learning" action={{ label: "Browse lessons", href: "/learn" }} />
        <ContinueLearningSection />
      </section>

      <section className="content-section page-width">
        <SectionHeader eyebrow="Jump straight in" title="Popular Topics" action={{ label: "Explore all topics", href: "/learn" }} />
        <div className="topic-row">
          {popularTopics.map((topic) => (
            <Link className="topic-chip topic-chip-link" href={topic.href} key={topic.label}>
              {topic.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="content-section page-width">
        <div className="mission-panel">
          <div>
            <p className="eyebrow">Hands-on interactive tools</p>
            <h3>Diagnose Issues or Train Shortcuts</h3>
            <p>Walk safely through our Guided Troubleshooting Decision Tree, or master 96 Windows, macOS, and Linux shortcuts.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <Link className="button-secondary" href="/build?tool=troubleshoot"><Stethoscope size={15} aria-hidden="true" /> Guided Fix</Link>
            <Link className="button-secondary" href="/shortcuts"><Keyboard size={15} aria-hidden="true" /> Shortcuts</Link>
          </div>
        </div>
      </section>
    </>
  );
}