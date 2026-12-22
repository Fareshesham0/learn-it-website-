import type {
  HardwareExplorerContent,
  HardwareLearnerContent,
  HardwareTechnicalContent,
  OfficialSource,
} from "@/lib/supabase/database.types";

export type SeedHardwareComponent = {
  slug: string;
  name: string;
  short_name: string;
  device_type: "desktop" | "laptop" | "both";
  category: "Core Compute" | "Memory & Storage" | "Power & Cooling" | "Chassis & Display" | "Ports & Connectivity";
  zone_3d: string;
  summary: string;
  explorer_content: HardwareExplorerContent;
  learner_content: HardwareLearnerContent;
  technical_content: HardwareTechnicalContent;
  sources: OfficialSource[];
  sort_order: number;
};

export const ALL_HARDWARE_COMPONENTS: SeedHardwareComponent[] = [
  {
    slug: "cpu",
    name: "Central Processing Unit (CPU)",
    short_name: "CPU",
    device_type: "both",
    category: "Core Compute",
    zone_3d: "cpu",
    summary: "The main processor that executes app instructions, runs the operating system, and coordinates every other part.",
    explorer_content: {
      analogy: "The head chef in a busy kitchen reading every recipe order and keeping all other stations on schedule.",
      funFacts: [
        "Fits in the palm of your hand yet holds billions of microscopic switches (transistors).",
        "Hides underneath a metal heatsink or flat copper heatpipes because fast math creates heat.",
        "Desktop CPUs snap into a motherboard socket; laptop CPUs are soldered flat to save space.",
      ],
      spotterClue: "Find the small square brain tucked right in the middle of the motherboard beneath the cooling block!",
    },
    learner_content: {
      whatItDoes: "Runs instructions for Windows, macOS, Linux, browsers, and games. Single-core speed affects snappiness; multi-core count accelerates rendering and heavy multitasking.",
      connections: ["Motherboard CPU socket (AM5, LGA1700, LGA1851)", "RAM via direct high-speed channels", "PCIe lanes to GPU and primary NVMe SSD"],
      buyingTips: ["Check generation, core count, and cooling needs — not just GHz.", "Check whether the CPU includes integrated graphics (iGPU) if skipping a dedicated GPU.", "Desktop CPUs with 'F' (Intel) often lack built-in graphics."],
      commonSymptoms: ["100% usage stutter during multitasking", "Instant shutdown or slow speeds if cooler loses contact", "No POST if socket or BIOS version mismatches"],
    },
    technical_content: {
      architecture: "Modern x86-64 (Intel Core Ultra / AMD Ryzen) and ARM64 (Apple M-series / Snapdragon X) superscalar out-of-order designs with split L1 I/D cache, private L2, shared L3, and integrated memory controllers.",
      standards: [
        { label: "Desktop Sockets", value: "AMD AM5 (LGA1718), AM4 (PGA1331), Intel LGA1700, LGA1851" },
        { label: "Cache Latency", value: "L1 ~4 cycles · L2 ~12–14 cycles · L3 ~40–50 cycles · DRAM ~200+ cycles" },
        { label: "Power Targets", value: "TDP / PL1 (sustained) vs PL2 / PPT (boost)" },
        { label: "TjMax Envelope", value: "Typically 95°C–105°C before thermal throttling" },
      ],
      diagnostics: ["Windows: Get-CimInstance Win32_Processor / Task Manager", "macOS: sysctl -a | grep hw.perflevel", "Linux: lscpu && sensors"],
      notes: ["AMD chiplet CPUs separate CCDs from the I/O die; Intel Core Ultra uses Foveros tiled packaging.", "Never bend socket pins — align the corner triangle marker and drop in with zero downward force."],
    },
    sources: [
      { title: "Intel Processor Products", publisher: "Intel", url: "https://www.intel.com/content/www/us/en/products/details/processors.html" },
      { title: "AMD Ryzen Desktop Processors", publisher: "AMD", url: "https://www.amd.com/en/products/processors/desktops/ryzen.html" },
    ],
    sort_order: 1,
  },
  {
    slug: "gpu",
    name: "Graphics Processing Unit (GPU)",
    short_name: "GPU",
    device_type: "both",
    category: "Core Compute",
    zone_3d: "gpu",
    summary: "Draws crisp 2D desktops, smooth 3D games, 4K video streams, and accelerates creative editing and AI workloads.",
    explorer_content: {
      analogy: "A huge team of thousands of tiny painters working side by side to paint millions of screen dots every single frame.",
      funFacts: [
        "Dedicated desktop GPUs are often the biggest, heaviest part inside a gaming tower.",
        "Always plug your desktop monitor cable into the GPU's horizontal back ports — NOT the top motherboard ports!",
        "Laptops shrink the GPU right onto the logic board next to copper heatpipes.",
      ],
      spotterClue: "Look for the wide horizontal rectangular card with big fans mounted below the CPU!",
    },
    learner_content: {
      whatItDoes: "Handles parallel math for graphics shaders, video decoding/encoding, ray tracing, and local AI inference while feeding display signals to monitors.",
      connections: ["Reinforced PCIe x16 slot on motherboard", "Dedicated PSU 8-pin or 12V-2x6 power cables", "HDMI 2.1 / DisplayPort 1.4–2.1 out to monitor"],
      buyingTips: ["Match GPU tier + VRAM to your monitor resolution (8 GB 1080p, 12–16 GB 1440p, 16–24+ GB 4K).", "Measure card length (mm) against your case clearance!", "Verify PSU wattage and connectors beforehand."],
      commonSymptoms: ["Monitor 'No Signal' when plugged into motherboard instead of GPU", "Flickering/artifacts from overheating or bad drivers", "Stuttering when VRAM overflows"],
    },
    technical_content: {
      architecture: "SIMT/SIMD streaming multiprocessors with dedicated tensor/AI matrices, RT intersection cores, hardware media engines (NVENC/VCN/Quick Sync), and wide GDDR6/GDDR6X/GDDR7 memory stacks.",
      standards: [
        { label: "Host Interface", value: "PCIe 4.0 / 5.0 x16 (slot delivers max 75 W)" },
        { label: "Aux Power", value: "8-pin PCIe (150 W each) or ATX 3.x 12V-2x6 (up to 600 W)" },
        { label: "Display Outputs", value: "DisplayPort 2.1 (UHBR20) / HDMI 2.1 (48 Gbps FRL)" },
        { label: "BAR Mapping", value: "Resizable BAR / Smart Access Memory" },
      ],
      diagnostics: ["Windows: Win+Ctrl+Shift+B resets display driver live", "macOS: system_profiler SPDisplaysDataType", "Linux: lspci -nnk | grep -A3 -iE 'vga|3d'"],
      notes: ["Keep heavy 3-slot cards braced with an anti-sag bracket.", "Use separate PSU cables per GPU power header instead of daisy-chaining high-draw cards."],
    },
    sources: [
      { title: "NVIDIA GeForce Support & Specs", publisher: "NVIDIA", url: "https://www.nvidia.com/en-us/geforce/" },
      { title: "PCI Express Specifications", publisher: "PCI-SIG", url: "https://pcisig.com/specifications" },
    ],
    sort_order: 2,
  },
  {
    slug: "motherboard",
    name: "Motherboard / Logic Board",
    short_name: "Motherboard",
    device_type: "both",
    category: "Core Compute",
    zone_3d: "motherboard",
    summary: "The main multi-layer printed circuit board linking the CPU, RAM, GPU, storage, power delivery, and external ports.",
    explorer_content: {
      analogy: "The road map and nervous system of the whole computer — every part plugs into a matching lane on this board.",
      funFacts: [
        "Desktop boards come in 3 popular sizes: ATX (large), Micro-ATX (medium), and Mini-ITX (compact).",
        "Holds a shiny silver coin battery (CR2032) to remember the clock even when unplugged!",
        "Laptop makers call their custom-shaped board a 'logic board' or 'mainboard'.",
      ],
      spotterClue: "Find the large vertical green/slate circuit board behind all the other desktop parts (or spanning the middle of the laptop)!",
    },
    learner_content: {
      whatItDoes: "Distributes regulated power, provides sockets/slots for RAM, CPU, SSD, and GPU, hosts UEFI/BIOS firmware, and exposes rear USB, audio, and Ethernet ports.",
      connections: ["Mounted strictly on brass case standoffs", "24-pin ATX + 8-pin EPS CPU power leads from PSU", "Front-panel power button, USB, and audio headers"],
      buyingTips: ["Pick CPU socket first (AM5 vs LGA1700 vs LGA1851).", "Verify DDR4 vs DDR5 support and number of M.2 slots.", "Confirm board form factor fits your PC case."],
      commonSymptoms: ["BIOS/clock resetting on every boot (dead CR2032)", "No power if front-panel PWR_SW pins miswired", "Diagnostic LEDs (CPU/DRAM/VGA/BOOT) pinpoint boot faults"],
    },
    technical_content: {
      architecture: "6–10 layer FR-4 PCB integrating multi-phase buck-converter VRMs (DrMOS), CPU socket, chipset/PCH over DMI/PCIe uplink, UEFI SPI flash, Super I/O, audio DAC, and LAN/Wi-Fi controllers.",
      standards: [
        { label: "Dimensions", value: "ATX 305×244 mm · mATX 244×244 mm · Mini-ITX 170×170 mm" },
        { label: "Firmware", value: "UEFI 64-bit, GPT partitioning, TPM 2.0, Secure Boot" },
        { label: "Recovery Feature", value: "USB BIOS Flashback (updates without CPU installed)" },
      ],
      diagnostics: ["Windows: msinfo32 → BaseBoard Product", "Linux: cat /sys/class/dmi/id/board_name", "Check onboard Q-LED / EZ Debug LEDs during POST"],
      notes: ["Check the board manual for M.2/PCIe lane-sharing caveats before populating all slots.", "Extra misplaced standoffs cause underside PCB shorts."],
    },
    sources: [
      { title: "ASUS Motherboard Support", publisher: "ASUS", url: "https://www.asus.com/support/" },
      { title: "MSI Support & Documentation", publisher: "MSI", url: "https://www.msi.com/support" },
    ],
    sort_order: 3,
  },
  {
    slug: "ram",
    name: "System Memory (RAM)",
    short_name: "RAM",
    device_type: "both",
    category: "Memory & Storage",
    zone_3d: "ram",
    summary: "Ultra-fast temporary workspace holding active apps, open browser tabs, and working data while the computer is powered on.",
    explorer_content: {
      analogy: "Your desk surface! A bigger desk lets you keep more open books right in front of you instead of walking to the filing cabinet (SSD).",
      funFacts: [
        "Wipes completely blank the second power turns off — that's why restarting fixes weird glitches!",
        "Two matched sticks work faster together than one big stick (dual-channel).",
        "Laptops use mini SO-DIMM sticks — or solder memory directly onto ultra-thin boards.",
      ],
      spotterClue: "Look for the tall thin vertical sticks lined up right next to the CPU socket!",
    },
    learner_content: {
      whatItDoes: "Gives the CPU nanosecond-fast read/write access to active OS processes, apps, and documents so it doesn't stall waiting on storage.",
      connections: ["Desktop: 288-pin DDR4 or DDR5 DIMM slots (A2/B2 first)", "Laptop: 260/262-pin SO-DIMM slots (or soldered LPDDR)"],
      buyingTips: ["16 GB fits most everyday users; 32 GB shines for heavy gaming, editing, and VMs.", "Never mix DDR4 and DDR5 — notches won't match!", "Enable XMP/EXPO in BIOS after installing high-speed desktop kits."],
      commonSymptoms: ["Sluggish switching when 95–100% full", "Blue screens (MEMORY_MANAGEMENT) or random crashes from unstable XMP", "No boot / DRAM LED if stick isn't clicked completely down"],
    },
    technical_content: {
      architecture: "Volatile DRAM organized in banks/rows/columns connected to the CPU Integrated Memory Controller. DDR5 incorporates on-DIMM PMIC (1.1 V), dual 32-bit sub-channels, and on-die ECC.",
      standards: [
        { label: "JEDEC Standards", value: "DDR4 (JESD79-4, 1.2 V) · DDR5 (JESD79-5, 1.1 V)" },
        { label: "Latency Formula", value: "First-word ns = (CAS × 2000) / MT/s" },
        { label: "Profiles", value: "Intel XMP 3.0 · AMD EXPO" },
      ],
      diagnostics: ["Windows: mdsched.exe (Windows Memory Diagnostic)", "Linux: MemTest86+ / free -h", "macOS: Activity Monitor Memory Pressure graph"],
      notes: ["DDR5 training on first AM5/LGA1851 boot may take 30–120 seconds with a black screen — stay patient!"],
    },
    sources: [
      { title: "JEDEC DDR5 Standard", publisher: "JEDEC", url: "https://www.jedec.org/standards-documents/docs/jesd79-5c" },
      { title: "Crucial DDR4 vs DDR5 Guide", publisher: "Crucial", url: "https://www.crucial.com/articles/about-memory/difference-between-ddr4-and-ddr5" },
    ],
    sort_order: 4,
  },
  {
    slug: "ssd",
    name: "NVMe / SATA SSD Storage",
    short_name: "SSD",
    device_type: "both",
    category: "Memory & Storage",
    zone_3d: "ssd",
    summary: "Permanent solid-state storage holding your operating system, apps, photos, games, and files safely even with power off.",
    explorer_content: {
      analogy: "A super-fast digital filing cabinet where you grab any folder instantly with zero spinning parts or loud clicks!",
      funFacts: [
        "Modern M.2 NVMe SSDs are about the size of a stick of chewing gum.",
        "Makes old laptops boot up 5× faster than spinning hard drives (HDDs).",
        "Keep 15–20% empty so updates and files stay speedy.",
      ],
      spotterClue: "Look for the slim flat stick tucked horizontally onto the motherboard below the CPU or beside the laptop battery!",
    },
    learner_content: {
      whatItDoes: "Stores operating system binaries, user data, and games permanently in non-volatile NAND flash memory.",
      connections: ["M.2 2280 slot (PCIe NVMe M-key) directly on motherboard", "Or SATA data + SATA power cables for 2.5-inch SSD / 3.5-inch HDD"],
      buyingTips: ["A quality 1 TB or 2 TB PCIe 4.0 NVMe SSD hits the sweet spot for almost everyone.", "Never defrag an SSD — let OS TRIM handle upkeep.", "Always keep a second backup copy of irreplaceable files!"],
      commonSymptoms: ["Slowdowns/failed updates when >95% full", "Unrecognized brand-new drive until initialized in Disk Management", "Sudden read-only mode or missing boot device when failing"],
    },
    technical_content: {
      architecture: "NAND flash cells (TLC/QLC) orchestrated by an embedded ARM controller, FTL mapping table, DRAM/HMB cache, pseudo-SLC write buffer, and PCIe NVMe queues.",
      standards: [
        { label: "Throughput", value: "SATA III ~550 MB/s · PCIe 4.0 ~7.4 GB/s · PCIe 5.0 ~14.5 GB/s" },
        { label: "Endurance Metric", value: "TBW (Terabytes Written) & SMART Percentage Used" },
        { label: "Health Commands", value: "TRIM / UNMAP & NVMe SMART Log Page 02h" },
      ],
      diagnostics: ["Windows: Get-PhysicalDisk | Get-StorageReliabilityCounter", "macOS: diskutil info disk0 | grep SMART", "Linux: lsblk --discard / nvme smart-log"],
      notes: ["Confirm M.2 keying (M-key NVMe vs B+M SATA) and remember to peel plastic off motherboard heatsink thermal pads!"],
    },
    sources: [
      { title: "NVM Express Specifications", publisher: "NVM Express", url: "https://nvmexpress.org/specifications/" },
      { title: "Samsung Consumer SSD Support", publisher: "Samsung", url: "https://semiconductor.samsung.com/consumer-storage/" },
    ],
    sort_order: 5,
  },
  {
    slug: "psu",
    name: "Power Supply Unit (PSU)",
    short_name: "PSU",
    device_type: "desktop",
    category: "Power & Cooling",
    zone_3d: "psu",
    summary: "Converts AC electricity from the wall into clean, regulated low-voltage DC power for every desktop component.",
    explorer_content: {
      analogy: "The safety guard & heartbeat at the bottom of your tower delivering calm steady energy to every part.",
      funFacts: [
        "NEVER open a power supply case — big internal parts store dangerous shock energy even unplugged!",
        "NEVER mix modular cables from two different PSUs — they can look alike outside yet fry parts inside!",
        "A good PSU easily survives 7–10 years across multiple PC upgrades.",
      ],
      spotterClue: "Find the boxy metal power unit sitting down in the bottom chamber of the desktop case!",
    },
    learner_content: {
      whatItDoes: "Steps 120/230 V AC down to regulated +12 V, +5 V, and +3.3 V DC rails with built-in short-circuit and over-power protection.",
      connections: ["24-pin ATX (motherboard)", "4+4/8-pin EPS (CPU top-left)", "PCIe 8-pin / 12V-2x6 (GPU)", "SATA power (2.5\" drives)"],
      buyingTips: ["Plan 20–30% wattage headroom above estimated load.", "Prefer ATX 3.0/3.1 units with 80 PLUS Gold efficiency from reputable makers (Seasonic, Corsair, be quiet!, Cooler Master).", "Match ATX vs compact SFX form factor to your case."],
      commonSymptoms: ["Instant shutoff only during heavy gaming spikes (OPP trip)", "Zero fans/lights on power button (check rear I/O switch & 24-pin)", "Clicking/popping/burning smell — unplug immediately!"],
    },
    technical_content: {
      architecture: "Active-PFC high-frequency switching PSU with DC-to-DC secondary regulation, protective supervisor IC (OVP/UVP/OCP/OPP/SCP/OTP), and ATX 3.1 transient load resilience.",
      standards: [
        { label: "Form Factors", value: "ATX (150×86 mm) · SFX (125×63.5 mm) · SFX-L" },
        { label: "ATX 3.1 Spec", value: "Up to 200% total power excursion (100 µs) + recessed-sense 12V-2x6" },
        { label: "Efficiency", value: "80 PLUS Bronze / Gold (~90%) / Platinum / Titanium" },
      ],
      diagnostics: ["Check Windows Event ID 41 (Kernel-Power)", "Verify 24-pin, 8-pin EPS, and 12V-2x6 flush seating", "Never open enclosure; test safely with certified PSU tester or paperclip only if experienced"],
      notes: ["PSU-side modular pinouts are NOT standardized across brands or even product lines — always use included OEM cables."],
    },
    sources: [
      { title: "Seasonic PSU Technical Support", publisher: "Seasonic", url: "https://seasonic.com/support/" },
      { title: "Corsair PSU Cable Compatibility", publisher: "Corsair", url: "https://www.corsair.com/us/en/s/psu-cable-compatibility" },
    ],
    sort_order: 6,
  },
  {
    slug: "cooler",
    name: "Cooling & Thermal System",
    short_name: "Cooling",
    device_type: "both",
    category: "Power & Cooling",
    zone_3d: "cooler",
    summary: "Transfers heat away from the CPU and GPU using thermal paste, copper heatpipes, radiators, and quiet fans.",
    explorer_content: {
      analogy: "Like sweating on a warm run with a cool breeze — without airflow, chips slow down to stay safe!",
      funFacts: [
        "Always peel the clear plastic warning film off a brand-new CPU cooler before sticking it onto the chip!",
        "Laptops rely on wafer-thin flat copper heatpipes carrying heat out to side/hinge exhaust vents.",
        "Hold fan blades still when blowing dust so air doesn't overspin them.",
      ],
      spotterClue: "Look for the finned metal tower fan sitting right over the CPU (or twin copper pipes & blowers inside the laptop)!",
    },
    learner_content: {
      whatItDoes: "Conducts concentrated die heat into large aluminum fin stacks where moving air sweeps thermal energy safely out of the chassis.",
      connections: ["Mounted across CPU socket backplate with fresh thermal paste", "4-pin PWM cable plugged into motherboard CPU_FAN / AIO_PUMP header"],
      buyingTips: ["Check air cooler height (mm) or AIO radiator size (240/280/360 mm) vs your PC case.", "Quality dual-tower air coolers rival many AIOs with zero pump failure risk.", "Keep laptops on hard flat desks, never blankets!"],
      commonSymptoms: ["Idle CPU >70–85°C (peeled sticker check, dead pump, loose mount)", "Jet-engine fan roar from dust mats", "Thermal throttling FPS drops during long sessions"],
    },
    technical_content: {
      architecture: "Die → IHS → TIM → coldplate → vapor chamber / phase-change heatpipes / liquid coldplate → fin stack → PWM axial/radial fan array.",
      standards: [
        { label: "Fan Control", value: "4-pin PWM (25 kHz duty @ constant 12 V) vs 3-pin DC voltage" },
        { label: "AIO Loop Rule", value: "Highest radiator section MUST sit above pump block to trap air harmlessly" },
        { label: "TIM Options", value: "Non-conductive silicone paste or PTM7950 phase-change sheet" },
      ],
      diagnostics: ["Linux: sensors", "macOS: pmset -g therm", "Windows: HWiNFO64 core + effective clock vs thermal throttle flags"],
      notes: ["Positive case airflow (slightly more filtered intake than exhaust) dramatically slows internal dust accumulation."],
    },
    sources: [
      { title: "Noctua Cooling Knowledge Base", publisher: "Noctua", url: "https://faqs.noctua.at/" },
      { title: "ARCTIC Cooling Support", publisher: "ARCTIC", url: "https://support.arctic.de/" },
    ],
    sort_order: 7,
  },
  {
    slug: "case",
    name: "PC Case & Airflow Chassis",
    short_name: "PC Case",
    device_type: "desktop",
    category: "Chassis & Display",
    zone_3d: "case",
    summary: "Houses, grounds, protects, and guides cool filtered airflow over every desktop component.",
    explorer_content: {
      analogy: "The house protecting your PC parts — big mesh windows let cool breezes flow front-to-back cleanly!",
      funFacts: [
        "Mesh front panels keep parts much cooler than solid glass front panels.",
        "Removable magnetic dust filters rinse right off in the sink (dry 100% first!).",
        "Check max GPU length & cooler height before ordering!",
      ],
      spotterClue: "Tap the outer desktop tower frame and front mesh airflow zone!",
    },
    learner_content: {
      whatItDoes: "Aligns brass standoffs, shields EMI, grounds metal chassis, provides cable management space, front USB-C/audio jacks, and directs intake→exhaust airflow.",
      connections: ["Front-panel header (PWR_SW, USB 3.x, USB-C, HD Audio)", "Intake fans front/bottom · Exhaust fans rear/top"],
      buyingTips: ["Verify supported motherboard size (ATX / mATX / ITX) and PSU type (ATX vs SFX).", "Add 25–55 mm clearance margin if installing a front radiator.", "Prioritize clean mesh airflow over flashy sealed glass boxes."],
      commonSymptoms: ["Side panel won't close over tall air cooler or 12V-2x6 cable bend", "Power button unresponsive (front-panel pins swapped)", "High temps inside sealed glass case"],
    },
    technical_content: {
      architecture: "Cold-rolled steel / aluminum chassis with ATX standoff matrix, tempered glass side panel, chambered PSU shroud, and filtered intake paths.",
      standards: [
        { label: "Clearances", value: "Max GPU length (mm), Max CPU cooler height (mm), Radiator support (mm)" },
        { label: "Front I/O", value: "USB 3.2 Gen 1 19-pin · USB-C Type-E internal key-A header" },
      ],
      diagnostics: ["Compare temps with side panel ON vs OFF: >10°C drop proves case airflow bottleneck!"],
      notes: ["Keep towers slightly elevated off thick carpet so bottom PSU intakes stay unobstructed."],
    },
    sources: [
      { title: "Fractal Design Airflow & Specs", publisher: "Fractal Design", url: "https://www.fractal-design.com/" },
      { title: "NZXT Case Manuals", publisher: "NZXT", url: "https://support.nzxt.com/" },
    ],
    sort_order: 8,
  },
  {
    slug: "battery",
    name: "Laptop Battery & Charging IC",
    short_name: "Battery",
    device_type: "laptop",
    category: "Power & Cooling",
    zone_3d: "battery",
    summary: "Stores portable lithium-ion energy so laptops run untethered, safely regulated by an onboard Battery Management System.",
    explorer_content: {
      analogy: "A rechargeable backpack canteen — keep it cool, don't stress it at extremes, and stop immediately if it ever puffs up!",
      funFacts: [
        "Lithium-ion batteries naturally take up about half the inside of a slim modern laptop!",
        "If a trackpad pops upward or the base wobbles, it may be swelling — stop charging immediately!",
        "Using an 80% charge limit when always plugged in helps cells stay young for years.",
      ],
      spotterClue: "Look for the wide flat dark battery cells spanning the lower front palmrest area inside the laptop!",
    },
    learner_content: {
      whatItDoes: "Powers portable operation via multi-cell lithium-polymer packs regulated by a charging IC supporting USB-C Power Delivery or barrel/MagSafe adapters.",
      connections: ["Multi-pin internal battery connector (ALWAYS unplug FIRST when servicing!)", "Charging IC negotiates safe wattage from adapter"],
      buyingTips: ["Look for 80% charge-limit features in manufacturer tools.", "Store spare laptops around ~50% charge in cool rooms.", "Buy OEM or vetted replacements (e.g., iFixit) when health drops below ~75–80%."],
      commonSymptoms: ["Rapid drop from 30% straight to 0%", "Plugged in, not charging (check adapter wattage / EC reset)", "Swollen bulge lifting trackpad — safety hazard!"],
    },
    technical_content: {
      architecture: "2S–4S Li-Po pack with onboard BMS measuring cell voltages, pack temperature, cycle counts, and SMBus/I2C telemetry for CC/CV charge tapering.",
      standards: [
        { label: "USB PD 3.1", value: "5/9/15/20 V (up to 100 W) · EPR 28/36/48 V (up to 240 W)" },
        { label: "Aging Drivers", value: "Elevated temperature (>35°C) + high SoC (>4.2 V/cell)" },
      ],
      diagnostics: ["Windows: powercfg /batteryreport", "macOS: system_profiler SPPowerDataType", "Linux: upower -i $(upower -e | grep BAT | head -n1)"],
      notes: ["Never puncture, compress, or bin damaged lithium-ion batteries — recycle safely at certified e-waste centers."],
    },
    sources: [
      { title: "Swollen Battery Safety Guide", publisher: "iFixit", url: "https://www.ifixit.com/Wiki/What_to_do_with_a_swollen_battery" },
      { title: "Mac Battery Health Management", publisher: "Apple Support", url: "https://support.apple.com/en-us/102588" },
    ],
    sort_order: 9,
  },
  {
    slug: "wifi-card",
    name: "Wireless Card (Wi-Fi & Bluetooth)",
    short_name: "Wi-Fi/BT",
    device_type: "both",
    category: "Ports & Connectivity",
    zone_3d: "wifi",
    summary: "Compact radio module powering both Wi-Fi (2.4/5/6 GHz) and Bluetooth wireless connections together.",
    explorer_content: {
      analogy: "The tiny walkie-talkie inside your PC — its thin hidden antennas run up around the laptop screen lid or screw onto the back of a desktop!",
      funFacts: [
        "One postage-stamp card handles BOTH Wi-Fi AND Bluetooth!",
        "On desktops, forget those rear gold antennas and even Bluetooth drops out right beside your chair!",
        "Many laptops let you upgrade old Wi-Fi 5 cards to Wi-Fi 6E/7 for ~$25.",
      ],
      spotterClue: "Look for the tiny postage-stamp card clipped with two super-thin black/white antenna wires!",
    },
    learner_content: {
      whatItDoes: "Modulates digital data onto 2.4, 5, and 6 GHz radio waves (Wi-Fi) and short-range 2.4 GHz ISM links (Bluetooth).",
      connections: ["M.2 Key-E / A+E slot (or soldered on ultrabooks)", "Two tiny U.FL/MHF4 coax leads running to antennas"],
      buyingTips: ["Look for Wi-Fi 6E or Wi-Fi 7 (Intel AX210/BE200 or AMD-compatible MT7925/QCNCM865).", "Always verify BIOS whitelists/CNVio compatibility before swapping laptop Wi-Fi cards."],
      commonSymptoms: ["Missing Wi-Fi toggle after sleep/update (driver or fast-boot glitch)", "Weak range after reassembly (snapped U.FL lead popped off!)", "Desktop Bluetooth cutting out (missing rear antennas)"],
    },
    technical_content: {
      architecture: "RF transceiver + MAC baseband supporting IEEE 802.11ax/be (OFDMA, MU-MIMO, MLO, WPA3-SAE) and Bluetooth 5.3/5.4 combo over PCIe (Wi-Fi) + USB (Bluetooth).",
      standards: [
        { label: "Bands", value: "2.4 GHz · 5 GHz · 6 GHz (Wi-Fi 6E / 7)" },
        { label: "Security", value: "WPA3-Personal (SAE) recommended" },
        { label: "Healthy RSSI", value: "-50 to -65 dBm typical strong signal" },
      ],
      diagnostics: ["Windows: netsh wlan show interfaces", "macOS: Option-click menu bar Wi-Fi icon", "Linux: nmcli dev wifi list && rfkill list"],
      notes: ["Intel CNVio/CNVio2 cards work strictly on matching Intel platforms — use universal PCIe cards like AX210 for AMD compatibility."],
    },
    sources: [
      { title: "Wi-Fi Alliance Standards", publisher: "Wi-Fi Alliance", url: "https://www.wi-fi.org/discover-wi-fi" },
      { title: "Bluetooth LE Audio & Specs", publisher: "Bluetooth SIG", url: "https://www.bluetooth.com/" },
    ],
    sort_order: 10,
  },
  {
    slug: "display-panel",
    name: "Laptop Display Panel & Hinge",
    short_name: "Display",
    device_type: "laptop",
    category: "Chassis & Display",
    zone_3d: "display",
    summary: "Thin LCD (IPS/VA) or OLED screen connected across a flexible hinge ribbon cable (eDP) carrying high-speed video.",
    explorer_content: {
      analogy: "The picture window of your laptop — ultra-thin glass layers joined to the body by strong metal hinges and one ribbon cord.",
      funFacts: [
        "Open your laptop lid from the CENTER — lifting one corner twists hinges and cracks frames over time!",
        "Never close a laptop with a pen, crumb, or webcam slide-cover left on the keyboard!",
        "If the screen stays black while an external TV works, the issue is likely the panel or hinge cable.",
      ],
      spotterClue: "Click the open laptop display panel standing above the hinge!",
    },
    learner_content: {
      whatItDoes: "Converts digital pixel streams over eDP (embedded DisplayPort) into sharp color images, paired with webcam/mics and hidden Wi-Fi antennas in the bezel.",
      connections: ["30-pin or 40-pin eDP display ribbon cable + webcam lead", "Metal clutch hinges anchored into palmrest/base"],
      buyingTips: ["Prioritize 300+ nits brightness, IPS or OLED, and matte anti-glare for sunny rooms.", "16:10 tall screens show more document lines than wide 16:9."],
      commonSymptoms: ["Black screen while external HDMI monitor displays normally", "Flickering lines when tilting the lid (fraying eDP cable)", "Cracked corner bezel (tight or broken hinge mounts)"],
    },
    technical_content: {
      architecture: "Active-matrix TFT IPS or self-emissive OLED panel driven by eDP 1.4/1.5 timing controller (TCON), backlight PWM driver (LCD), and color LUT.",
      standards: [
        { label: "Color Gamuts", value: "sRGB (web) · DCI-P3 (video/HDR) · AdobeRGB (print)" },
        { label: "Refresh", value: "60 Hz standard · 120–240 Hz adaptive VRR" },
      ],
      diagnostics: ["Test external HDMI/USB-C display immediately to isolate GPU vs laptop panel/eDP cable", "Shine flashlight close on dark screen to check dead backlight"],
      notes: ["Always disconnect battery before unplugging eDP cable — hot-plugging eDP blows the motherboard backlight fuse instantly!"],
    },
    sources: [
      { title: "Laptop Screen & Hinge Repair Guides", publisher: "iFixit", url: "https://www.ifixit.com/Device/PC_Laptop" },
      { title: "VESA DisplayPort & eDP Standards", publisher: "VESA", url: "https://www.displayport.org/" },
    ],
    sort_order: 11,
  },
  {
    slug: "port-usbc",
    name: "USB-C / USB4 / Thunderbolt",
    short_name: "USB-C / TB",
    device_type: "both",
    category: "Ports & Connectivity",
    zone_3d: "usbc",
    summary: "Reversible oval port that can carry data, laptop charging power, AND external 4K/8K monitors depending on its rating.",
    explorer_content: {
      analogy: "One universal doorway — tiny symbols printed beside it reveal whether it does charging, video, or lightning-fast drives!",
      funFacts: [
        "Flip it either way — no more triple-flipping USB plugs!",
        "Look for ⚡ (Thunderbolt) or 'D' (DisplayPort) beside the port before blaming a dock or monitor.",
        "Cheap phone charging cables often run slow USB 2.0 speeds and carry zero video!",
      ],
      spotterClue: "Find the reversible oval port on the side edge of the laptop or rear I/O strip!",
    },
    learner_content: {
      whatItDoes: "Unifies fast external SSDs, single-cable desktop docks, video output (DP Alt Mode), and up to 240 W laptop charging.",
      connections: ["External docks, monitors, NVMe enclosures, chargers, phones"],
      buyingTips: ["Buy USB-IF certified cables clearly labeled with wattage (100/240 W) and speed (10/20/40 Gbps)."],
      commonSymptoms: ["External monitor dark on USB-C (port lacks DP Alt Mode or charging-only cable)", "Slow 40 MB/s SSD copies (using USB 2.0 cable)"],
    },
    technical_content: {
      architecture: "24-pin symmetrical connector negotiating power (CC pins + e-marker IC) and tunneling PCIe/DP/USB3 protocols under USB4 or Thunderbolt 4/5.",
      standards: [
        { label: "USB4 / TB4", value: "40 Gbps bidirectional · mandatory 2× 4K or 1× 8K display" },
        { label: "Thunderbolt 5", value: "80 Gbps symmetric / 120 Gbps asymmetric PAM3" },
        { label: "USB PD 3.1 EPR", value: "Up to 240 W (48 V @ 5 A, requires e-marker IC)" },
      ],
      diagnostics: ["macOS: system_profiler SPThunderboltDataType", "Linux: lsusb -t / boltctl list", "Windows: Device Manager → USB4 Host Router"],
      notes: ["All TB4 cables are full-featured certified; passive 2 m non-TB USB-C cables frequently cap out at USB 2.0."],
    },
    sources: [
      { title: "USB4 & USB Type-C Official Specs", publisher: "USB-IF", url: "https://www.usb.org/usb4" },
      { title: "Intel Thunderbolt Technology", publisher: "Intel", url: "https://www.intel.com/content/www/us/en/architecture-and-technology/thunderbolt/overview.html" },
    ],
    sort_order: 12,
  },
  {
    slug: "port-display",
    name: "HDMI & DisplayPort",
    short_name: "HDMI / DP",
    device_type: "both",
    category: "Ports & Connectivity",
    zone_3d: "hdmi",
    summary: "Dedicated high-bandwidth digital video and audio connectors linking your GPU or laptop to monitors and TVs.",
    explorer_content: {
      analogy: "Express glass tunnels carrying crisp video pictures and sound straight from your graphics chip to the big screen!",
      funFacts: [
        "HDMI plugs onto almost every TV; DisplayPort adds a tiny latch and rules PC gaming monitors!",
        "On a desktop PC with a graphics card, plug into the LOWER row of ports — never the top motherboard ones!",
      ],
      spotterClue: "Look along the lower back video ports for the tapered HDMI and squared-corner DisplayPort!",
    },
    learner_content: {
      whatItDoes: "Carries uncompressed digital video frames, HDR metadata, Adaptive Sync (VRR), and multi-channel digital audio.",
      connections: ["Desktop dedicated GPU horizontal rear outputs", "Laptop side HDMI/mini-DP (or USB-C Alt Mode)"],
      buyingTips: ["Look for 'Ultra High Speed HDMI' (48 Gbps) for 4K 120 Hz TVs or VESA-certified DisplayPort 1.4/2.1 cables for gaming monitors."],
      commonSymptoms: ["Stuck at 60 Hz instead of 144 Hz (OS Display Settings or old cable)", "No sound after plugging HDMI (Audio Output switched automatically)"],
    },
    technical_content: {
      architecture: "High-speed serial links using Fixed Rate Link (HDMI 2.1 FRL) or UHBR packetized lanes (DP 2.1) with visually lossless DSC 1.2a compression.",
      standards: [
        { label: "HDMI 2.1b", value: "48 Gbps FRL · 4K 120 Hz / 8K 60 Hz · eARC" },
        { label: "DisplayPort 2.1", value: "Up to 80 Gbps UHBR20 · MST monitor daisy-chaining" },
      ],
      diagnostics: ["Check RGB 4:4:4 vs 4:2:0 chroma in GPU control panel if small text looks color-fringed."],
      notes: ["Do not yank latched DisplayPort plugs — pinch the release button cleanly so you never damage the socket."],
    },
    sources: [
      { title: "HDMI 2.1b Specification", publisher: "HDMI Forum", url: "https://www.hdmi.org/spec21sub/index" },
      { title: "DisplayPort Official Site", publisher: "VESA", url: "https://www.displayport.org/" },
    ],
    sort_order: 13,
  },
  {
    slug: "port-ethernet-audio",
    name: "Ethernet (RJ-45) & 3.5 mm Audio",
    short_name: "LAN / Audio",
    device_type: "both",
    category: "Ports & Connectivity",
    zone_3d: "ethernet",
    summary: "Rock-solid wired internet (RJ-45) and zero-latency analog headphone/microphone connectivity (3.5 mm jack).",
    explorer_content: {
      analogy: "Ethernet is a private express lane straight to your router with zero radio traffic; the 3.5 mm jack is a trusty battery-free wire for headphones!",
      funFacts: [
        "Hear that tiny 'click' when Ethernet snaps in? Press the plastic tab to release it gently.",
        "Desktop PCs often have glowing green/amber lights next to the Ethernet plug showing live traffic!",
      ],
      spotterClue: "Find the wide clip-in Ethernet port and round headphone circle on the rear I/O panel!",
    },
    learner_content: {
      whatItDoes: "RJ-45 delivers consistent full-duplex Gigabit/2.5G/10G networking; 3.5 mm jacks output clean stereo audio without Bluetooth compression or battery delay.",
      connections: ["Cat5e/Cat6/Cat6A cable straight to router/switch", "TRS (headphones) or TRRS (headset + mic) 3.5 mm plug"],
      buyingTips: ["Choose pure bare-copper Cat6 cable (skip fake flat 'Cat8').", "Use front or rear PC line-out depending on shielding noise."],
      commonSymptoms: ["Speed stuck at ~95 Mbps (damaged cable dropping 1G to 100M)", "Microphone silent in TRRS combo jack (wrong OS input selected)"],
    },
    technical_content: {
      architecture: "8P8C magnetics-coupled twisted pairs (IEEE 802.3 BASE-T) carrying differential pairs; 3.5 mm CTIA TRRS (Tip-Left, Ring1-Right, Ring2-Ground, Sleeve-Mic).",
      standards: [
        { label: "Ethernet Speeds", value: "1G / 2.5G (Cat5e/Cat6) · 10G (Cat6 ≤55 m, Cat6A 100 m)" },
        { label: "Audio Standards", value: "CTIA TRRS modern pinout · 24-bit/48 kHz standard DAC" },
      ],
      diagnostics: ["Windows: Get-NetAdapter | Select Name,Status,LinkSpeed", "Linux: ip -br link && wpctl status"],
      notes: ["Amber/green LEDs beside RJ-45 verify physical link and speed negotiation even before the OS boots."],
    },
    sources: [
      { title: "IEEE 802.3 Ethernet Standard", publisher: "IEEE", url: "https://standards.ieee.org/ieee/802.3/10422/" },
      { title: "Fix Ethernet Connection Issues", publisher: "Microsoft Support", url: "https://support.microsoft.com/en-us/windows/fix-ethernet-connection-problems-in-windows-2311254e-cab8-42d6-90f3-cb0b9f63645f" },
    ],
    sort_order: 14,
  },
];
