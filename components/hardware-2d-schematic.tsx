"use client";

export function Hardware2DSchematic({
  device,
  selectedZone,
  onSelectZone,
}: {
  device: "desktop" | "laptop" | "ports";
  selectedZone: string;
  onSelectZone: (zone: string) => void;
}) {
  const cls = (zone: string) => `schematic-zone${selectedZone === zone ? " is-selected" : ""}`;

  if (device === "ports") {
    return (
      <div className="schematic-wrap">
        <svg viewBox="0 0 640 310" className="hardware-svg" role="img" aria-label="Interactive Ports and Connectors blueprint">
          <rect x="20" y="25" width="600" height="260" rx="18" className="schematic-chassis" />
          <text x="42" y="58" className="schematic-heading">Common Desktop &amp; Laptop Ports</text>

          <g className={cls("usbc")} onClick={() => onSelectZone("usbc")}>
            <rect x="48" y="92" width="160" height="145" rx="14" className="schematic-part" />
            <rect x="86" y="138" width="84" height="28" rx="14" className="schematic-inner-cut" />
            <text x="128" y="192" textAnchor="middle" className="schematic-label">USB-C / USB4</text>
            <text x="128" y="212" textAnchor="middle" className="schematic-sub">Data · 240W · Video</text>
          </g>

          <g className={cls("hdmi")} onClick={() => onSelectZone("hdmi")}>
            <rect x="240" y="92" width="160" height="145" rx="14" className="schematic-part" />
            <polygon points="274,138 366,138 358,166 282,166" className="schematic-inner-cut" />
            <text x="320" y="192" textAnchor="middle" className="schematic-label">HDMI / DisplayPort</text>
            <text x="320" y="212" textAnchor="middle" className="schematic-sub">Monitors &amp; TVs</text>
          </g>

          <g className={cls("ethernet")} onClick={() => onSelectZone("ethernet")}>
            <rect x="432" y="92" width="160" height="145" rx="14" className="schematic-part" />
            <rect x="478" y="128" width="50" height="40" rx="5" className="schematic-inner-cut" />
            <circle cx="552" cy="148" r="14" className="schematic-inner-cut" />
            <text x="512" y="192" textAnchor="middle" className="schematic-label">Ethernet &amp; 3.5 mm</text>
            <text x="512" y="212" textAnchor="middle" className="schematic-sub">Wired LAN · Audio</text>
          </g>
        </svg>
      </div>
    );
  }

  if (device === "laptop") {
    return (
      <div className="schematic-wrap">
        <svg viewBox="0 0 640 380" className="hardware-svg" role="img" aria-label="Interactive Laptop internal blueprint">
          <rect x="55" y="18" width="530" height="130" rx="16" className={cls("display")} onClick={() => onSelectZone("display")} />
          <text x="320" y="88" textAnchor="middle" className="schematic-label-lg">Display Panel &amp; Hinge (eDP)</text>

          <rect x="55" y="160" width="530" height="202" rx="18" className="schematic-chassis" onClick={() => onSelectZone("case")} />
          <rect x="85" y="176" width="470" height="106" rx="12" className={cls("motherboard")} onClick={() => onSelectZone("motherboard")} />
          <text x="98" y="196" className="schematic-sub">Logic Board</text>

          <g className={cls("cooler")} onClick={() => onSelectZone("cooler")}>
            <circle cx="136" cy="228" r="34" className="schematic-part" />
            <circle cx="504" cy="228" r="34" className="schematic-part" />
            <rect x="170" y="200" width="300" height="10" rx="4" className="schematic-copper" />
            <text x="136" y="232" textAnchor="middle" className="schematic-mini">Fan</text>
            <text x="504" y="232" textAnchor="middle" className="schematic-mini">Fan</text>
          </g>

          <g className={cls("cpu")} onClick={() => onSelectZone("cpu")}>
            <rect x="242" y="214" width="66" height="48" rx="8" className="schematic-part" />
            <text x="275" y="242" textAnchor="middle" className="schematic-label">CPU</text>
          </g>

          <g className={cls("gpu")} onClick={() => onSelectZone("gpu")}>
            <rect x="326" y="214" width="66" height="48" rx="8" className="schematic-part" />
            <text x="359" y="242" textAnchor="middle" className="schematic-label">GPU</text>
          </g>

          <g className={cls("ssd")} onClick={() => onSelectZone("ssd")}>
            <rect x="180" y="236" width="52" height="24" rx="5" className="schematic-part" />
            <text x="206" y="252" textAnchor="middle" className="schematic-mini">SSD</text>
          </g>

          <g className={cls("ram")} onClick={() => onSelectZone("ram")}>
            <rect x="404" y="236" width="56" height="24" rx="5" className="schematic-part" />
            <text x="432" y="252" textAnchor="middle" className="schematic-mini">RAM</text>
          </g>

          <g className={cls("wifi")} onClick={() => onSelectZone("wifi")}>
            <rect x="92" y="254" width="46" height="22" rx="4" className="schematic-part" />
            <text x="115" y="269" textAnchor="middle" className="schematic-mini">Wi-Fi</text>
          </g>

          <g className={cls("battery")} onClick={() => onSelectZone("battery")}>
            <rect x="115" y="294" width="410" height="54" rx="10" className="schematic-part" />
            <text x="320" y="326" textAnchor="middle" className="schematic-label">Lithium-Ion Battery Pack</text>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className="schematic-wrap">
      <svg viewBox="0 0 640 390" className="hardware-svg" role="img" aria-label="Interactive Desktop PC internal blueprint">
        <rect x="95" y="20" width="450" height="350" rx="18" className={cls("case")} onClick={() => onSelectZone("case")} />
        <text x="118" y="46" className="schematic-sub">Desktop Case &amp; Airflow</text>

        <rect x="128" y="58" width="290" height="218" rx="12" className={cls("motherboard")} onClick={() => onSelectZone("motherboard")} />
        <text x="406" y="268" textAnchor="end" className="schematic-sub">Motherboard (ATX)</text>

        <g className={cls("ethernet")} onClick={() => onSelectZone("ethernet")}>
          <rect x="108" y="88" width="32" height="44" rx="4" className="schematic-part" />
          <text x="124" y="114" textAnchor="middle" className="schematic-mini" style={{ fontSize: 8 }}>LAN</text>
        </g>
        <g className={cls("usbc")} onClick={() => onSelectZone("usbc")}>
          <rect x="108" y="138" width="32" height="32" rx="4" className="schematic-part" />
          <text x="124" y="158" textAnchor="middle" className="schematic-mini" style={{ fontSize: 7.5 }}>USB</text>
        </g>

        <g className={cls("cooler")} onClick={() => onSelectZone("cooler")}>
          <rect x="184" y="72" width="120" height="22" rx="5" className="schematic-part" />
          <text x="244" y="87" textAnchor="middle" className="schematic-mini">Cooler / Fans</text>
        </g>

        <g className={cls("cpu")} onClick={() => onSelectZone("cpu")}>
          <rect x="206" y="102" width="76" height="60" rx="10" className="schematic-part" />
          <text x="244" y="136" textAnchor="middle" className="schematic-label">CPU</text>
        </g>

        <g className={cls("ram")} onClick={() => onSelectZone("ram")}>
          <rect x="308" y="88" width="18" height="78" rx="4" className="schematic-part" />
          <rect x="334" y="88" width="18" height="78" rx="4" className="schematic-part" />
          <text x="330" y="181" textAnchor="middle" className="schematic-mini">RAM</text>
        </g>

        <g className={cls("ssd")} onClick={() => onSelectZone("ssd")}>
          <rect x="200" y="176" width="95" height="22" rx="5" className="schematic-part" />
          <text x="248" y="191" textAnchor="middle" className="schematic-mini">NVMe SSD</text>
        </g>

        <g className={cls("gpu")} onClick={() => onSelectZone("gpu")}>
          <rect x="152" y="210" width="246" height="44" rx="9" className="schematic-part" />
          <text x="275" y="236" textAnchor="middle" className="schematic-label">Graphics Card (GPU)</text>
        </g>

        <g className={cls("wifi")} onClick={() => onSelectZone("wifi")}>
          <rect x="160" y="259" width="60" height="14" rx="4" className="schematic-part" />
          <text x="190" y="269" textAnchor="middle" className="schematic-mini" style={{ fontSize: 8 }}>Wi-Fi</text>
        </g>

        <g className={cls("psu")} onClick={() => onSelectZone("psu")}>
          <rect x="128" y="294" width="185" height="60" rx="10" className="schematic-part" />
          <text x="220" y="328" textAnchor="middle" className="schematic-label">Power Supply (PSU)</text>
        </g>

        <g className={cls("case")} onClick={() => onSelectZone("case")}>
          <rect x="468" y="84" width="52" height="210" rx="10" className="schematic-airflow" />
          <text x="494" y="192" textAnchor="middle" className="schematic-mini" transform="rotate(-90 494 192)">Cool Air Intake →</text>
        </g>
      </svg>
    </div>
  );
}
