import type { LessonContent, OfficialSource } from "@/lib/supabase/database.types";

export type SeedLesson = {
  slug: string;
  title: string;
  summary: string;
  estimated_minutes: number;
  sort_order: number;
  content_json: LessonContent;
  sources: OfficialSource[];
};

export type SeedLearningPath = {
  slug: string;
  title: string;
  description: string;
  icon: string;
  sort_order: number;
  lessons: SeedLesson[];
};
