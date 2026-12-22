from pathlib import Path
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
OUT_PPTX = ROOT / "docs" / "Learn_It_Improvements_Deck.pptx"

# Learn It brand palette
FOREST = RGBColor(0x17, 0x6E, 0x60)
DEEP_INK = RGBColor(0x18, 0x3B, 0x38)
DARK_BG = RGBColor(0x10, 0x32, 0x2C)
SAGE_BG = RGBColor(0xF6, 0xF8, 0xF4)
MINT = RGBColor(0xE8, 0xF2, 0xEE)
MINT_TEXT = RGBColor(0xC5, 0xE5, 0xD9)
MUTED = RGBColor(0x4E, 0x69, 0x64)
BORDER = RGBColor(0xD2, 0xE0, 0xD9)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
OK_GREEN = RGBColor(0x0E, 0x6E, 0x50)
OK_BG = RGBColor(0xDC, 0xF2, 0xE9)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def set_bg(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_color, border_color=None, radius=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if border_color:
        shp.line.color.rgb = border_color
        shp.line.width = Pt(1)
    else:
        shp.line.fill.background()
    if radius:
        try:
            shp.adjustments[0] = 0.06
        except Exception:
            pass
    return shp


def add_text(slide, x, y, w, h, text, size=14, bold=False, color=DEEP_INK, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = "Calibri"
    return tb


def add_bullets(slide, x, y, w, h, items, size=13, color=DEEP_INK, space_after=8):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        p.line_spacing = 1.2
        r_dot = p.add_run()
        r_dot.text = "•  "
        r_dot.font.bold = True
        r_dot.font.size = Pt(size)
        r_dot.font.color.rgb = FOREST
        r_dot.font.name = "Calibri"
        if isinstance(item, tuple):
            lead, rest = item
            r1 = p.add_run()
            r1.text = lead + " "
            r1.font.bold = True
            r1.font.size = Pt(size)
            r1.font.color.rgb = DEEP_INK
            r1.font.name = "Calibri"
            r2 = p.add_run()
            r2.text = rest
            r2.font.size = Pt(size)
            r2.font.color.rgb = MUTED
            r2.font.name = "Calibri"
        else:
            r = p.add_run()
            r.text = item
            r.font.size = Pt(size)
            r.font.color.rgb = color
            r.font.name = "Calibri"


def add_header(slide, eyebrow, title, slide_num):
    set_bg(slide, SAGE_BG)
    add_rect(slide, 0, 0, 13.333, 0.1, FOREST)
    add_text(slide, 0.65, 0.35, 9.0, 0.3, eyebrow.upper(), size=10, bold=True, color=FOREST)
    add_text(slide, 0.65, 0.62, 11.4, 0.58, title, size=26, bold=True, color=DEEP_INK)
    add_rect(slide, 0.65, 1.24, 12.03, 0.025, BORDER)
    add_text(slide, 0.65, 7.05, 8.0, 0.28, "Learn It Platform  ·  Progress & Improvements Deck", size=9.5, color=MUTED)
    add_text(slide, 11.8, 7.05, 0.9, 0.28, f"{slide_num} / 11", size=9.5, bold=True, color=FOREST, align=PP_ALIGN.RIGHT)


def add_image_fit(slide, img_path, x, y, max_w, max_h, frame=True):
    with Image.open(img_path) as im:
        iw, ih = im.size
    ratio = min(max_w / iw, max_h / ih)
    dw, dh = iw * ratio, ih * ratio
    px = x + (max_w - dw) / 2
    py = y + (max_h - dh) / 2
    if frame:
        add_rect(slide, px - 0.07, py - 0.07, dw + 0.14, dh + 0.14, WHITE, BORDER, radius=True)
    slide.shapes.add_picture(str(img_path), Inches(px), Inches(py), width=Inches(dw), height=Inches(dh))


# Slide 1 — Title
s1 = prs.slides.add_slide(BLANK)
set_bg(s1, DARK_BG)
add_rect(s1, 0, 0, 0.18, 7.5, FOREST)
add_rect(s1, 0.85, 1.35, 3.35, 0.42, FOREST, radius=True)
add_text(s1, 0.95, 1.4, 3.15, 0.32, "PROGRESS & IMPROVEMENTS DECK", size=10.5, bold=True, color=WHITE, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
add_text(s1, 0.85, 2.0, 11.2, 1.7, "Learn It Platform —\nComplete Build & Upgrades", size=46, bold=True, color=WHITE)
add_text(s1, 0.85, 3.85, 9.6, 0.95,
         "54 officially-sourced 3-level lessons, 96 OS shortcuts (Windows / macOS / Linux),\n"
         "interactive 2D/3D Hardware Explorer & PC Builder with Auto-Fix, 30 repair guides,\n"
         "multi-turn diagnostic AI, and live Supabase PostgreSQL 17 integration.",
         size=16, color=MINT_TEXT)
add_rect(s1, 0.85, 5.45, 11.6, 0.02, FOREST)
meta_items = [
    ("REPOSITORY", "Fareshesham0/learn-it-website-"),
    ("BRANCH", "feat/complete-learn-it-platform"),
    ("DATABASE", "Supabase Postgres 17 (Live)"),
    ("DATE", "December 22, 2026"),
]
for i, (k, v) in enumerate(meta_items):
    mx = 0.85 + i * 2.95
    add_text(s1, mx, 5.7, 2.75, 0.25, k, size=9, bold=True, color=MINT_TEXT)
    add_text(s1, mx, 5.95, 2.75, 0.35, v, size=12.5, bold=True, color=WHITE)

# Slide 2 — Before vs After + KPIs
s2 = prs.slides.add_slide(BLANK)
add_header(s2, "Overview", "Before vs. After Transformation", 2)
kpis = [
    ("6", "Learning Paths"), ("54", "3-Level Lessons"), ("96", "OS Shortcuts"), ("30", "Fix Guides"),
    ("58", "Branded PC Parts"), ("14", "3D/2D Parts"), ("10", "Badges"), ("0", "Build / Console Errors"),
]
for i, (val, lbl) in enumerate(kpis[:4]):
    cx = 0.65 + i * 3.04
    add_rect(s2, cx, 1.5, 2.86, 1.02, WHITE, BORDER, radius=True)
    add_text(s2, cx + 0.2, 1.59, 2.46, 0.5, val, size=28, bold=True, color=FOREST)
    add_text(s2, cx + 0.2, 2.1, 2.46, 0.3, lbl, size=11, bold=True, color=MUTED)
for i, (val, lbl) in enumerate(kpis[4:]):
    cx = 0.65 + i * 3.04
    add_rect(s2, cx, 2.66, 2.86, 1.02, MINT, BORDER, radius=True)
    add_text(s2, cx + 0.2, 2.75, 2.46, 0.5, val, size=28, bold=True, color=DEEP_INK)
    add_text(s2, cx + 0.2, 3.26, 2.46, 0.3, lbl, size=11, bold=True, color=MUTED)

rows = [
    ("Curriculum (/learn)", "Starter sample path only", "6 full paths · 54 lessons · Explorer / Learner / Technical + citations"),
    ("Shortcuts (/shortcuts)", "Placeholder page", "96 official Win/Mac/Linux shortcuts · Compare OS · Trainer"),
    ("Explorer (/explore)", "Static placeholder", "Three.js 3D & 2D Blueprint · Desktop/Laptop/Ports · Spotter game"),
    ("PC Builder (/build)", "Missing", "58 real branded parts · 12 rules · Auto-Fix · My Builds"),
    ("Fix Hub (/fix) & AI", "Missing", "30 guides · 1–5 difficulty · Tools · Multi-turn diagnostic AI"),
    ("Settings & Profile", "“Coming later” stubs", "Live depth/OS/theme preferences · Saved My Builds · RLS badge"),
]
add_rect(s2, 0.65, 3.92, 12.03, 0.42, FOREST)
add_text(s2, 0.8, 3.98, 2.7, 0.3, "Feature Area", size=11.5, bold=True, color=WHITE)
add_text(s2, 3.65, 3.98, 3.1, 0.3, "Before (14cd1ff)", size=11.5, bold=True, color=WHITE)
add_text(s2, 6.9, 3.98, 5.6, 0.3, "After (feat/complete-learn-it-platform)", size=11.5, bold=True, color=WHITE)
for idx, (area, before, after) in enumerate(rows):
    ry = 4.36 + idx * 0.42
    add_rect(s2, 0.65, ry, 12.03, 0.41, WHITE if idx % 2 == 0 else MINT, BORDER)
    add_text(s2, 0.8, ry + 0.08, 2.7, 0.28, area, size=11, bold=True, color=DEEP_INK)
    add_text(s2, 3.65, ry + 0.08, 3.1, 0.28, before, size=10.5, color=MUTED)
    add_text(s2, 6.9, ry + 0.08, 5.6, 0.28, after, size=10.5, bold=True, color=OK_GREEN)

# Slide 3 — Live Supabase Architecture & Security
s3 = prs.slides.add_slide(BLANK)
add_header(s3, "Backend & Security", "Live Supabase PostgreSQL 17 Schema & RLS", 3)
add_rect(s3, 0.65, 1.5, 5.55, 5.25, WHITE, BORDER, radius=True)
add_text(s3, 0.9, 1.72, 5.05, 0.35, "Why We Kept & Expanded Supabase", size=15, bold=True, color=DEEP_INK)
add_bullets(s3, 0.9, 2.15, 5.05, 4.35, [
    ("Zero breakage:", "Preserved existing auth, profiles, XP events, and original 4 badge triggers."),
    ("6 live migrations:", "Applied idempotently to project ctsjlcfbkibjybiaugxh via Management API (HTTP 201)."),
    ("Strict RLS isolation:", "Public read-only catalogs; per-user policies on builds, shortcut mastery, XP & progress."),
    ("Guest fallback:", "Unauthenticated learners seamlessly save preferences, builds & depth in localStorage."),
    ("Hybrid AI endpoint:", "/api/ai/chat caches live Supabase tables (60s TTL) with zero external API keys needed."),
], size=12.5, space_after=14)

migs = [
    ("20261222000000_expand_platform_schema.sql", "17 KB", "6 new tables, RLS & 6 badges"),
    ("20261222010000_seed_learning_paths_and_lessons.sql", "390 KB", "6 paths · 54 rich lessons"),
    ("20261222020000_seed_shortcuts.sql", "93 KB", "96 shortcuts (32×3 OSes)"),
    ("20261222030000_seed_hardware_components.sql", "41 KB", "14 Desktop/Laptop/Port parts"),
    ("20261222040000_seed_pc_parts.sql", "45 KB", "58 branded PC builder parts"),
    ("20261222050000_seed_troubleshooting_guides.sql", "73 KB", "30 Desktop & Laptop guides"),
]
add_text(s3, 6.5, 1.5, 6.1, 0.35, "Applied Migrations (Live Verified)", size=15, bold=True, color=DEEP_INK)
for i, (fname, sz, desc) in enumerate(migs):
    my = 1.98 + i * 0.78
    add_rect(s3, 6.5, my, 6.18, 0.66, WHITE, BORDER, radius=True)
    add_text(s3, 6.7, my + 0.08, 4.95, 0.25, fname, size=10, bold=True, color=DEEP_INK)
    add_rect(s3, 11.72, my + 0.14, 0.8, 0.34, OK_BG, radius=True)
    add_text(s3, 11.72, my + 0.18, 0.8, 0.26, sz, size=9.5, bold=True, color=OK_GREEN, align=PP_ALIGN.CENTER)
    add_text(s3, 6.7, my + 0.34, 5.0, 0.24, desc, size=10.5, color=MUTED)

# Slide 4 — Lessons & 3 Adaptive Levels
s4 = prs.slides.add_slide(BLANK)
add_header(s4, "Pillar 1 · Curriculum", "All 6 Learning Paths & 3 Adaptive Learning Levels", 4)
add_bullets(s4, 0.65, 1.48, 12.0, 0.95, [
    ("6 Paths (54 lessons):", "Computer Basics (12) · Hardware (9) · Using a Computer (9) · Internet & Networking (8) · Maintenance (8) · Cybersecurity (8)."),
    ("3 Depths:", "Explorer (visual SVG diagrams & mini-games) · Learner (balanced + quizzes) · Technical (deep specs, CLI commands & challenges)."),
], size=12, space_after=6)
add_image_fit(s4, SHOTS / "learn.png", 0.65, 2.52, 5.88, 3.85)
add_image_fit(s4, SHOTS / "lesson.png", 6.8, 2.52, 5.88, 3.85)
add_text(s4, 0.65, 6.48, 5.88, 0.28, "All 6 learning paths & global depth selector (/learn)", size=10.5, color=MUTED, align=PP_ALIGN.CENTER)
add_text(s4, 6.8, 6.48, 5.88, 0.28, "Meet the CPU — Explorer, Learner & Technical modes", size=10.5, color=MUTED, align=PP_ALIGN.CENTER)

# Slide 5 — Shortcuts Library & Trainer
s5 = prs.slides.add_slide(BLANK)
add_header(s5, "Pillar 2 · Cross-OS Shortcuts", "Windows, macOS & Linux Shortcuts + Trainer", 5)
add_rect(s5, 0.65, 1.55, 4.15, 5.1, WHITE, BORDER, radius=True)
add_text(s5, 0.88, 1.78, 3.7, 0.35, "96 Verified Shortcuts", size=16, bold=True, color=DEEP_INK)
add_bullets(s5, 0.88, 2.25, 3.68, 4.2, [
    ("32 Windows:", "Sourced from Microsoft Support (Win 11)."),
    ("32 macOS:", "Sourced from Apple Support docs."),
    ("32 Linux (GNOME):", "Sourced from GNOME Help & Ubuntu Docs."),
    ("Compare OS:", "Side-by-side mapping across all 3 platforms."),
    ("Shortcut Trainer:", "Live key capture & Supabase mastery tracking."),
    ("Search & Filters:", "Filter by level, category, and action keywords."),
], size=12, space_after=12)
add_image_fit(s5, SHOTS / "shortcuts.png", 5.05, 1.55, 7.63, 5.1)

# Slide 6 — 2D/3D Hardware Explorer
s6 = prs.slides.add_slide(BLANK)
add_header(s6, "Pillar 3 · Spatial Learning", "Interactive 2D/3D Hardware Explorer", 6)
add_image_fit(s6, SHOTS / "explore.png", 0.65, 1.55, 7.63, 5.1)
add_rect(s6, 8.53, 1.55, 4.15, 5.1, WHITE, BORDER, radius=True)
add_text(s6, 8.76, 1.78, 3.7, 0.35, "Explore Inside Any PC", size=16, bold=True, color=DEEP_INK)
add_bullets(s6, 8.76, 2.25, 3.68, 4.2, [
    ("3D + 2D Views:", "Vanilla Three.js WebGL viewer + crisp SVG 2D Blueprint."),
    ("3 Hardware Modes:", "Desktop PC, Laptop internals & Ports/Connectors."),
    ("Exploded View:", "Animated separation for clear part inspection."),
    ("3 Adaptive Levels:", "Explorer Find-the-Part game → Learner tips → Technical specs."),
    ("Polish Applied:", "Clearer front panel (opacity 0.14) & angled camera view."),
], size=12, space_after=13)

# Slide 7 — 2D/3D PC Builder & Auto-Fix
s7 = prs.slides.add_slide(BLANK)
add_header(s7, "Pillar 4 · Interactive Builder", "2D/3D PC Builder, Auto-Fix & My Builds", 7)
add_rect(s7, 0.65, 1.55, 4.15, 5.1, WHITE, BORDER, radius=True)
add_text(s7, 0.88, 1.78, 3.7, 0.35, "Plan & Validate Rigs", size=16, bold=True, color=DEEP_INK)
add_bullets(s7, 0.88, 2.25, 3.68, 4.2, [
    ("58 Branded Parts:", "AMD, Intel, ASUS, Gigabyte, Corsair, G.Skill, WD, Samsung, Seasonic, Noctua & more."),
    ("12 Rules Engine:", "Socket, RAM gen, GPU length, cooler clearance, PSU headroom & F-series iGPU check."),
    ("1-Click Auto-Fix:", "Broken Build (6 errors) resolves automatically to ‘This build CAN RUN!’"),
    ("Live Readouts:", "Real-time wattage (513W / 750W) and price estimate ($1,574)."),
    ("My Builds:", "Save named builds to Supabase (or localStorage) & view in /profile."),
], size=11.8, space_after=12)
add_image_fit(s7, SHOTS / "build.png", 5.05, 1.55, 7.63, 5.1)

# Slide 8 — Fix Hub & Multi-Turn Diagnostic AI
s8 = prs.slides.add_slide(BLANK)
add_header(s8, "Pillar 5 · Guided Repair", "Desktop & Laptop Fix Hub + Multi-Turn AI", 8)
add_image_fit(s8, SHOTS / "fix.png", 0.65, 1.55, 7.63, 5.1)
add_rect(s8, 8.53, 1.55, 4.15, 5.1, WHITE, BORDER, radius=True)
add_text(s8, 8.76, 1.78, 3.7, 0.35, "Smart Troubleshooting", size=16, bold=True, color=DEEP_INK)
add_bullets(s8, 8.76, 2.25, 3.68, 4.2, [
    ("30 Repair Guides:", "Covers Desktop & Laptop power, heat, display, Wi-Fi, boot, storage & spills."),
    ("1–5 Difficulty Counter:", "Visual difficulty meter helps users decide DIY vs. pro service."),
    ("Tools & Safety:", "Explicit tools checklist, ESD/battery warnings & step tracker."),
    ("Multi-Turn AI:", "“my laptop shut off” → pulls shutdown topics & follow-up chips → narrows to exact fix."),
    ("Grounded Sources:", "Every guide cites iFixit, Dell, HP, Lenovo, Microsoft, or Apple."),
], size=11.8, space_after=12)

# Slide 9 — Site-Wide AI & Home/Settings
s9 = prs.slides.add_slide(BLANK)
add_header(s9, "Pillar 6 · Unified Experience", "Site-Wide Ask AI Drawer, Home & Settings", 9)
add_rect(s9, 0.65, 1.55, 4.15, 5.1, WHITE, BORDER, radius=True)
add_text(s9, 0.88, 1.78, 3.7, 0.35, "Connected Everywhere", size=16, bold=True, color=DEEP_INK)
add_bullets(s9, 0.88, 2.25, 3.68, 4.2, [
    ("Floating Ask AI:", "Available on every route plus navbar search trigger."),
    ("Grounded Results:", "Searches live lessons, shortcuts, parts, hardware & repair guides."),
    ("No API Key Needed:", "Server-side synonym expansion + weighted ranking + 60s Supabase cache."),
    ("Settings Upgraded:", "Replaced all ‘Coming later’ stubs with Depth, OS, Theme & RLS controls."),
    ("Profile ‘My Builds’:", "Signed-in users see saved rigs alongside XP, streaks & 10 badges."),
], size=11.8, space_after=12)
add_image_fit(s9, SHOTS / "home.png", 5.05, 1.55, 7.63, 5.1)

# Slide 10 — Official Sources & Verification Matrix
s10 = prs.slides.add_slide(BLANK)
add_header(s10, "Trust & Quality", "Official Documentation Sources & QA Matrix", 10)
add_rect(s10, 0.65, 1.52, 5.75, 5.15, WHITE, BORDER, radius=True)
add_text(s10, 0.9, 1.75, 5.25, 0.35, "Verified Official Sources", size=15.5, bold=True, color=DEEP_INK)
add_bullets(s10, 0.9, 2.22, 5.25, 4.2, [
    ("OS & Shortcuts:", "Microsoft Learn / Support (Win 11), Apple Support (macOS), GNOME Help & Ubuntu Docs."),
    ("Hardware Specs:", "Intel ARK, AMD, NVIDIA, PCI-SIG (PCIe), JEDEC (DDR4/5), ATX 3.x & USB-IF."),
    ("Security & Net:", "NIST SP 800-63B, CISA guidance, OWASP Cheat Sheets & IETF RFCs."),
    ("Repairs & Triage:", "iFixit Repair Guides, Dell, HP & Lenovo hardware manuals."),
], size=12, space_after=14)

add_rect(s10, 6.7, 1.52, 5.98, 5.15, WHITE, BORDER, radius=True)
add_text(s10, 6.95, 1.75, 5.45, 0.35, "Automated & Live QA Results", size=15.5, bold=True, color=DEEP_INK)
checks = [
    ("npx tsc --noEmit", "PASS · 0 errors"),
    ("npm run lint (ESLint 9)", "PASS · 0 errors / warnings"),
    ("npm run build (Next 16.3)", "PASS · 17 routes compiled"),
    ("Live Supabase DB counts", "PASS · 6 / 54 / 96 / 14 / 58 / 30"),
    ("PC Builder Auto-Fix & iGPU", "PASS · 6 errors → ready"),
    ("Multi-turn Fix AI + Global AI", "PASS · exact guide & links"),
    ("Headless Chromium E2E (8 routes)", "PASS · 0 console/HTTP errors"),
]
for i, (label, status) in enumerate(checks):
    cy = 2.24 + i * 0.61
    add_rect(s10, 6.95, cy, 5.48, 0.49, SAGE_BG, BORDER, radius=True)
    add_text(s10, 7.12, cy + 0.11, 3.15, 0.28, label, size=10.5, bold=True, color=DEEP_INK)
    add_rect(s10, 10.22, cy + 0.08, 2.08, 0.33, OK_BG, radius=True)
    add_text(s10, 10.22, cy + 0.12, 2.08, 0.25, status, size=9.2, bold=True, color=OK_GREEN, align=PP_ALIGN.CENTER)

# Slide 11 — Delivery Status & Next Steps
s11 = prs.slides.add_slide(BLANK)
set_bg(s11, DARK_BG)
add_rect(s11, 0, 0, 0.18, 7.5, FOREST)
add_text(s11, 0.85, 0.75, 10.0, 0.35, "WRAP-UP & ROADMAP", size=11, bold=True, color=MINT_TEXT)
add_text(s11, 0.85, 1.12, 11.5, 0.9, "Ready for Review & Production", size=38, bold=True, color=WHITE)

cards = [
    ("Live Database", "Supabase Postgres 17 synced\n6 new migrations · 100% RLS\n268+ verified content records"),
    ("Git Branch Ready", "Branch: feat/complete-learn-it-platform\nClean commit (no .env / cache)\nReady to push & open PR → main"),
    ("Deliverables Included", "WORK_LOG.md (full history)\nProgress Report PDF\nSlides (.pptx + .pdf) & 8 PNGs"),
]
for i, (heading, body) in enumerate(cards):
    cx = 0.85 + i * 3.92
    add_rect(s11, cx, 2.35, 3.68, 2.05, FOREST, radius=True)
    add_text(s11, cx + 0.25, 2.6, 3.18, 0.4, heading, size=17, bold=True, color=WHITE)
    add_text(s11, cx + 0.25, 3.12, 3.18, 1.05, body, size=12.5, color=MINT_TEXT)

add_rect(s11, 0.85, 4.78, 11.6, 1.55, RGBColor(0x16, 0x45, 0x3D), FOREST, radius=True)
add_text(s11, 1.15, 5.0, 11.0, 0.35, "Optional Next Enhancements", size=15, bold=True, color=WHITE)
add_text(s11, 1.15, 5.42, 11.0, 0.75,
         "1. Connect an optional external LLM key to layer conversational paraphrasing atop the grounded Supabase AI.\n"
         "2. Add public shareable PC build URLs & live retailer price feeds.   3. Expand localized translations & video clips.",
         size=12.5, color=MINT_TEXT)
add_text(s11, 0.85, 6.85, 11.6, 0.3, "Learn It Platform  ·  Fareshesham0/learn-it-website-  ·  11 / 11", size=10, color=MINT_TEXT, align=PP_ALIGN.RIGHT)

OUT_PPTX.parent.mkdir(parents=True, exist_ok=True)
prs.save(str(OUT_PPTX))
print(f"Saved {OUT_PPTX} ({OUT_PPTX.stat().st_size} bytes)")
