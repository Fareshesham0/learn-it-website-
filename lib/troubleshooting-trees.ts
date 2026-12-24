import type { TroubleshootingAnswerEntry, TroubleshootingFlow } from "@/lib/pc-tools-types";

/**
 * Reviewed, safety-first guided troubleshooting decision trees covering all 7
 * roadmap categories. External zero-risk checks always come first; physical/internal
 * checks require an explicit power-off + unplug safety gate. Never instructs users
 * to open a PSU or touch live circuitry.
 */

const HAZARD_GATE_NODE = {
  id: "hazard-check",
  title: "Quick Safety Check First",
  safetyLevel: "stop_hazard" as const,
  question: "Before touching anything, do you notice a swollen/bulging battery (lifting trackpad or puffed case), burning smell, smoke, sparks, liquid spill, electric shock, or repeated circuit-breaker trips?",
  whyItMatters: "Electrical, liquid, and damaged lithium battery hazards can ignite or injure you if powered on, charged, or punctured.",
  expectedOutcome: "Confirm none of these hazards are present before continuing.",
  diagramId: "battery-hazard" as const,
  options: [
    { label: "Yes — I see/smell a hazard, swollen battery, or spill", nextNodeId: "escalate-hazard" },
    { label: "No hazards — safe to continue", nextNodeId: "step-1" },
  ],
};

const ESCALATE_HAZARD_NODE = {
  id: "escalate-hazard",
  title: "Stop Immediately — Professional Repair Needed",
  safetyLevel: "stop_hazard" as const,
  question: "Unplug from the wall (only if safe to touch the plug dry) and stop using the device immediately.",
  whyItMatters: "Continuing to power or charge a damaged PSU, liquid-soaked laptop, or swollen lithium battery risks fire, chemical leak, or electric shock.",
  diagramId: "battery-hazard" as const,
  isTerminal: true,
  terminalStatus: "escalated_safety" as const,
  resolutionAdvice: [
    "Unplug the power cord from the wall outlet (do NOT touch wet or charred cables).",
    "For swollen batteries: NEVER puncture, squeeze, pry a glued battery, or place it on a charger. Move it away from flammable materials.",
    "For liquid spills: keep it powered OFF — do not use a hairdryer or rice.",
    "Never open a power supply unit (PSU) — internal capacitors store dangerous high voltage even when unplugged.",
    "Contact a certified repair technician and hand them your downloadable Diagnostic Report below.",
  ],
  relatedGuideSlugs: ["swollen-laptop-battery-emergency", "liquid-spill-on-laptop-emergency"],
  options: [],
};

