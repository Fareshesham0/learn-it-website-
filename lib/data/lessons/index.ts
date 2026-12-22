import { computerBasicsPath } from "./computer-basics";
import { hardwarePath } from "./hardware";
import { usingAComputerPath } from "./using-a-computer";
import { internetAndNetworkingPath } from "./internet-and-networking";
import { maintenancePath } from "./maintenance";
import { cybersecurityPath } from "./cybersecurity";
import type { SeedLearningPath } from "./types";

export const ALL_LEARNING_PATHS: SeedLearningPath[] = [
  computerBasicsPath,
  hardwarePath,
  usingAComputerPath,
  internetAndNetworkingPath,
  maintenancePath,
  cybersecurityPath,
];

export const TOTAL_SEED_LESSONS = ALL_LEARNING_PATHS.reduce(
  (sum, path) => sum + path.lessons.length,
  0,
);
