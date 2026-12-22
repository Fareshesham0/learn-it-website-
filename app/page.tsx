import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Cpu, Hammer, Keyboard, Wrench } from "lucide-react";
import { ContinueLearningSection } from "@/components/continue-learning-section";
import { FeatureCard, SectionHeader } from "@/components/site-ui";

const actions = [
  { icon: BookOpen, title: "Learn (54 Lessons)", description: "6 official paths across Explorer, Learner & Technical modes.", href: "/learn", tone: "mint" as const },
  { icon: Compass, title: "Explore in 3D / 2D", description: "Rotate desktop & laptop internals with games & deep specs.", href: "/explore", tone: "blue" as const },
  { icon: Wrench, title: "Fix With AI", description: "30 repair guides, difficulty counters & live diagnosis.", href: "/fix", tone: "peach" as const },
];

const popularTopics = [
  { label: "What is a computer?", href: "/learn/computer-basics/what-is-a-computer" },
  { label: "Inside a desktop PC", href: "/explore" },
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
            <h1>Learn computers.<br /><span>Explore hardware.</span><br />Fix problems.</h1>
            <p>Learn It helps everyone understand desktops and laptops — with 54 official-source lessons, interactive 3D hardware, a smart PC Builder, OS shortcuts, and AI troubleshooting.</p>
            <div className="hero-actions">
              <Link className="button-primary" href="/learn">Start learning <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link className="button-secondary" href="/build">Open PC Builder</Link>
            </div>
          </div>
          <div className="hero-art" role="img" aria-label="A desktop computer setup">
            <div className="art-content">
              <div className="art-label"><span /> 3 ADAPTIVE LEARNING LEVELS</div>
              <span className="art-sticker"><Cpu size={36} strokeWidth={1.6} aria-hidden="true" /></span>
              <div className="art-bottom">
                <p>COMPUTER BASICS · 6 PATHS · 54 LESSONS</p>
                <strong>From first click to deep hardware mastery.</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-actions page-width" aria-label="Start here">
        <div className="action-grid">
          {actions.map((action) => <FeatureCard key={action.title} {...action} />)}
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
            <h3>Build a PC or Train Shortcuts</h3>
            <p>Test real branded parts in our 3D compatibility checker with 1-click Auto-Fix, or master 96 Windows, macOS, and Linux shortcuts.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <Link className="button-secondary" href="/build"><Hammer size={15} aria-hidden="true" /> PC Builder</Link>
            <Link className="button-secondary" href="/shortcuts"><Keyboard size={15} aria-hidden="true" /> Shortcuts</Link>
          </div>
        </div>
      </section>
    </>
  );
}