export const TROUBLESHOOTING_FLOWS: TroubleshootingFlow[] = [
  {
    slug: "no-power",
    category: "No power",
    title: "No Power (Completely Dead)",
    subtitle: "No lights, no fans, nothing happens when pressing the power button.",
    icon: "power",
    estimatedMinutes: 5,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Test the Wall Outlet & Power Strip",
        safetyLevel: "safe_external",
        question: "Plug a lamp or phone charger into the same wall outlet/power strip. Does it receive power?",
        checkAction: "Try bypassing the power strip and plugging the PC/charger straight into a known-working wall outlet.",
        whyItMatters: "Tripped surge protectors and loose wall plugs are the #1 cause of sudden 'dead PC' reports.",
        expectedOutcome: "The test device turns on and the PC power cord is firmly seated at both ends.",
        options: [
          { label: "Power strip was off/faulty — PC turns on now!", nextNodeId: "resolved-power" },
          { label: "Outlet works, still completely dead", nextNodeId: "step-2" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Check Rear PSU Switch (I/O) & Laptop Charger LED",
        safetyLevel: "safe_external",
        diagramId: "psu-switch",
        question: "Desktop: is the rear PSU switch flipped to 'I' (ON)? Laptop: try holding power for 30 seconds unplugged, then reconnect charger.",
        checkAction: "On desktops, confirm the rocker switch beside the power cord shows 'I' pressed down. On laptops, perform a 30-second static drain.",
        whyItMatters: "It's very easy to bump the rear switch to 'O' while plugging in USB cables or cleaning.",
        expectedOutcome: "You see motherboard standby LEDs, keyboard backlight, or charging indicator light.",
        options: [
          { label: "PC/laptop powered back on!", nextNodeId: "resolved-power" },
          { label: "Still no lights or fan spin", nextNodeId: "step-3" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Inspect Power Cable & Front-Panel Switch (Internal)",
        safetyLevel: "caution_internal",
        requiresSafetyGate: true,
        safetyGateText: "Shut down, unplug from the wall, flip the PSU switch to 'O', and hold the power button for 15 seconds before opening the case. Never open the PSU box itself.",
        question: "After verifying the power cord is firm, look at the 24-pin motherboard cable and tiny front-panel PWR_SW header inside a desktop. Are they fully seated?",
        checkAction: "Gently press the 24-pin ATX and 8-pin CPU latches to verify they haven't backed out, and confirm the case PWR_SW plug sits on the right header pins.",
        whyItMatters: "A loose 24-pin or front-panel button cable stops the PSU from receiving the turn-on signal.",
        expectedOutcome: "Connectors click flush with the motherboard latches.",
        options: [
          { label: "Reseating a cable fixed it — it powers on!", nextNodeId: "resolved-power" },
          { label: "Everything is seated, still dead", nextNodeId: "handoff-no-power" },
        ],
      },
      "resolved-power": {
        id: "resolved-power",
        title: "Power Restored!",
        safetyLevel: "safe_external",
        question: "Your device is receiving power again.",
        whyItMatters: "Checking external outlets and cables first saved unnecessary hardware swaps.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "If a surge protector tripped, consider replacing it with a rated surge protector.",
          "If your PC turns on but shows no image on screen, run the 'Power, No Display' diagnostic flow next.",
        ],
        relatedGuideSlugs: ["pc-wont-turn-on-completely-dead", "laptop-plugged-in-not-charging"],
        options: [],
      },
      "handoff-no-power": {
        id: "handoff-no-power",
        title: "Technician Handoff Recommended",
        safetyLevel: "caution_internal",
        question: "External power and main cable seating passed — the fault may be the power supply unit, motherboard, or laptop DC-in/battery.",
        whyItMatters: "Testing PSUs or motherboard rails safely requires dedicated test equipment. Do NOT open the PSU enclosure.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Copy the Technician Handoff Summary below before visiting a shop or contacting warranty support.",
          "For laptops, ask about testing a known-good OEM charger first.",
          "For desktops, a shop can swap-test the PSU safely in minutes.",
        ],
        relatedGuideSlugs: ["pc-wont-turn-on-completely-dead", "laptop-plugged-in-not-charging"],
        options: [],
      },
    },
  },
  {
    slug: "power-no-display",
    category: "Power but no display",
    title: "Power On, No Display Signal",
    subtitle: "Fans spin and lights turn on, but the monitor shows black or 'No Signal'.",
    icon: "monitor",
    estimatedMinutes: 6,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Confirm Monitor Power, Input & Cable",
        safetyLevel: "safe_external",
        diagramId: "gpu-vs-mobo-hdmi",
        question: "Check the monitor's power LED and input menu (HDMI 1 / HDMI 2 / DisplayPort). Also verify the cable is plugged into the GPU, NOT the upper motherboard port (if you have a GPU).",
        checkAction: "Reseat both ends of the HDMI/DisplayPort cable and manually select the matching input source on the monitor.",
        whyItMatters: "Plugging into the motherboard HDMI port on a PC with a dedicated GPU (or an F-series CPU) guarantees a black screen.",
        expectedOutcome: "Monitor switches from 'No Signal' to BIOS or Windows desktop.",
        options: [
          { label: "Image appeared after switching port/input!", nextNodeId: "resolved-display" },
          { label: "Still 'No Signal' — check debug LEDs next", nextNodeId: "step-2" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Test Another Cable or Display",
        safetyLevel: "safe_external",
        question: "If possible, try a different HDMI/DP cable or plug into a TV/spare monitor. Do you get an image?",
        checkAction: "Swap just the video cable first, then test the secondary screen.",
        whyItMatters: "Eliminates bad cables or monitors before opening the PC case.",
        expectedOutcome: "Picture appears on the alternate cable or screen.",
        options: [
          { label: "Yes — old cable or monitor was faulty", nextNodeId: "resolved-display" },
          { label: "No — still blank on another cable/display", nextNodeId: "step-3" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Check Motherboard Debug LEDs (DRAM / VGA / CPU / BOOT)",
        safetyLevel: "safe_external",
        question: "Look through the glass side panel (no need to touch inside). Is a tiny labeled LED stuck glowing solid red/amber/white?",
        checkAction: "Watch for CPU, DRAM, VGA, or BOOT LEDs for 60 seconds after powering on (DDR5 memory training can take 1–2 minutes on first boot).",
        whyItMatters: "Diagnostic LEDs pinpoint which component stalled POST without blind guessing.",
        expectedOutcome: "LED cycles through CPU -> DRAM -> VGA -> BOOT and turns off.",
        options: [
          { label: "DRAM LED stuck on (or no display after move)", nextNodeId: "step-ram" },
          { label: "VGA LED stuck on", nextNodeId: "step-gpu" },
          { label: "No debug LEDs / CPU LED stuck", nextNodeId: "handoff-display" },
        ],
      },
      "step-ram": {
        id: "step-ram",
        title: "Reseat RAM Sticks Safely",
        safetyLevel: "caution_internal",
        diagramId: "ram-reseat",
        requiresSafetyGate: true,
        safetyGateText: "Shut down, unplug the wall power cable, flip PSU switch to 'O', hold power for 15 seconds, and discharge static electricity before touching RAM.",
        question: "After powering off and unplugging, unclip and firmly re-seat each RAM stick until the side latch clicks. Test with just ONE stick in slot A2 if needed.",
        checkAction: "Push straight down evenly on both ends until the retention clip snaps shut.",
        whyItMatters: "Unseated or dirty RAM contacts are the #1 cause of 'fans spin, no signal' after shipping, moving, or building.",
        expectedOutcome: "System POSTs and shows BIOS/Windows after powering back on.",
        options: [
          { label: "Reseating RAM brought the display back!", nextNodeId: "resolved-display" },
          { label: "Still no display after RAM check", nextNodeId: "handoff-display" },
        ],
      },
      "step-gpu": {
        id: "step-gpu",
        title: "Reseat GPU & PCIe Power Cables",
        safetyLevel: "caution_internal",
        requiresSafetyGate: true,
        safetyGateText: "Power off, unplug from the wall, drain residual power, and handle the GPU gently by its edges.",
        question: "Check that the GPU's 8-pin or 12V-2x6 power connector is pressed completely flush (no gap!) and the PCIe slot latch is closed.",
        checkAction: "Reconnect GPU power cables securely using separate cables from the PSU.",
        whyItMatters: "A half-seated power plug or loose PCIe slot stops the GPU from initializing video output.",
        expectedOutcome: "VGA LED turns off and display signal appears.",
        options: [
          { label: "Display signal restored!", nextNodeId: "resolved-display" },
          { label: "Still no signal on VGA", nextNodeId: "handoff-display" },
        ],
      },
      "resolved-display": {
        id: "resolved-display",
        title: "Display Signal Restored!",
        safetyLevel: "safe_external",
        question: "Your screen is working again.",
        whyItMatters: "Confirming cables, monitor input, and POST LEDs isolated the exact cause quickly.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "Make sure your refresh rate (e.g., 144Hz) is selected in OS Display Settings.",
          "Install the latest official GPU driver if you replaced or reseated the graphics card.",
        ],
        relatedGuideSlugs: ["pc-turns-on-no-display-signal", "external-monitor-not-detected-usbc"],
        options: [],
      },
      "handoff-display": {
        id: "handoff-display",
        title: "Technician Handoff Recommended",
        safetyLevel: "caution_internal",
        question: "Basic cable, input, debug LED, and reseat checks did not restore signal.",
        whyItMatters: "Further isolation (BIOS flashback, spare GPU/CPU/RAM swap) is safest with test parts.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Share your Technician Handoff Summary — especially which debug LED stayed lit.",
          "If this is a new build with a Ryzen 9000 or 5700X3D CPU, mention verifying motherboard BIOS version.",
        ],
        relatedGuideSlugs: ["pc-turns-on-no-display-signal"],
        options: [],
      },
    },
  },
  {
    slug: "boot-failure",
    category: "Boot failure",
    title: "Boot Failure / BIOS Loop",
    subtitle: "Stuck in BIOS, 'No Boot Device Found', or infinite restart loop.",
    icon: "boot",
    estimatedMinutes: 6,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Unplug USB Flash Drives & External Storage",
        safetyLevel: "safe_external",
        question: "Disconnect every USB thumb drive, SD card, and external hard drive, then restart. Does it boot normally?",
        checkAction: "Keep only keyboard, mouse, and monitor attached and press Restart.",
        whyItMatters: "PCs frequently try to boot from an unbootable USB drive or external disk.",
        expectedOutcome: "Operating system logo loads normally.",
        options: [
          { label: "Booted into my OS!", nextNodeId: "resolved-boot" },
          { label: "Still loops back to BIOS / No Boot Device", nextNodeId: "step-2" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Check Storage Detection in BIOS",
        safetyLevel: "safe_external",
        question: "Inside BIOS (Storage / NVMe / Boot menu), is your SSD/HDD still listed by name and set as Boot Option #1?",
        checkAction: "Check 'Boot Priority' and ensure 'Windows Boot Manager' (or your OS drive) is first.",
        whyItMatters: "Separates a BIOS boot-order glitch from a loose or failing SSD.",
        expectedOutcome: "Your SSD appears by model name in the storage list.",
        options: [
          { label: "SSD is listed, but boot order was wrong", nextNodeId: "resolved-boot" },
          { label: "SSD is listed, but OS fails/blue-screens", nextNodeId: "step-3" },
          { label: "SSD is missing from BIOS completely", nextNodeId: "handoff-boot" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Try Safe Mode / Startup Repair",
        safetyLevel: "safe_external",
        question: "Boot into Windows Recovery (interrupt boot twice or use a Windows USB) and run Startup Repair or uninstall recent updates. Did it recover?",
        checkAction: "Try 'Uninstall latest quality update' or 'Startup Repair' before considering any reinstall.",
        whyItMatters: "Corrupted updates or GPU drivers often break OS startup while your files remain completely intact.",
        expectedOutcome: "Windows reaches the login screen safely.",
        options: [
          { label: "Yes — OS booted after recovery!", nextNodeId: "resolved-boot" },
          { label: "Still stuck in boot loop", nextNodeId: "handoff-boot" },
        ],
      },
      "resolved-boot": {
        id: "resolved-boot",
        title: "Boot Issue Resolved!",
        safetyLevel: "safe_external",
        question: "Your computer boots into the operating system normally.",
        whyItMatters: "Check BIOS boot priority and keep backups up to date.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "Back up important documents immediately if you encountered a boot error.",
          "Check SSD health (SMART status) using the drive manufacturer's official tool.",
        ],
        relatedGuideSlugs: ["boot-loop-or-no-bootable-device"],
        options: [],
      },
      "handoff-boot": {
        id: "handoff-boot",
        title: "Technician Handoff Recommended",
        safetyLevel: "caution_internal",
        question: "Your SSD is undetected in BIOS or OS recovery couldn't repair the boot loop.",
        whyItMatters: "Data recovery should come BEFORE wiping or reinstalling an OS on a suspect drive.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Do NOT format the drive if you have unbacked-up personal files.",
          "Share your Technician Handoff Summary so they can test drive health and M.2/SATA seating first.",
        ],
        relatedGuideSlugs: ["boot-loop-or-no-bootable-device", "new-ssd-not-showing-up"],
        options: [],
      },
    },
  },
  {
    slug: "overheating",
    category: "Overheating",
    title: "Overheating & Thermal Shutdowns",
    subtitle: "Loud fans, hot chassis, slowdowns (throttling), or sudden shutdowns under load.",
    icon: "thermometer",
    estimatedMinutes: 5,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Clear Airflow & Check Surface",
        safetyLevel: "safe_external",
        diagramId: "airflow-dust",
        question: "Is the device sitting on a hard flat desk with all intake/exhaust vents completely unblocked (no bed, carpet, or wall blocking exhaust)?",
        checkAction: "Move laptops onto a hard flat surface and pull desktops at least 10 cm from walls.",
        whyItMatters: "Soft fabrics suffocate bottom intakes within seconds and cause rapid thermal throttling.",
        expectedOutcome: "Temperatures drop 5–15°C and fans settle down.",
        options: [
          { label: "Moving off soft surface fixed heat/noise!", nextNodeId: "resolved-heat" },
          { label: "Already on a hard desk — still runs hot", nextNodeId: "step-2" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Check Background Load in Task Manager",
        safetyLevel: "safe_external",
        question: "Open Task Manager / Activity Monitor while idle. Is CPU or GPU stuck near 60–100% when you aren't gaming or rendering?",
        checkAction: "Sort by CPU% to spot runaway browser tabs, updaters, or background apps.",
        whyItMatters: "High heat at idle is often software keeping the CPU pinned at max boost clock rather than a broken fan.",
        expectedOutcome: "Idle CPU drops under ~10% and temperatures fall below ~50–55°C.",
        options: [
          { label: "Closing a runaway app cooled it down!", nextNodeId: "resolved-heat" },
          { label: "Idle is low, but it overheats under light/heavy load", nextNodeId: "step-3" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Clean Dust Filters & Confirm Fans Spin (Internal)",
        safetyLevel: "caution_internal",
        requiresSafetyGate: true,
        safetyGateText: "Shut down, unplug from power, and hold fans gently still before using compressed air so they don't spin backwards and generate voltage.",
        question: "Do all case/CPU/GPU fans spin normally when running, and are the dust filters & heatsinks free of thick dust buildup?",
        checkAction: "Use short bursts of compressed air on mesh filters and heatsink fins.",
        whyItMatters: "Dust acts like a blanket on radiator fins and prevents heat from leaving the system.",
        expectedOutcome: "Airflow feels strong at exhaust vents and fans spin quietly.",
        options: [
          { label: "Cleaning dust fixed temps & shutdowns!", nextNodeId: "resolved-heat" },
          { label: "Clean vents, still hits 95–100°C or shuts off", nextNodeId: "handoff-heat" },
        ],
      },
      "resolved-heat": {
        id: "resolved-heat",
        title: "Temperatures Back Under Control!",
        safetyLevel: "safe_external",
        question: "Airflow or background load was causing excess heat.",
        whyItMatters: "Maintaining clear vents and clean filters extends CPU, GPU, and battery lifespan.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "Clean removable dust filters every 3–6 months.",
          "Monitor temps occasionally during heavy gaming or rendering.",
        ],
        relatedGuideSlugs: ["laptop-shuts-off-when-overheating"],
        options: [],
      },
      "handoff-heat": {
        id: "handoff-heat",
        title: "Technician Handoff Recommended",
        safetyLevel: "caution_internal",
        question: "With clean vents and idle software ruled out, thermal paste, cooler mounting pressure, or an AIO pump/fan bearing may need service.",
        whyItMatters: "Repeated thermal shutdowns shorten silicon life if left unresolved.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "If it's a new desktop build, mention verifying the CPU cooler's plastic peel sticker was removed!",
          "For laptops under warranty, avoid opening the heatsink yourself — request service.",
        ],
        relatedGuideSlugs: ["laptop-shuts-off-when-overheating"],
        options: [],
      },
    },
  },
  {
    slug: "crashes-bsod",
    category: "Crashes / BSOD",
    title: "Crashes, Restarts & Blue Screens",
    subtitle: "Random reboots, app crashes, kernel panics, or Windows BSOD stop codes.",
    icon: "crash",
    estimatedMinutes: 6,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Check Recent Changes & Stop Code",
        safetyLevel: "safe_external",
        question: "Did crashes start right after a driver update, BIOS change (XMP/EXPO/overclock), or new hardware install?",
        checkAction: "Note any stop code (e.g., MEMORY_MANAGEMENT, VIDEO_TDR_FAILURE, WHEA_UNCORRECTABLE_ERROR).",
        whyItMatters: "Matching the crash to the last change avoids wiping or replacing healthy parts.",
        expectedOutcome: "Identify whether crashes are tied to software, memory, or heavy GPU load.",
        options: [
          { label: "Started right after a driver/OS update", nextNodeId: "step-2" },
          { label: "Started after enabling XMP/EXPO or random apps crash", nextNodeId: "step-3" },
          { label: "Instant black-screen reboot ONLY in heavy games", nextNodeId: "handoff-crash" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Roll Back / Clean-Install Graphics & Chipset Drivers",
        safetyLevel: "safe_external",
        question: "Roll back or install the latest official WHQL driver from NVIDIA/AMD/Intel and reboot. Do crashes stop?",
        checkAction: "Download strictly from official vendor sites (avoid third-party driver updaters).",
        whyItMatters: "Corrupted GPU or chipset drivers are the #1 software cause of BSODs.",
        expectedOutcome: "System remains stable across normal use and games.",
        options: [
          { label: "Fixed after driver update/rollback!", nextNodeId: "resolved-crash" },
          { label: "Still crashing after driver fix", nextNodeId: "step-3" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Disable XMP/EXPO Temporarily & Run Memory Check",
        safetyLevel: "safe_external",
        question: "Set RAM temporarily to default JEDEC speed in BIOS (turn off XMP/EXPO/overclocks) and run Windows Memory Diagnostic. Any errors?",
        checkAction: "Press Win+R → type mdsched.exe → Restart now and check for problems.",
        whyItMatters: "Unstable memory profiles frequently trigger random app exits and MEMORY_MANAGEMENT BSODs.",
        expectedOutcome: "0 errors reported and crashes cease at stock memory speed.",
        options: [
          { label: "Turning off XMP/EXPO stopped the crashes!", nextNodeId: "resolved-crash" },
          { label: "Memory errors or crashes continue", nextNodeId: "handoff-crash" },
        ],
      },
      "resolved-crash": {
        id: "resolved-crash",
        title: "System Stability Restored!",
        safetyLevel: "safe_external",
        question: "Your device is running cleanly without crashes.",
        whyItMatters: "Testing stock RAM speeds and official drivers fixes most instability safely.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "If disabling XMP/EXPO helped, check for a newer motherboard BIOS — BIOS updates often improve DDR5 stability.",
        ],
        relatedGuideSlugs: ["blue-screen-bsod-stop-code", "desktop-turns-off-instantly-no-restart"],
        options: [],
      },
      "handoff-crash": {
        id: "handoff-crash",
        title: "Technician Handoff Recommended",
        safetyLevel: "caution_internal",
        question: "Instant power-off under gaming load or repeated memory errors point to a PSU transient trip, faulty RAM stick, or hardware fault.",
        whyItMatters: "Sharing exact stop codes and dump logs saves hours of diagnosis.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Include your exact BSOD stop code(s) and PSU wattage/age in the handoff notes.",
          "If Windows Memory Diagnostic flagged errors, ask about testing one RAM stick at a time (or RMA under warranty).",
        ],
        relatedGuideSlugs: ["blue-screen-bsod-stop-code", "desktop-turns-off-instantly-no-restart"],
        options: [],
      },
    },
  },
  {
    slug: "slow-performance",
    category: "Slow performance",
    title: "Slow Performance & Stuttering",
    subtitle: "Sluggish boot times, freezing apps, choppy games, or maxed-out usage.",
    icon: "gauge",
    estimatedMinutes: 5,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Check Free Drive Space & Restart Fully",
        safetyLevel: "safe_external",
        question: "Does your OS drive have at least 15–20% free space, and have you done a full Restart (not just Sleep/lid close)?",
        checkAction: "Check 'This PC' / Storage Settings and run a full Restart.",
        whyItMatters: "Nearly full SSDs slow down dramatically, and long uptimes accumulate memory leaks.",
        expectedOutcome: "At least 20+ GB free and snappy desktop response after reboot.",
        options: [
          { label: "Freeing space / restarting sped it up!", nextNodeId: "resolved-slow" },
          { label: "Still slow with plenty of free space", nextNodeId: "step-2" },
        ],
      },
      "step-2": {
        id: "step-2",
        title: "Inspect Task Manager Bottlenecks",
        safetyLevel: "safe_external",
        question: "Open Task Manager → Performance tab. Which bar is pegged near 90–100% while the PC feels slow?",
        checkAction: "Watch CPU, Memory, Disk (C:), and GPU graphs while reproducing the slowdown.",
        whyItMatters: "Identifies whether startup apps, low RAM, or a mechanical hard drive (HDD) is holding the PC back.",
        expectedOutcome: "Clearly spot the saturated resource.",
        options: [
          { label: "Disk at 100% (or heavy startup apps)", nextNodeId: "step-3" },
          { label: "Memory near 90–100% full", nextNodeId: "step-ram-upgrade" },
          { label: "CPU low clock / looks thermal throttled", nextNodeId: "handoff-slow" },
        ],
      },
      "step-3": {
        id: "step-3",
        title: "Disable Unneeded Startup Apps",
        safetyLevel: "safe_external",
        question: "Disable heavy launchers and unused apps under Task Manager → Startup Apps, then reboot. Noticeable improvement?",
        checkAction: "Leave antivirus/audio/touchpad drivers enabled; disable optional updaters and launchers.",
        whyItMatters: "Frees RAM and Disk I/O immediately during boot and everyday multitasking.",
        expectedOutcome: "Faster boot time and calmer idle CPU/Disk activity.",
        options: [
          { label: "Much faster now!", nextNodeId: "resolved-slow" },
          { label: "Still sluggish (especially on HDD)", nextNodeId: "handoff-slow" },
        ],
      },
      "step-ram-upgrade": {
        id: "step-ram-upgrade",
        title: "High Memory Usage Detected",
        safetyLevel: "safe_external",
        question: "Closing unused browser tabs helps immediately. If you regularly exceed 85% RAM with 8 GB or 16 GB, try the Upgrade Assistant tool!",
        checkAction: "Check 'Processes' sorted by Memory first to rule out a memory leak.",
        whyItMatters: "When RAM fills up, the OS swaps data onto the SSD/HDD, creating micro-stutters.",
        options: [
          { label: "Closing heavy apps/tabs fixed it!", nextNodeId: "resolved-slow" },
          { label: "I need a RAM/SSD upgrade plan", nextNodeId: "handoff-slow" },
        ],
      },
      "resolved-slow": {
        id: "resolved-slow",
        title: "Performance Restored!",
        safetyLevel: "safe_external",
        question: "Your device feels responsive again.",
        whyItMatters: "Keeping storage headroom and trimming startup apps solves most slowdowns for free.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "Avoid third-party 'PC optimizer' or registry-cleaner apps — built-in OS tools are safer and cleaner.",
        ],
        relatedGuideSlugs: ["computer-very-slow-freezing"],
        options: [],
      },
      "handoff-slow": {
        id: "handoff-slow",
        title: "Upgrade Check or Diagnostics Recommended",
        safetyLevel: "safe_external",
        question: "If your OS is still on a spinning HDD or 8 GB RAM, an SSD/RAM upgrade transforms speed. If specs are modern, check thermals and drive health.",
        whyItMatters: "Checking our Upgrade Assistant or Bottleneck Analyzer shows whether hardware is limiting you.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Use Learn-It's Upgrade Assistant (/build?tool=upgrade) to check compatible RAM or SSD upgrades.",
          "Share your Task Manager snapshot and storage free space if asking a technician for help.",
        ],
        relatedGuideSlugs: ["computer-very-slow-freezing", "laptop-shuts-off-when-overheating"],
        options: [],
      },
    },
  },
  {
    slug: "network-audio-usb",
    category: "Network / audio / USB",
    title: "Network, Audio & USB Issues",
    subtitle: "Wi-Fi connected with no internet, missing sound, Bluetooth drops, or dead USB ports.",
    icon: "wifi",
    estimatedMinutes: 5,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": HAZARD_GATE_NODE,
      "escalate-hazard": ESCALATE_HAZARD_NODE,
      "step-1": {
        id: "step-1",
        title: "Choose Which Peripheral/Connection Is Affected",
        safetyLevel: "safe_external",
        question: "Which issue are you experiencing right now?",
        whyItMatters: "Lets us run the fastest targeted external check first.",
        options: [
          { label: "Wi-Fi / Ethernet says Connected, no internet", nextNodeId: "step-net" },
          { label: "No sound / wrong audio device", nextNodeId: "step-audio" },
          { label: "USB device not detected / keeps disconnecting", nextNodeId: "step-usb" },
        ],
      },
      "step-net": {
        id: "step-net",
        title: "Check Another Device on Same Wi-Fi & Restart Router",
        safetyLevel: "safe_external",
        question: "Does your phone load websites on the exact same Wi-Fi network? Try restarting the router (unplug 30 sec) and toggling Airplane mode.",
        checkAction: "If only your PC fails, run OS Network Troubleshooter or reconnect to the Wi-Fi network.",
        whyItMatters: "Separates an ISP/router outage from a single computer's DNS/driver hiccup.",
        expectedOutcome: "Websites load normally on both phone and PC.",
        options: [
          { label: "Internet works again!", nextNodeId: "resolved-io" },
          { label: "Other devices work, ONLY this PC fails", nextNodeId: "handoff-io" },
        ],
      },
      "step-audio": {
        id: "step-audio",
        title: "Verify Output Device & App Volume",
        safetyLevel: "safe_external",
        question: "Click the speaker icon in your taskbar/menu bar and confirm the RIGHT output (Headphones / Speakers — not a monitor without speakers!) is selected.",
        checkAction: "Also check physical mute switches on headset cables and per-app Volume Mixer.",
        whyItMatters: "GPU driver updates frequently reset the default audio output to HDMI/DisplayPort monitor audio.",
        expectedOutcome: "Test chime plays clearly through the expected speakers or headphones.",
        options: [
          { label: "Sound is back!", nextNodeId: "resolved-io" },
          { label: "Device missing or still silent", nextNodeId: "handoff-io" },
        ],
      },
      "step-usb": {
        id: "step-usb",
        title: "Test Rear Motherboard Ports & Another Cable",
        safetyLevel: "safe_external",
        question: "Move the USB device from front case/hub ports directly to a rear motherboard USB port. Does it work reliably there?",
        checkAction: "Bypass unpowered USB hubs and try a known-good cable if detachable.",
        whyItMatters: "Front-panel cables or unpowered hubs often lack stable power for webcams, drives, or audio interfaces.",
        expectedOutcome: "Device stays detected without disconnect chimes.",
        options: [
          { label: "Works reliably in rear USB port!", nextNodeId: "resolved-io" },
          { label: "Fails across every port (or shows USB error)", nextNodeId: "handoff-io" },
        ],
      },
      "resolved-io": {
        id: "resolved-io",
        title: "Device / Connection Working!",
        safetyLevel: "safe_external",
        question: "Your network, audio, or USB issue is fixed.",
        whyItMatters: "Simple output/port checks solve most peripheral issues in under two minutes.",
        isTerminal: true,
        terminalStatus: "resolved",
        resolutionAdvice: [
          "Keep official Wi-Fi, Bluetooth, and audio drivers updated from your PC or motherboard support page.",
        ],
        relatedGuideSlugs: ["wifi-connected-no-internet", "no-sound-or-mic-not-working", "usb-ports-not-recognizing-devices"],
        options: [],
      },
      "handoff-io": {
        id: "handoff-io",
        title: "Driver Reinstall or Hardware Check Needed",
        safetyLevel: "safe_external",
        question: "External checks didn't clear the issue — check Device Manager (Windows) / System Settings for yellow warning flags or missing devices.",
        whyItMatters: "A clean driver reinstall resolves most persistent device drops; dead ports across all devices may indicate a controller fault.",
        isTerminal: true,
        terminalStatus: "technician_handoff",
        resolutionAdvice: [
          "Download the official chipset/LAN/Wi-Fi/audio driver from your motherboard or laptop maker's website.",
          "Share your Technician Handoff Summary if the port/device fails even in BIOS or on a second computer.",
        ],
        relatedGuideSlugs: ["wifi-connected-no-internet", "no-sound-or-mic-not-working", "usb-ports-not-recognizing-devices", "bluetooth-not-pairing-or-stuttering"],
        options: [],
      },
    },
  },
  {
    slug: "swollen-battery-liquid-hazard",
    category: "Safety & Hazard Triage",
    title: "Swollen Battery, Liquid Spill or Burning Smell",
    subtitle: "Immediate stop-and-isolate guide for lithium battery swelling, water/coffee spills, smoke, or PSU hazards.",
    icon: "shield",
    estimatedMinutes: 2,
    startNodeId: "hazard-check",
    nodes: {
      "hazard-check": {
        id: "hazard-check",
        title: "Choose the Hazard You Notice",
        safetyLevel: "stop_hazard",
        diagramId: "battery-hazard",
        question: "Which dangerous condition is happening right now?",
        whyItMatters: "Lithium-ion thermal runaway, electrical arcing, and liquid short circuits cannot be fixed with DIY software or hairdryers.",
        options: [
          { label: "Swollen / bulging battery or lifted trackpad", nextNodeId: "swollen-battery-stop" },
          { label: "Liquid spill (water, coffee, soda)", nextNodeId: "liquid-spill-stop" },
          { label: "Smoke, sparks, burning smell or PSU pop", nextNodeId: "escalate-hazard" },
        ],
      },
      "swollen-battery-stop": {
        id: "swollen-battery-stop",
        title: "Swollen Battery — Stop & Do NOT Puncture or Charge",
        safetyLevel: "stop_hazard",
        diagramId: "battery-hazard",
        question: "Unplug immediately (if cool & safe) and leave the device powered OFF on a flat, non-flammable surface.",
        whyItMatters: "Swollen lithium pouch cells contain pressurized flammable gases. Puncturing, squeezing, or prying glued adhesive can cause immediate fire.",
        isTerminal: true,
        terminalStatus: "escalated_safety",
        resolutionAdvice: [
          "Unplug the charger right away and DO NOT try to recharge or discharge the laptop.",
          "Do NOT close the lid tightly if the trackpad/chassis is warped — pressure can crack the screen or puncture the cell.",
          "Do NOT pry out a glued battery yourself or throw it in regular household trash.",
          "Take the device to an authorized service center or certified e-waste / battery recycler.",
        ],
        relatedGuideSlugs: ["swollen-laptop-battery-emergency"],
        options: [],
      },
      "liquid-spill-stop": {
        id: "liquid-spill-stop",
        title: "Liquid Spill — Power Off Immediately",
        safetyLevel: "stop_hazard",
        question: "Hold the power button to force OFF, unplug the charger, disconnect USBs, and keep it inverted in a tent shape if safe.",
        whyItMatters: "Electricity + liquid corrodes motherboard traces in seconds. Turning it back on early — or putting it in rice/hairdryer heat — worsens damage.",
        isTerminal: true,
        terminalStatus: "escalated_safety",
        resolutionAdvice: [
          "Unplug the AC adapter dry-handed and remove external drives/accessories.",
          "Blot visible moisture with a lint-free towel; never use a hairdryer (melts keycaps / pushes liquid deeper) or uncooked rice (dust).",
          "Wait at least 48+ hours and ideally have a repair shop perform an ultrasonic/isopropyl board cleaning before powering on again.",
          "Download the Diagnostic Report below to note what liquid spilled and how fast power was removed.",
        ],
        relatedGuideSlugs: ["liquid-spill-on-laptop-emergency"],
        options: [],
      },
      "escalate-hazard": ESCALATE_HAZARD_NODE,
    },
  },
];

