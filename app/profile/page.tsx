import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { ProfileForm } from "@/components/profile-form";
import { EmptyState, PageHeader, ProgressBar, SectionHeader, StatusBadge, Button } from "@/components/site-ui";
import { signOutAction } from "@/app/actions/auth";
import { getCurrentUser, getRequestSupabase } from "@/lib/supabase/session";
import { getLearningProgressOverview } from "@/lib/learning-progress";
import { getAuthenticatedUserBadges, type AwardedBadge } from "@/lib/badges";
import {
  getAuthenticatedUserEventTypes,
  getAuthenticatedUserRecentXpEvents,
  getAuthenticatedUserXpSummary,
  XP_REWARD_GUIDE,
  type RecentXpEvent,
} from "@/lib/xp";
import type { XpEventType } from "@/lib/supabase/database.types";
import "@/app/pc-tools.css";
import Link from "next/link";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

/** The rest are a tap away in the PC Builder. */
const PROFILE_BUILDS = 6;

export default async function ProfilePage() {
  let supabase;
  try {
    supabase = await getRequestSupabase();
  } catch {
    return (
      <div className="page-main page-width">
        <PageHeader eyebrow="Profile" title="Accounts aren't available right now" description="Please try again later." />
        <p className="inline-note">Copy .env.example to .env.local, add your project values, then restart the development server.</p>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, display_name, learning_mode, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  let learningOverview = null;
  let xpSummary = null;
  let recentXpEvents: RecentXpEvent[] = [];
  let completedEventTypes = new Set<XpEventType>();
  let awardedBadges: AwardedBadge[] = [];
  let savedBuilds: { id: string; name: string; parts: Record<string, string | undefined>; compatibility_status: string; estimated_wattage: number; updated_at: string }[] = [];
  try {
    // These are independent reads — fetch them in parallel instead of one after another.
    const [overview, xp, recent, doneTypes, badges, { data: buildsData }] = await Promise.all([
      getLearningProgressOverview(supabase, user.id),
      getAuthenticatedUserXpSummary(supabase),
      getAuthenticatedUserRecentXpEvents(supabase, 10),
      getAuthenticatedUserEventTypes(supabase),
      getAuthenticatedUserBadges(supabase),
      supabase
        .from("pc_builds")
        .select("id, name, parts, compatibility_status, estimated_wattage, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
    ]);
    learningOverview = overview;
    xpSummary = xp;
    recentXpEvents = recent;
    completedEventTypes = doneTypes;
    awardedBadges = badges;
    savedBuilds = (buildsData ?? []) as typeof savedBuilds;
  } catch {
    learningOverview = null;
    xpSummary = null;
    recentXpEvents = [];
    completedEventTypes = new Set();
    awardedBadges = [];
    savedBuilds = [];
  }

  return (
    <div className="page-main page-width">
      <div className="profile-heading-row">
        <PageHeader eyebrow="Profile" title="Your account" description="Your account details and learning preferences." />
        <form action={signOutAction}><Button variant="secondary" type="submit">Sign out</Button></form>
      </div>
      <section className="account-card" aria-labelledby="account-details-heading">
        <div className="account-card-heading">
          <div><p className="eyebrow">Account details</p><h2 id="account-details-heading">Your Learn It profile</h2></div>
          {user.email_confirmed_at && <StatusBadge tone="success">Email verified</StatusBadge>}
        </div>
        <dl className="account-email">
          <div><dt>Email address</dt><dd>{user.email}</dd></div>
        </dl>
        {profile ? (
          <ProfileForm displayName={profile.display_name ?? ""} learningMode={profile.learning_mode} />
        ) : (
          <p className="auth-message auth-message-error" role="alert">
            {profileError
              ? "Your profile couldn't load right now. Please try again in a minute."
              : "Your profile record is not ready yet. Contact support if this continues."}
          </p>
        )}
      </section>
      {xpSummary && (
        <section className="profile-section profile-xp-section" aria-labelledby="profile-xp-heading">
          <div className="profile-xp-card">
            <div className="profile-xp-heading">
              <div>
                <p className="eyebrow">XP and level</p>
                <h2 id="profile-xp-heading">Level {xpSummary.currentLevel}</h2>
              </div>
              <strong>{xpSummary.totalXp} XP</strong>
            </div>
            <ProgressBar
              value={xpSummary.xpTowardNextLevel}
              max={xpSummary.xpNeededForNextLevel}
              label={`${xpSummary.xpTowardNextLevel} / ${xpSummary.xpNeededForNextLevel} XP toward Level ${xpSummary.currentLevel + 1}`}
              showValue={false}
            />
            <p className="profile-xp-detail">
              {xpSummary.xpTowardNextLevel} / {xpSummary.xpNeededForNextLevel} XP toward Level {xpSummary.currentLevel + 1}
              <span>{xpSummary.xpRemainingForNextLevel} XP remaining</span>
            </p>
          </div>
        </section>
      )}
      <section className="profile-section">
        <SectionHeader eyebrow="Unified progression" title="Platform Quests &amp; Hands-On Challenges" />
        <div className="home-xp-grid">
          {XP_REWARD_GUIDE.map((q) => {
            const done = completedEventTypes.has(q.eventType);
            return (
              <Link key={q.eventType} href={q.href} className={`home-xp-item${done ? " is-quest-done" : ""}`}>
                <div>
                  <strong>{done ? "✓ " : ""}{q.label}</strong>
                  <small>{q.where}</small>
                </div>
                <span className={`pct-badge ${done ? "is-ok" : "is-info"}`}>{done ? "Completed" : `+${q.xp} XP`}</span>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="profile-section profile-learning-section">
        <SectionHeader eyebrow="Your learning" title="Learning Progress" />
        {learningOverview ? (
          <>
            <div className="profile-learning-summary">
              <div><span>Completed lessons</span><strong>{learningOverview.totalCompletedLessons}</strong></div>
              <div><span>Overall path completion</span><strong>{learningOverview.completionPercent}%</strong></div>
              <ProgressBar
                value={learningOverview.totalCompletedLessons}
                max={Math.max(learningOverview.totalLessons, 1)}
                label={`Overall path completion: ${learningOverview.completionPercent}%`}
                showValue={false}
              />
            </div>
            <div className="profile-learning-paths">
              {learningOverview.paths.length > 0 ? learningOverview.paths.map((path) => (
                <article className="profile-learning-path" key={path.id}>
                  <div className="profile-learning-path-heading">
                    <div><p className="eyebrow">{path.complete ? "Completed path" : "Active path"}</p><h3>{path.title}</h3></div>
                    <StatusBadge tone={path.complete ? "success" : "info"}>{path.completionPercent}%</StatusBadge>
                  </div>
                  <p>{path.completedLessons} of {path.totalLessons} lessons completed</p>
                  <ProgressBar value={path.completedLessons} max={Math.max(path.totalLessons, 1)} label={`${path.title} completion: ${path.completionPercent}%`} showValue={false} />
                </article>
              )) : (
                <div className="profile-learning-empty">
                  <EmptyState title="No learning path started yet" description="Start with Computer Basics and your progress will appear here." />
                </div>
              )}
            </div>
            <Link
              className="button-primary profile-continue-button"
              href={learningOverview.recommendation
                ? `/learn/${learningOverview.recommendation.pathSlug}/${learningOverview.recommendation.lessonSlug}`
                : "/learn"}
            >
              Continue Learning
            </Link>
          </>
        ) : (
          <p className="auth-message auth-message-error" role="alert">Learning progress could not be loaded right now.</p>
        )}
      </section>
      <section className="profile-section profile-badges-section">
        <SectionHeader eyebrow="Badges" title="Achievements" />
        {awardedBadges.length > 0 ? (
          <div className="badge-grid">
            {awardedBadges.map((badge) => (
              <article className="badge-card" key={badge.id}>
                <span className="badge-icon" aria-hidden="true">{badge.icon ?? badge.title.slice(0, 1)}</span>
                <div>
                  <h3>{badge.title}</h3>
                  <p>{badge.description}</p>
                  <small>Awarded <LocalTime iso={badge.awardedAt} /></small>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="profile-learning-empty">
            <EmptyState title="No badges yet" description="Complete lessons, virtual PC assembly, cable labs, or shortcuts to unlock badges here." />
          </div>
        )}
      </section>
      <section className="profile-section profile-xp-activity">
        <SectionHeader eyebrow="Recent XP" title="XP Activity" />
        {recentXpEvents.length > 0 ? (
          <ol className="xp-activity-list">
            {recentXpEvents.map((event) => (
              <li key={`${event.createdAt}-${event.eventType}-${event.eventKey}`}>
                <strong>+{event.xpAmount} XP</strong>
                <span>{event.label}</span>
                <LocalTime iso={event.createdAt} withTime />
              </li>
            ))}
          </ol>
        ) : (
          <div className="profile-learning-empty">
            <EmptyState title="No XP activity yet" description="Complete a lesson or interactive lab and your XP activity will appear here." />
          </div>
        )}
      </section>
      <section className="profile-section profile-builds-section">
        <SectionHeader
          eyebrow="PC Builder"
          title="My Saved Builds"
          action={{ label: "Open PC Builder", href: "/build" }}
        />
        {savedBuilds.length > 0 ? (
          <div className="my-builds-grid">
            {savedBuilds.slice(0, PROFILE_BUILDS).map((build) => {
              const tone = build.compatibility_status === "ready" ? "success" : build.compatibility_status === "warnings" ? "warning" : "error";
              return (
                <article className="saved-build-card" key={build.id}>
                  <div className="saved-build-head">
                    <div>
                      <h3>{build.name}</h3>
                      <small>Updated <LocalTime iso={build.updated_at} /></small>
                    </div>
                    <StatusBadge tone={tone}>{build.compatibility_status}</StatusBadge>
                  </div>
                  <div className="saved-build-stats">
                    <span><strong>{Object.values(build.parts ?? {}).filter(Boolean).length}</strong> {Object.values(build.parts ?? {}).filter(Boolean).length === 1 ? "part" : "parts"}</span>
                    <span><strong>{build.estimated_wattage}W</strong> draw</span>
                  </div>
                  <Link className="button-secondary" href={`/build?build=${build.id}`}>
                    Open in Builder
                  </Link>
                </article>
              );
            })}
            {savedBuilds.length > PROFILE_BUILDS && (
              <Link className="button-secondary" href="/build?tool=my-builds">See all {savedBuilds.length} builds</Link>
            )}
          </div>
        ) : (
          <div className="profile-learning-empty">
            <EmptyState title="No saved PC builds yet" description="Plan a custom desktop in the 3D PC Builder and save it under any name." />
          </div>
        )}
      </section>
    </div>
  );
}
