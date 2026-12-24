import type { PlacementHint } from "@/lib/three/removable-parts";

export type MachineKind = "desktop" | "laptop";

type PartRule = {
  name: string;
  vital: boolean;
  effect: string;
  /** Completes "It goes ...". */
  place: string;
};

const SHARED: Record<string, PartRule> = {
  cpu: { name: "processor (CPU)", vital: true, effect: "Nothing can run without it.", place: "in the square socket near the top of the motherboard" },
  ram: { name: "memory (RAM)", vital: true, effect: "The computer has nowhere to load what it is working on.", place: "in the long slots beside the processor" },
  motherboard: { name: "motherboard", vital: true, effect: "It connects every other part.", place: "flat against the back wall, before everything else" },
};

const SSD: PartRule = { name: "SSD", vital: false, effect: "It switches on, but there is no Windows or files to load.", place: "in the short slot just below the processor" };

const RULES: Record<MachineKind, Record<string, PartRule>> = {
  desktop: {
    ...SHARED,
    psu: { name: "power supply", vital: true, effect: "No electricity reaches the parts.", place: "in the bay at the bottom of the case" },
    cooler: { name: "CPU cooler", vital: true, effect: "The processor would overheat in seconds, so the PC shuts itself off.", place: "on top of the processor" },
    gpu: { name: "graphics card", vital: false, effect: "It still runs, but games need it and the monitor must plug into the motherboard.", place: "in the long slot across the middle of the motherboard" },
    ssd: SSD,
    storage: SSD,
    fan: { name: "case fan", vital: false, effect: "It still runs, only hotter.", place: "on a fan mount at the front or back of the case" },
  },
  laptop: {
    ...SHARED,
    motherboard: { ...SHARED.motherboard, place: "in the back half of the laptop, above the battery" },
    battery: { name: "battery", vital: true, effect: "This laptop isn't plugged in, so it loses power.", place: "in the wide space under the trackpad" },
    cooler: { name: "cooling system", vital: true, effect: "The chips would overheat, so it shuts itself off.", place: "over the processor and graphics chip, with a fan on each side" },
    gpu: { name: "graphics chip", vital: true, effect: "On a laptop it is soldered to the board and can't really be removed.", place: "on the motherboard, right of the processor" },
    ssd: SSD,
    wifi: { name: "Wi-Fi card", vital: false, effect: "Everything works except wireless internet.", place: "in the small slot at the left edge of the motherboard" },
  },
};

function findRule(machine: MachineKind, part: string): PartRule | undefined {
  return RULES[machine][part.startsWith("fan-") ? "fan" : part];
}

/** Parts a visitor can pull out of the 3D model. */
export function isRemovable(machine: MachineKind, part: string): boolean {
  return findRule(machine, part) !== undefined;
}

/** What a machine with these parts missing would do when you press the power button. */
export function checkPowerOn(machine: MachineKind, missing: string[]): { canStart: boolean; message: string | null } {
  const rules = missing.map((part) => findRule(machine, part)).filter((r): r is PartRule => Boolean(r));
  const vital = rules.find((r) => r.vital);
  if (vital) return { canStart: false, message: `Won't start: the ${vital.name} is missing. ${vital.effect}` };
  const last = rules.at(-1);
  return { canStart: true, message: last ? `The ${last.name} is out. ${last.effect}` : null };
}

/** Parts plugged into the motherboard, which come along when it is pulled out. */
export const BOARD_PARTS: ReadonlySet<string> = new Set(["cpu", "gpu", "cooler", "ram", "ssd", "storage", "wifi"]);

/** The cooler sits on the chips, so it has to be off before they can go in. */
export function findBlocker(machine: MachineKind, part: string, isFitted: (part: string) => boolean): string | null {
  const underCooler = part === "cpu" || (machine === "laptop" && part === "gpu");
  return underCooler && isFitted("cooler") ? "cooler" : null;
}

/** Plain-language feedback while someone holds or drops a part. */
export function describePlacement(machine: MachineKind, hint: PlacementHint): { tone: "info" | "good" | "bad"; text: string } {
  const rule = findRule(machine, hint.part);
  const name = rule?.name ?? "part";
  const goesIn = `The ${name} goes ${rule?.place ?? "in the blue outline"}.`;
  if (hint.state === "right") return { tone: "good", text: `That's the right spot. Let go to fit the ${name}.` };
  if (hint.state === "placed") return { tone: "good", text: `The ${name} is back in place.` };
  if (hint.state !== "wrong") return { tone: "info", text: `${goesIn} Drag it onto the blue outline to fit it.` };
  if (hint.reason === "wrong-side") {
    return {
      tone: "bad",
      text: machine === "desktop" ? "Parts can't go in from this side. Turn the case to its glass side first." : "Parts go in from above. Turn the laptop so you can see inside.",
    };
  }
  if (hint.reason === "blocked") return { tone: "bad", text: `The CPU cooler is in the way. Take it off first, then fit the ${name}.` };
  const over = hint.over ? findRule(machine, hint.over)?.name : undefined;
  return { tone: "bad", text: over ? `Wrong place: that's where the ${over} goes. ${goesIn}` : `Wrong place. ${goesIn}` };
}