export function getTroubleshootingFlow(slug: string): TroubleshootingFlow | undefined {
  return TROUBLESHOOTING_FLOWS.find((f) => f.slug === slug);
}

export function buildTechnicianHandoffSummary(
  flow: TroubleshootingFlow,
  answers: TroubleshootingAnswerEntry[],
  finalNodeTitle: string,
  deviceNotes?: string | null,
  resolutionAdvice?: string[],
): string {
  const generatedAt = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const lines = [
    `Learn-It PC Diagnostic Report`,
    `Generated: ${generatedAt}`,
    `Issue Category: ${flow.category} (${flow.title})`,
    `Outcome: ${finalNodeTitle}`,
  ];
  if (deviceNotes?.trim()) {
    lines.push(`Device / Specs Notes: ${deviceNotes.trim()}`);
  }
  lines.push("");
  lines.push("Completed Diagnostic Checks:");
  if (answers.length === 0) {
    lines.push("1. Session ended at initial step.");
  } else {
    answers.forEach((a, idx) => {
      lines.push(`${idx + 1}. ${a.nodeTitle}: ${a.selectedLabel} [${a.timestamp.slice(11, 19)}]`);
    });
  }
  if (resolutionAdvice && resolutionAdvice.length > 0) {
    lines.push("");
    lines.push("Possible Causes / Recommended Next Steps & Safety:");
    resolutionAdvice.forEach((tip) => lines.push(`- ${tip}`));
  }
  lines.push("");
  lines.push("Safety Boundary: Never open a PSU enclosure, puncture/pry a swollen lithium battery, or power on liquid-damaged electronics.");
  lines.push("Prepared safely with Learn-It Guided Troubleshooting.");
  return lines.join("\n");
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildDiagnosticReportHtml(
  flow: TroubleshootingFlow,
  answers: TroubleshootingAnswerEntry[],
  finalNodeTitle: string,
  deviceNotes?: string | null,
  resolutionAdvice?: string[],
): string {
  const generatedAt = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const rows = answers.length > 0
    ? answers
        .map(
          (a, i) =>
            `<tr><td>${i + 1}</td><td><strong>${escapeHtml(a.nodeTitle)}</strong><br><small>${escapeHtml(a.question)}</small></td><td>${escapeHtml(a.selectedLabel)}</td><td>${escapeHtml(a.timestamp.slice(0, 19).replace("T", " "))}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="4">Ended at initial triage step.</td></tr>`;

  const adviceList = (resolutionAdvice ?? [])
    .map((t) => `<li>${escapeHtml(t)}</li>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Learn-It PC Diagnostic Report — ${escapeHtml(flow.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #17202a; max-width: 820px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }
  h1 { margin: 0 0 4px; color: #2b50d8; }
  .meta { overflow-wrap: anywhere; background: #f3f6f8; border: 1px solid #d5dde5; border-radius: 10px; padding: 14px 16px; margin: 16px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 0.92rem; }
  th, td { border: 1px solid #d5dde5; padding: 8px 10px; text-align: left; vertical-align: top; overflow-wrap: break-word; }
  th { background: #f3f6f8; }
  .safety { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 12px 14px; border-radius: 10px; margin-top: 20px; font-size: 0.9rem; }
  @media print { body { margin: 12px auto; } }
  @media screen and (max-width: 560px) { th:nth-child(4), td:nth-child(4) { display: none; } }
</style>
</head>
<body>
  <h1>Learn-It PC Diagnostic Report</h1>
  <p>Generated: ${escapeHtml(generatedAt)}</p>
  <div class="meta">
    <div><strong>Category:</strong> ${escapeHtml(flow.category)} (${escapeHtml(flow.title)})</div>
    <div><strong>Outcome:</strong> ${escapeHtml(finalNodeTitle)}</div>
    <div><strong>Device / Specs Notes:</strong> ${escapeHtml(deviceNotes?.trim() || "Not specified")}</div>
  </div>
  <h2>Completed Diagnostic Checks</h2>
  <table>
    <thead><tr><th>#</th><th>Check Performed</th><th>Result</th><th>Time (UTC)</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  ${adviceList ? `<h2>Recommended Next Steps</h2><ul>${adviceList}</ul>` : ""}
  <div class="safety"><strong>Safety Reminder:</strong> Never open a power supply unit (PSU), puncture or pry a swollen lithium battery, or apply power to liquid-damaged devices. Hand this report to a certified repair technician if internal hardware fault is suspected.</div>
</body>
</html>`;
}
