import type { XpEventType } from "@/lib/supabase/database.types";

export type XpRewardItem = {
  eventType: XpEventType;
  label: string;
  xp: number;
  where: string;
  href: string;
  badgeSlug?: string;
};

export const XP_REWARD_GUIDE: XpRewardItem[] = [
  { eventType: "lesson_completed", label: "Complete a Lesson", xp: 20, where: "Learn", href: "/learn" },
  { eventType: "final_mission_completed", label: "Finish a Final Mission", xp: 50, where: "Learn", href: "/learn" },
  { eventType: "path_completed", label: "Complete a Learning Path", xp: 100, where: "Learn", href: "/learn" },
  { eventType: "virtual_assembly_completed", label: "Virtual PC Assembly", xp: 60, where: "Explore", href: "/explore?mode=assembly", badgeSlug: "virtual-builder" },
  { eventType: "cable_sim_completed", label: "Cable Connection Simulator", xp: 40, where: "Explore", href: "/explore?mode=cables", badgeSlug: "cable-master" },
  { eventType: "laptop_teardown_completed", label: "Safe Laptop Teardown", xp: 35, where: "Explore", href: "/explore?mode=laptop-teardown", badgeSlug: "laptop-tech" },
  { eventType: "hardware_id_completed", label: "Hardware ID Game", xp: 30, where: "Explore", href: "/explore?mode=id-game", badgeSlug: "hardware-spotter" },
  { eventType: "daily_shortcut_completed", label: "Daily Shortcut Challenge", xp: 25, where: "Shortcuts", href: "/shortcuts", badgeSlug: "shortcut-sprinter" },
  { eventType: "diagnostic_completed", label: "Guided Troubleshooting Report", xp: 20, where: "PC Tools / Fix", href: "/build?tool=troubleshoot", badgeSlug: "safe-diagnostician" },
  { eventType: "shortcut_mastered", label: "Master an OS Shortcut", xp: 10, where: "Shortcuts", href: "/shortcuts", badgeSlug: "shortcut-sprinter" },
];

export function getXpEventLabel(eventType: XpEventType): string {
  switch (eventType) {
    case "final_mission_completed":
      return "Final mission completed";
    case "path_completed":
      return "Learning path completed";
    case "shortcut_mastered":
      return "Shortcut mastered";
    case "daily_shortcut_completed":
      return "Daily shortcut challenge completed";
    case "virtual_assembly_completed":
      return "Virtual PC assembly completed";
    case "hardware_id_completed":
      return "Hardware ID game completed";
    case "cable_sim_completed":
      return "Cable simulator completed";
    case "laptop_teardown_completed":
      return "Safe laptop teardown completed";
    case "diagnostic_completed":
      return "Guided diagnostic completed";
    case "lesson_completed":
    default:
      return "Lesson completed";
  }
}
