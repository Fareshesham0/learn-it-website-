export type MachineKind = "desktop" | "laptop";

type PartRule = { name: string; vital: boolean; effect: string };

const SHARED: Record<string, PartRule> = {
  cpu: { name: "processor (CPU)", vital: true, effect: "Nothing can run without it." },
  ram: { name: "memory (RAM)", vital: true, effect: "The computer has nowhere to load what it is working on." },
  motherboard: { name: "motherboard", vital: true, effect: "It connects every other part." },
};

const SSD: PartRule = { name: "SSD", vital: false, effect: "It switches on, but there is no Windows or files to load." };

const RULES: Record<MachineKind, Record<string, PartRule>> = {
  desktop: {
    ...SHARED,
    psu: { name: "power supply", vital: true, effect: "No electricity reaches the parts." },
    cooler: { name: "CPU cooler", vital: true, effect: "The processor would overheat in seconds, so the PC shuts itself off." },
    gpu: { name: "graphics card", vital: false, effect: "It still runs, but games need it and the monitor must plug into the motherboard." },
    ssd: SSD,
    storage: SSD,
    fan: { name: "case fan", vital: false, effect: "It still runs, only hotter." },
  },
  laptop: {
    ...SHARED,
    battery: { name: "battery", vital: true, effect: "This laptop isn't plugged in, so it loses power." },
    cooler: { name: "cooling system", vital: true, effect: "The chips would overheat, so it shuts itself off." },
    gpu: { name: "graphics chip", vital: true, effect: "On a laptop it is soldered to the board and can't really be removed." },
    ssd: SSD,
    wifi: { name: "Wi-Fi card", vital: false, effect: "Everything works except wireless internet." },
  },
};

function findRule(machine: MachineKind, part: string): PartRule | undefined {
  return RULES[machine][part.startsWith("fan-") ? "fan" : part];
}

/** Parts a visitor can pull out of the 3D model. */
export function isRemovable(machine: MachineKind, part: string): boolean {
  return part !== "motherboard" && findRule(machine, part) !== undefined;
}

/** What a machine with these parts missing would do when you press the power button. */
export function checkPowerOn(machine: MachineKind, missing: string[]): { canStart: boolean; message: string | null } {
  const rules = missing.map((part) => findRule(machine, part)).filter((r): r is PartRule => Boolean(r));
  const vital = rules.find((r) => r.vital);
  if (vital) return { canStart: false, message: `Won't start: the ${vital.name} is missing. ${vital.effect}` };
  const last = rules.at(-1);
  return { canStart: true, message: last ? `The ${last.name} is out. ${last.effect}` : null };
}
