export type LearningMode = "Explorer" | "Learner" | "Technical";

export type OfficialSource = {
  title: string;
  publisher: string;
  url: string;
};

export type LessonDiagramNode = {
  label: string;
  caption: string;
  icon:
    | "keyboard"
    | "cpu"
    | "monitor"
    | "ram"
    | "storage"
    | "gpu"
    | "motherboard"
    | "usb"
    | "os"
    | "folder"
    | "power"
    | "fan"
    | "battery"
    | "wifi"
    | "router"
    | "globe"
    | "shield"
    | "lock"
    | "wrench"
    | "laptop"
    | "layers"
    | "cloud"
    | "terminal"
    | "audio"
    | "check"
    | "alert";
};

export type LessonMiniGame =
  | {
      type: "match";
      title: string;
      prompt: string;
      pairs: { left: string; right: string }[];
      winMessage: string;
    }
  | {
      type: "sort";
      title: string;
      prompt: string;
      buckets: [string, string];
      items: { label: string; bucketIndex: 0 | 1; hint: string }[];
      winMessage: string;
    }
  | {
      type: "sequence";
      title: string;
      prompt: string;
      steps: string[];
      winMessage: string;
    }
  | {
      type: "scenario";
      title: string;
      prompt: string;
      options: { label: string; correct: boolean; feedback: string }[];
      winMessage: string;
    };

export type LessonCheckQuestion = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type LessonCliCommand = {
  os: "Windows" | "macOS" | "Linux";
  label: string;
  command: string;
  explanation: string;
};

export type LessonContent = {
  explorer: {
    eyebrow: string;
    headline: string;
    analogy: string;
    diagramType:
      | "flow"
      | "anatomy"
      | "comparison"
      | "layers"
      | "network"
      | "shield"
      | "timeline";
    diagramNodes: LessonDiagramNode[];
    visualCards: { title: string; detail: string; emoji?: string }[];
    game: LessonMiniGame;
  };
  learner: {
    eyebrow: string;
    headline: string;
    lead: string;
    concepts: { title: string; detail: string }[];
    practicalSteps: { os: string; step: string }[];
    keyTakeaway: string;
    checkQuestions: LessonCheckQuestion[];
  };
  technical: {
    eyebrow: string;
    headline: string;
    lead: string;
    specs: { title: string; detail: string; metric?: string }[];
    cliCommands: LessonCliCommand[];
    deepDiveNotes: string[];
    technicalChallenge: LessonCheckQuestion;
  };
};

export type ShortcutOs = "windows" | "macos" | "linux";
export type DifficultyLabel = "Beginner" | "Intermediate" | "Advanced";

export type PcPartCategory =
  | "cpu"
  | "motherboard"
  | "gpu"
  | "ram"
  | "storage"
  | "psu"
  | "cooler"
  | "case";

export type PcBuildStatus = "ready" | "warnings" | "incompatible" | "incomplete";
export type PcBuildPartsMap = Partial<Record<PcPartCategory, string>>;

export type FixStep = {
  title: string;
  detail: string;
  tip?: string;
};

export type HardwareExplorerContent = {
  analogy: string;
  funFacts: string[];
  spotterClue: string;
};

export type HardwareLearnerContent = {
  whatItDoes: string;
  connections: string[];
  buyingTips: string[];
  commonSymptoms: string[];
};

export type HardwareTechnicalContent = {
  architecture: string;
  standards: { label: string; value: string }[];
  diagnostics: string[];
  notes: string[];
};

