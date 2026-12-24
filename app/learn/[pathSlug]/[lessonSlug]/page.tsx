import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import "@/app/pc-tools.css";
import { LessonPresentation } from "@/components/lesson-presentation";
import { LessonProgressControls } from "@/components/lesson-progress-controls";
import { PageHeader, StatusBadge } from "@/components/site-ui";
import { LESSON_ART } from "@/lib/part-art";
import { LoadProblem } from "@/components/load-problem";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";
import type { LessonContent, OfficialSource } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ pathSlug: string; lessonSlug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pathSlug, lessonSlug } = await params;
  try {
    const supabase = await getRequestSupabase();
    const { data } = await supabase
      .from("lessons")
      .select("title, summary, learning_paths!inner(slug)")
      .eq("slug", lessonSlug)
      .eq("learning_paths.slug", pathSlug)
      .eq("is_published", true)
      .maybeSingle();
    if (data) return { title: data.title, description: data.summary ?? undefined };
  } catch {
    // The page itself explains the problem
  }
  return { title: "Lesson" };
}

function isLessonContent(val: unknown): val is LessonContent {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return Boolean(obj.explorer && obj.learner && obj.technical);
}

function parseSources(val: unknown): OfficialSource[] {
  if (!Array.isArray(val)) return [];
  return val.filter(
    (s): s is OfficialSource =>
      Boolean(s && typeof s === "object" && "title" in s && "url" in s && "publisher" in s),
  );
}

function LearningUnavailable() {
  return (
    <div className="page-main page-width">
      <LoadProblem what="This lesson" />
    </div>
  );
}

export default async function LessonPage({ params }: PageProps) {
  const { pathSlug, lessonSlug } = await params;
  let supabase;

  try {
    supabase = await getRequestSupabase();
  } catch {
    return <LearningUnavailable />;
  }

  // Start the auth check while the path/lesson queries run.
  const userPromise = getCurrentUser();
  const { data: path, error: pathError } = await supabase
    .from("learning_paths")
    .select("id, slug, title")
    .eq("slug", pathSlug)
    .eq("is_published", true)
    .maybeSingle();
  if (pathError) return <LearningUnavailable />;
  if (!path) notFound();

  const { data: lessons, error: lessonsError } = await supabase
    .from("lessons")
    .select("id, slug, title, summary, estimated_minutes, sort_order, content_json, sources")
    .eq("path_id", path.id)
    .eq("is_published", true)
    .order("sort_order", { ascending: true });
  if (lessonsError || !lessons) return <LearningUnavailable />;

  const lessonIndex = lessons.findIndex((item) => item.slug === lessonSlug);
  if (lessonIndex < 0) notFound();

  const lesson = lessons[lessonIndex];
  const user = await userPromise;
  let progressStatus: string | null = null;

  if (user) {
    const { data: progress } = await supabase
      .from("user_lesson_progress")
      .select("status")
      .eq("user_id", user.id)
      .eq("lesson_id", lesson.id)
      .maybeSingle();
    progressStatus = progress?.status ?? null;
  }

  const lessonNumber = lessonIndex + 1;
  const previousLesson = lessons[lessonIndex - 1];
  const nextLesson = lessons[lessonIndex + 1];
  const hasRichContent = isLessonContent(lesson.content_json);
  const sources = parseSources(lesson.sources);

  return (
    <div className="page-main page-width lesson-page">
      <Link className="back-link" href={`/learn/${path.slug}`}>
        <ArrowLeft size={16} aria-hidden="true" /> {path.title}
      </Link>
      <p className="eyebrow lesson-position">
        Lesson {lessonNumber} of {lessons.length}
      </p>
      <PageHeader
        area="learn"
        part={LESSON_ART[lesson.slug]}
        eyebrow={path.title}
        title={lesson.title}
        description={lesson.summary ?? "Explore this lesson at your own pace."}
      />

      <div className="lesson-meta-row">
        {lesson.estimated_minutes && (
          <span>
            <Clock3 size={16} aria-hidden="true" /> {lesson.estimated_minutes} min
          </span>
        )}
        {progressStatus && (
          <StatusBadge tone={progressStatus === "completed" ? "success" : "info"}>
            {progressStatus === "completed" ? "Completed" : "In progress"}
          </StatusBadge>
        )}
      </div>

      {hasRichContent ? (
        <LessonPresentation
          content={lesson.content_json as unknown as LessonContent}
          sources={sources}
          lessonSlug={lesson.slug}
          pathSlug={path.slug}
          isFinalMission={lesson.slug.startsWith("final-mission-")}
        />
      ) : (
        <LoadProblem what="This lesson" />
      )}

      <LessonProgressControls
        pathSlug={path.slug}
        lessonSlug={lesson.slug}
        status={progressStatus}
        authenticated={Boolean(user)}
        nextLessonHref={nextLesson ? `/learn/${path.slug}/${nextLesson.slug}` : undefined}
        isFinalMission={lesson.slug.startsWith("final-mission-")}
        isLastInPath={!nextLesson}
      />

      <nav className="lesson-navigation" aria-label="Lesson navigation">
        {previousLesson ? (
          <Link className="lesson-nav-link previous" href={`/learn/${path.slug}/${previousLesson.slug}`}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span>
              <small>Previous lesson</small>
              <strong>{previousLesson.title}</strong>
            </span>
          </Link>
        ) : (
          <Link className="lesson-nav-link previous" href={`/learn/${path.slug}`}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span>
              <small>Back to path</small>
              <strong>{path.title}</strong>
            </span>
          </Link>
        )}
        {nextLesson ? (
          <Link className="lesson-nav-link next" href={`/learn/${path.slug}/${nextLesson.slug}`}>
            <span>
              <small>Next lesson</small>
              <strong>{nextLesson.title}</strong>
            </span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
