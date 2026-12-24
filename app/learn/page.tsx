import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Cpu, Globe2, HardDrive, Keyboard, ShieldCheck, Wrench } from "lucide-react";
import { LearningModeSelector } from "@/components/learning-mode-selector";
import { PageHeader, ProgressBar, StatusBadge } from "@/components/site-ui";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Learn",
  description: "Explore 6 complete computer learning paths with 54 lessons across Explorer, Learner, and Technical depths.",
};
export const dynamic = "force-dynamic";

const ICON_MAP = {
  keyboard: Keyboard,
  cpu: Cpu,
  "hard-drive": HardDrive,
  globe: Globe2,
  wrench: Wrench,
  shield: ShieldCheck,
} as const;

const TONES = ["mint", "blue", "peach", "lemon", "mint", "blue"] as const;

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export default async function LearnPage() {
  let authenticated = false;
  let pathCards: {
    id: string;
    slug: string;
    title: string;
    description: string;
    icon: string | null;
    lessonCount: number;
    totalMinutes: number;
    completedCount: number;
  }[] = [];

  try {
    const supabase = await getRequestSupabase();
    // Run the public catalog queries and the per-user progress lookup in parallel.
    const progressPromise = getCurrentUser().then(async (user) => {
      if (!user) return { user, rows: [] as { lesson_id: string }[] };
      const { data } = await supabase
        .from("user_lesson_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("status", "completed");
      return { user, rows: data ?? [] };
    });

    const [{ data: paths }, { data: lessons }, progress] = await Promise.all([
      supabase
        .from("learning_paths")
        .select("id, slug, title, description, icon, sort_order")
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("lessons")
        .select("id, path_id, estimated_minutes")
        .eq("is_published", true),
      progressPromise,
    ]);
    authenticated = Boolean(progress.user);

    const completedSet = new Set<string>();
    progress.rows.forEach((p) => completedSet.add(p.lesson_id));

    pathCards = (paths ?? []).map((p) => {
      const pLessons = (lessons ?? []).filter((l) => l.path_id === p.id);
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        description: p.description ?? "Build real-world confidence step by step.",
        icon: p.icon,
        lessonCount: pLessons.length,
        totalMinutes: pLessons.reduce((sum, l) => sum + (l.estimated_minutes ?? 0), 0),
        completedCount: pLessons.filter((l) => completedSet.has(l.id)).length,
      };
    });
  } catch {
    pathCards = [];
  }

  const totalLessons = pathCards.reduce((sum, p) => sum + p.lessonCount, 0);

  return (
    <div className="page-main page-width">
      <PageHeader
        area="learn"
        eyebrow="Learn"
        title="Build your computer confidence"
        description={`${pathCards.length || 6} complete learning paths and ${totalLessons || 54} real-world lessons sourced from official documentation — pick the depth that fits you best.`}
      />

      <LearningModeSelector saveMode={authenticated} />

      <div className="path-catalog-grid">
        {pathCards.map((path, index) => {
          const Icon = ICON_MAP[(path.icon ?? "cpu") as keyof typeof ICON_MAP] ?? BookOpen;
          const tone = TONES[index % TONES.length];
          const pct = path.lessonCount > 0 ? Math.round((path.completedCount / path.lessonCount) * 100) : 0;

          return (
            <Link className="path-catalog-card" href={`/learn/${path.slug}`} key={path.id}>
              <div className="path-catalog-top">
                <span className={`icon-tile ${tone}`}>
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <StatusBadge tone={pct === 100 ? "success" : path.completedCount > 0 ? "info" : "neutral"}>
                  {pct === 100 ? "Complete" : `${path.lessonCount} lessons`}
                </StatusBadge>
              </div>
              <h2>{path.title}</h2>
              <p>{path.description}</p>
              <div className="path-catalog-meta">
                <span><BookOpen size={14} aria-hidden="true" /> {path.lessonCount} lessons</span>
                <span><Clock3 size={14} aria-hidden="true" /> {formatMinutes(path.totalMinutes)}</span>
                <span className="path-open-arrow">Open <ArrowRight size={14} aria-hidden="true" /></span>
              </div>
              {authenticated && path.lessonCount > 0 && (
                <ProgressBar
                  value={path.completedCount}
                  max={path.lessonCount}
                  label={`${path.completedCount} of ${path.lessonCount} completed`}
                  showValue={false}
                />
              )}
            </Link>
          );
        })}
      </div>

      {pathCards.length === 0 && (
        <p className="inline-note">
          Learning paths are currently unavailable. Check Supabase connection settings and refresh.
        </p>
      )}
    </div>
  );
}
