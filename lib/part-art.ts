/**
 * Pictures of each part, rendered from our own 3D models (lib/three/detailed-pc-models.ts).
 * The folder name carries a version: browsers and the image CDN cache by URL, so replaced
 * artwork needs a new folder.
 */
const PART_DIR = "/art/r2/parts";

export const PART_ART_SIZE = 640;

export type PartArtName =
  | "cpu" | "motherboard" | "ram" | "storage" | "gpu" | "fan" | "psu" | "cooler" | "pc"
  | "battery" | "wifi" | "display" | "laptop" | "keyboard" | "hdmi" | "usbc" | "usb" | "ethernet" | "cmos";

export function partArtSrc(part: PartArtName): string {
  return `${PART_DIR}/${part}.webp`;
}

/** The same part with its printed labels removed, for quizzes. */
export function quizArtSrc(part: "cpu" | "ram" | "storage" | "gpu" | "psu" | "cmos"): string {
  return `${PART_DIR}/quiz-${part}.webp`;
}

/** Pictures for the hardware zones used by Explore and the PC builder categories. */
export const ZONE_ART: Record<string, PartArtName> = {
  cpu: "cpu",
  gpu: "gpu",
  motherboard: "motherboard",
  ram: "ram",
  ssd: "storage",
  storage: "storage",
  psu: "psu",
  cooler: "cooler",
  case: "pc",
  hdd: "storage",
  fan: "fan",
  battery: "battery",
  wifi: "wifi",
  display: "display",
  usbc: "usbc",
  hdmi: "hdmi",
  ethernet: "ethernet",
};

/** Lessons about one specific part show it in their banner; the rest show the laptop. */
export const LESSON_ART: Record<string, PartArtName> = {
  "hardware-vs-software": "motherboard",
  "input-processing-output-storage": "keyboard",
  "meet-the-cpu": "cpu",
  "what-is-ram": "ram",
  "how-storage-works": "storage",
  "what-does-a-gpu-do": "gpu",
  "the-motherboard": "motherboard",
  "ports-and-peripherals": "usb",
  "final-mission-meet-the-computer": "pc",
  "desktop-vs-laptop-architecture": "pc",
  "cpu-cores-clocks-cache": "cpu",
  "ram-generations-ddr4-ddr5": "ram",
  "nvme-sata-and-storage-tiers": "storage",
  "gpus-vram-and-displays": "gpu",
  "power-supplies-and-efficiency": "psu",
  "cooling-airflow-and-thermals": "cooler",
  "laptop-batteries-and-charging": "battery",
  "final-mission-hardware-architect": "pc",
  "wifi-standards-and-bands": "wifi",
  "routers-modems-and-ethernet": "ethernet",
  "storage-cleanup-and-ssd-health": "storage",
  "cleaning-dust-and-airflow": "fan",
  "managing-startup-apps-and-battery": "battery",
  "monitoring-temperatures-and-wear": "cooler",
  "safe-hardware-upgrades": "motherboard",
};