export type PcPartSpecs = {
  // CPU
  socket?: string;
  cores?: number;
  threads?: number;
  tdpW?: number;
  maxTurboW?: number;
  baseClockGhz?: number;
  boostClockGhz?: number;
  integratedGraphics?: boolean;
  memorySupport?: ("DDR4" | "DDR5")[];
  // Motherboard
  chipset?: string;
  formFactor?: "ATX" | "Micro-ATX" | "Mini-ITX" | "SFX" | "SFX-L" | "Mid-Tower" | "Full-Tower";
  ramType?: "DDR4" | "DDR5";
  ramSlots?: number;
  maxRamGb?: number;
  m2Slots?: number;
  sataPorts?: number;
  pcieVersion?: string;
  wifi?: boolean;
  // GPU
  vramGb?: number;
  vramType?: string;
  lengthMm?: number;
  slotWidth?: number;
  recommendedPsuW?: number;
  powerConnector?: "8-pin" | "2x8-pin" | "3x8-pin" | "12V-2x6";
  // RAM
  capacityGb?: number;
  modules?: number;
  speedMt?: number;
  casLatency?: string;
  // Storage
  interface?: "NVMe PCIe 4.0" | "NVMe PCIe 5.0" | "NVMe PCIe 3.0" | "SATA III";
  storageFormFactor?: "M.2 2280" | "2.5-inch";
  readMbps?: number;
  writeMbps?: number;
  // PSU
  wattage?: number;
  efficiency?: string;
  modular?: "Full" | "Semi" | "Non";
  atx3?: boolean;
  psuFormFactor?: "ATX" | "SFX";
  // Cooler
  coolerType?: "Air" | "AIO";
  heightMm?: number;
  radiatorMm?: 120 | 240 | 280 | 360;
  supportedSockets?: string[];
  maxTdpW?: number;
  // Case
  supportedMoboFormFactors?: ("ATX" | "Micro-ATX" | "Mini-ITX")[];
  supportedPsuFormFactors?: ("ATX" | "SFX")[];
  maxGpuLengthMm?: number;
  maxCoolerHeightMm?: number;
  supportedRadiatorsMm?: number[];
  includedFans?: number;
  color?: string;
};

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      badges: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          icon: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description: string;
          icon?: string | null;
          created_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string;
          icon?: string | null;
        };
        Relationships: [];
      };
      learning_paths: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          icon: string | null;
          sort_order: number;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string | null;
          icon?: string | null;
          sort_order?: number;
          is_published?: boolean;
        };
        Relationships: [];
      };
      xp_events: {
        Row: {
          id: string;
          user_id: string;
          event_type: "lesson_completed" | "final_mission_completed" | "path_completed";
          source_id: string | null;
          xp_amount: number;
          event_key: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_type: "lesson_completed" | "final_mission_completed" | "path_completed";
          source_id?: string | null;
          xp_amount: number;
          event_key: string;
          created_at?: string;
        };
        Update: {
          event_type?: "lesson_completed" | "final_mission_completed" | "path_completed";
          source_id?: string | null;
          xp_amount?: number;
          event_key?: string;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          path_id: string;
          slug: string;
          title: string;
          summary: string | null;
          learning_mode: "All" | LearningMode;
          estimated_minutes: number | null;
          sort_order: number;
          is_published: boolean;
          content_json: Json;
          sources: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          path_id: string;
          slug: string;
          title: string;
          summary?: string | null;
          learning_mode?: "All" | LearningMode;
          estimated_minutes?: number | null;
          sort_order?: number;
          is_published?: boolean;
          content_json?: Json;
          sources?: Json;
          created_at?: string;
        };
        Update: {
          path_id?: string;
          slug?: string;
          title?: string;
          summary?: string | null;
          learning_mode?: "All" | LearningMode;
          estimated_minutes?: number | null;
          sort_order?: number;
          is_published?: boolean;
          content_json?: Json;
          sources?: Json;
        };
        Relationships: [];
      };
      user_badges: {
        Row: {
          user_id: string;
          badge_id: string;
          awarded_at: string;
        };
        Insert: {
          user_id: string;
          badge_id: string;
          awarded_at?: string;
        };
        Update: {
          awarded_at?: string;
        };
        Relationships: [];
      };
      user_lesson_progress: {
        Row: {
          user_id: string;
          lesson_id: string;
          status: "not_started" | "in_progress" | "completed";
          started_at: string | null;
          completed_at: string | null;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          lesson_id: string;
          status?: "not_started" | "in_progress" | "completed";
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          status?: "not_started" | "in_progress" | "completed";
          started_at?: string | null;
          completed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          user_id: string;
          display_name: string | null;
          learning_mode: LearningMode;
          created_at: string;
        };
        Insert: {
          user_id: string;
          display_name?: string | null;
          learning_mode?: LearningMode;
          created_at?: string;
        };
        Update: {
          display_name?: string | null;
          learning_mode?: LearningMode;
          created_at?: string;
        };
        Relationships: [];
      };
      shortcuts: {
        Row: {
          id: string;
          slug: string;
          os: ShortcutOs;
          category: string;
          action: string;
          keys: string[];
          key_codes: string[];
          browser_reserved: boolean;
          description: string;
          difficulty: DifficultyLabel;
          equivalent_group: string | null;
          source_title: string;
          source_url: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          os: ShortcutOs;
          category: string;
          action: string;
          keys: string[];
          key_codes?: string[];
          browser_reserved?: boolean;
          description: string;
          difficulty?: DifficultyLabel;
          equivalent_group?: string | null;
          source_title: string;
          source_url: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          os?: ShortcutOs;
          category?: string;
          action?: string;
          keys?: string[];
          key_codes?: string[];
          browser_reserved?: boolean;
          description?: string;
          difficulty?: DifficultyLabel;
          equivalent_group?: string | null;
          source_title?: string;
          source_url?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      user_shortcut_progress: {
        Row: {
          user_id: string;
          shortcut_id: string;
          correct_count: number;
          attempts: number;
          mastered: boolean;
          last_practiced_at: string;
        };
        Insert: {
          user_id: string;
          shortcut_id: string;
          correct_count?: number;
          attempts?: number;
          mastered?: boolean;
          last_practiced_at?: string;
        };
        Update: {
          correct_count?: number;
          attempts?: number;
          mastered?: boolean;
          last_practiced_at?: string;
        };
        Relationships: [];
      };
      hardware_components: {
        Row: {
          id: string;
          slug: string;
          name: string;
          short_name: string;
          device_type: "desktop" | "laptop" | "both";
          category: string;
          zone_3d: string;
          summary: string;
          explorer_content: Json;
          learner_content: Json;
          technical_content: Json;
          sources: Json;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          short_name: string;
          device_type: "desktop" | "laptop" | "both";
          category: string;
          zone_3d: string;
          summary: string;
          explorer_content?: Json;
          learner_content?: Json;
          technical_content?: Json;
          sources?: Json;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          short_name?: string;
          device_type?: "desktop" | "laptop" | "both";
          category?: string;
          zone_3d?: string;
          summary?: string;
          explorer_content?: Json;
          learner_content?: Json;
          technical_content?: Json;
          sources?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
      pc_parts: {
        Row: {
          id: string;
          slug: string;
          category: PcPartCategory;
          brand: string;
          model: string;
          price_usd: number;
          specs: Json;
          official_url: string;
          summary: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          category: PcPartCategory;
          brand: string;
          model: string;
          price_usd: number;
          specs?: Json;
          official_url: string;
          summary: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          category?: PcPartCategory;
          brand?: string;
          model?: string;
          price_usd?: number;
          specs?: Json;
          official_url?: string;
          summary?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      pc_builds: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          notes: string | null;
          parts: Json;
          compatibility_status: PcBuildStatus;
          estimated_wattage: number;
          total_price_usd: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          notes?: string | null;
          parts?: Json;
          compatibility_status?: PcBuildStatus;
          estimated_wattage?: number;
          total_price_usd?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          notes?: string | null;
          parts?: Json;
          compatibility_status?: PcBuildStatus;
          estimated_wattage?: number;
          total_price_usd?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      troubleshooting_guides: {
        Row: {
          id: string;
          slug: string;
          title: string;
          device_type: "desktop" | "laptop" | "both";
          category: string;
          difficulty_level: number;
          difficulty_label: string;
          estimated_minutes: number;
          tools_needed: string[];
          safety_notes: string[];
          symptoms: string[];
          summary: string;
          steps: Json;
          diagnostic_tags: string[];
          sources: Json;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          device_type: "desktop" | "laptop" | "both";
          category: string;
          difficulty_level: number;
          difficulty_label: string;
          estimated_minutes: number;
          tools_needed?: string[];
          safety_notes?: string[];
          symptoms?: string[];
          summary: string;
          steps?: Json;
          diagnostic_tags?: string[];
          sources?: Json;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          device_type?: "desktop" | "laptop" | "both";
          category?: string;
          difficulty_level?: number;
          difficulty_label?: string;
          estimated_minutes?: number;
          tools_needed?: string[];
          safety_notes?: string[];
          symptoms?: string[];
          summary?: string;
          steps?: Json;
          diagnostic_tags?: string[];
          sources?: Json;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
