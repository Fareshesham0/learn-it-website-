"use client";

import { useMemo, useState } from "react";
import { Check, ExternalLink, GitCompare, Search, ShieldAlert, Tag } from "lucide-react";
import { ExplainPopover } from "@/components/pc-tools/explain-popover";
import { ALL_PART_CATEGORIES, type PcPartRecord } from "@/lib/pc-compatibility";
import {
  calculateAuthoritativeBuildTotal,
  formatMoney,
  getFxRate,
  getOffersForPart,
  getPartPriceReferenceHistory,
  STALE_OFFER_DAYS,
} from "@/lib/pc-pricing";
import type {
  ExchangeRateInfo,
  MarketConfig,
  PriceStatus,
  ProductOfferRecord,
  RetailerConfig,
} from "@/lib/pc-tools-types";
import type { PcBuildPartsMap, PcPartCategory } from "@/lib/supabase/database.types";

function priceBadge(status: PriceStatus, isStale: boolean) {
  if (isStale) return { cls: "is-warn", label: "Old price" };
  if (status === "verified_offer") return { cls: "is-ok", label: "Verified offer" };
  if (status === "cached_offer") return { cls: "is-info", label: "Store price" };
  if (status === "unavailable") return { cls: "is-err", label: "Unavailable" };
  return { cls: "is-warn", label: "Estimate" };
}

function PriceTrend({ part }: { part: PcPartRecord }) {
  if (!part.price_checked_at) return null;
  const previous = part.previous_price_usd;
  const change = previous ? Math.round(((part.price_usd - previous) / previous) * 1000) / 10 : 0;
  return (
    <p className="pc-tools-market-meta">
      <strong>{formatMoney(part.price_usd, "USD", "$")}</strong> at {part.price_retailer} on {part.price_checked_at.slice(0, 10)}
      {change !== 0 && ` · ${change > 0 ? "▲ up" : "▼ down"} ${Math.abs(change)}% since the last check`}
    </p>
  );
}

const listed = (value: string | number | undefined, unit: string) => (value === undefined ? "Not listed" : `${value}${unit}`);

export function PriceFinderPanel({
  catalog,
  partsMap,
  market,
  retailers,
  dbOffers,
  fx,
  selectedOffers,
  onSelectOffer,
}: {
  catalog: PcPartRecord[];
  partsMap: PcBuildPartsMap;
  market: MarketConfig;
  retailers: RetailerConfig[];
  dbOffers: ProductOfferRecord[];
  fx: ExchangeRateInfo;
  selectedOffers: Partial<Record<PcPartCategory, string>>;
  onSelectOffer: (category: PcPartCategory, offerId: string) => void;
}) {
  const [view, setView] = useState<"build" | "search" | "compare">("build");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | PcPartCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | PriceStatus>("all");
  const [retailerFilter, setRetailerFilter] = useState("all");
  const [focusedSlug, setFocusedSlug] = useState<string>(
    partsMap.gpu || partsMap.cpu || catalog[0]?.slug || "",
  );
  const [compareCat, setCompareCat] = useState<"gpu" | "storage">("gpu");
  const [compareA, setCompareA] = useState<string>(partsMap.gpu || "nvidia-rtx-5070-12gb");
  const [compareB, setCompareB] = useState<string>("amd-rx-9070-xt-16gb");

  const marketRetailers = useMemo(
    () => retailers.filter((r) => r.enabled && r.market_code === market.country_code),
    [retailers, market.country_code],
  );

  const buildSummary = useMemo(
    () =>
      calculateAuthoritativeBuildTotal(
        partsMap,
        catalog,
        market,
        retailers,
        dbOffers,
        fx,
        selectedOffers,
      ),
    [partsMap, catalog, market, retailers, dbOffers, fx, selectedOffers],
  );

  const matchingParts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((p) => (catFilter === "all" ? true : p.category === catFilter))
      .filter((p) => {
        if (!q) return true;
        return `${p.brand} ${p.model} ${p.category}`.toLowerCase().includes(q);
      });
  }, [catalog, catFilter, query]);

  const focusedPart = useMemo(
    () => catalog.find((p) => p.slug === focusedSlug) ?? matchingParts[0] ?? catalog[0],
    [catalog, focusedSlug, matchingParts],
  );

  const focusedOffers = useMemo(() => {
    if (!focusedPart) return [];
    return getOffersForPart(focusedPart, market, retailers, dbOffers, fx).filter((o) => {
      if (statusFilter !== "all" && o.priceStatus !== statusFilter) return false;
      if (retailerFilter !== "all" && o.retailerSlug !== retailerFilter) return false;
      return true;
    });
  }, [focusedPart, market, retailers, dbOffers, fx, statusFilter, retailerFilter]);

  const priceHistory = useMemo(
    () => (focusedPart ? getPartPriceReferenceHistory(focusedPart, market, fx) : []),
    [focusedPart, market, fx],
  );

  const comparePool = useMemo(
    () => catalog.filter((p) => p.category === compareCat),
    [catalog, compareCat],
  );
  const partA = comparePool.find((p) => p.slug === compareA) ?? comparePool[0];
  const partB = comparePool.find((p) => p.slug === compareB) ?? comparePool[1] ?? comparePool[0];

  const livePricedCount = buildSummary.lines.filter(
    (line) => catalog.find((p) => p.slug === line.partSlug)?.price_checked_at,
  ).length;

  const openPartOffers = (slug: string) => {
    setFocusedSlug(slug);
    setView("search");
  };

  return (
    <div className="pc-tools-panel">
      <div className="pc-tools-card">
        <div className="pc-tools-card-head">
          <div>
            <h2><Tag size={18} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Regional Price Finder</h2>
            <p>
              Compare components across trusted stores in <strong>{market.name}</strong> ({market.currency_code}).
              Real store prices and estimates are always labeled separately.
            </p>
          </div>
          <span className="pct-badge is-info">{market.name} · {market.currency_code}</span>
        </div>

        <div className="pc-tools-handoff-row">
          <button
            type="button"
            className={`pc-tools-tab${view === "build" ? " is-active" : ""}`}
            onClick={() => setView("build")}
          >
            My Build Total ({buildSummary.lines.length} parts)
          </button>
          <button
            type="button"
            className={`pc-tools-tab${view === "search" ? " is-active" : ""}`}
            onClick={() => setView("search")}
          >
            <Search size={14} aria-hidden="true" /> Compare Retailers
          </button>
          <button
            type="button"
            className={`pc-tools-tab${view === "compare" ? " is-active" : ""}`}
            onClick={() => setView("compare")}
          >
            <GitCompare size={14} aria-hidden="true" /> Compare GPUs / SSDs
          </button>
        </div>

        <ExplainPopover
          label="Where do these prices come from?"
          beginner="These are US store prices, each with the date it was last seen. When the exact model wasn't on sale, the note names the closest match we priced instead. Parts we haven't found in a store show the manufacturer's launch price (MSRP). Other countries are estimated from the US price and official exchange rates. Always confirm at the store before buying."
          technical={`FX rate source: ${fx.source} (${fx.observedAt.slice(0, 10)}). ${market.tax_label}. Offers older than ${STALE_OFFER_DAYS} days are flagged Stale.`}
        />
      </div>

      {view === "build" && (
        <div className="pc-tools-card">
          <div className="pc-tools-grid-4">
            <div className="pc-tools-stat">
              <span>Est. Total</span>
              <strong>{formatMoney(buildSummary.subtotalLocal, market.currency_code, market.currency_symbol)}</strong>
              <small>{livePricedCount} of {buildSummary.lines.length} parts from real store prices (≈ {formatMoney(Math.round(buildSummary.subtotalLocal / getFxRate(market.currency_code, fx)), "USD", "$")})</small>
            </div>
            <div className="pc-tools-stat">
              <span>Retailer Shipping</span>
              <strong style={buildSummary.hasUnknownShipping ? { fontSize: "1.05rem", color: "var(--color-text-muted)" } : undefined}>
                {buildSummary.hasUnknownShipping
                  ? buildSummary.knownShippingLocal > 0
                    ? `${formatMoney(buildSummary.knownShippingLocal, market.currency_code, market.currency_symbol)} + Unknown`
                    : "Unknown (check store)"
                  : formatMoney(buildSummary.knownShippingLocal, market.currency_code, market.currency_symbol)}
              </strong>
              <small>
                {buildSummary.hasUnknownShipping
                  ? `${buildSummary.unknownShippingCount} of ${buildSummary.lines.length} part(s) unverified`
                  : "From chosen offers"}
              </small>
            </div>
            <div className="pc-tools-stat">
              <span>Actual Checkout Total</span>
              <strong style={{ fontSize: "1.02rem" }}>Verify live at retailer</strong>
              <small>Add live price + shipping + {market.tax_label}</small>
            </div>
            <div className="pc-tools-stat">
              <span>Last Checked / FX Date</span>
              <strong style={{ fontSize: "1.02rem" }}>{fx.observedAt.slice(0, 10)}</strong>
              <small>
                {buildSummary.hasVerifiedOffers
                  ? "Verified offers"
                  : buildSummary.hasStaleOffers
                    ? "Includes stale cached"
                    : "MSRP ref estimate"}
              </small>
            </div>
          </div>

          {buildSummary.unavailableCategories.length > 0 && (
            <div className="ts-safety-gate" role="status">
              <strong><ShieldAlert size={15} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />Unavailable price(s) excluded from total</strong>
              <span>
                No active price for: {buildSummary.unavailableCategories.map((c) => c.toUpperCase()).join(", ")}. Check retailer links below or swap to a current-gen part.
              </span>
            </div>
          )}

          <div className="pct-table-wrap">
            <table className="pct-table">
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Chosen Store</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>Store Offer</th>
                  <th>Shipping</th>
                  <th>Last Checked</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {buildSummary.lines.map((line) => {
                  const badge = priceBadge(line.priceStatus, line.isStale);
                  return (
                    <tr key={line.category}>
                      <td>
                        <strong>{line.category.toUpperCase()}</strong>
                        <div>{line.partName}</div>
                      </td>
                      <td>{line.offer?.retailerName ?? "—"}</td>
                      <td><span className={`pct-badge ${badge.cls}`}>{badge.label}</span></td>
                      <td>
                        <span className="pct-msrp-pill">
                          {formatMoney(line.msrpReferenceLocal, market.currency_code, market.currency_symbol)}
                        </span>
                      </td>
                      <td>
                        <strong>
                          {line.priceStatus === "estimate"
                            ? "Est. only"
                            : formatMoney(line.priceLocal, market.currency_code, market.currency_symbol)}
                        </strong>
                      </td>
                      <td>
                        {line.priceLocal === null ? (
                          "—"
                        ) : line.shippingLocal === null ? (
                          <span className="pct-badge is-muted">Unknown</span>
                        ) : line.shippingLocal === 0 ? (
                          <span className="pct-badge is-ok">Free</span>
                        ) : (
                          formatMoney(line.shippingLocal, market.currency_code, market.currency_symbol)
                        )}
                      </td>
                      <td>
                        <span className="pc-tools-market-meta">
                          {line.checkedAt ? line.checkedAt.slice(0, 10) : "—"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button type="button" className="pc-tools-handoff-btn" onClick={() => openPartOffers(line.partSlug)}>
                            Compare stores
                          </button>
                          {line.offer?.sourceUrl && (
                            <a href={line.offer.sourceUrl} target="_blank" rel="noopener noreferrer" className="pc-tools-handoff-btn">
                              Check live <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="pc-tools-market-meta" style={{ margin: 0 }}>
            <strong>Excluded from reference estimate:</strong> {buildSummary.excludedCosts.join(" · ")}.
          </p>
        </div>
      )}

      {view === "search" && (
        <div className="pc-tools-grid-2">
          <div className="pc-tools-card">
            <h3>Search Catalog</h3>
            <div className="pct-filter-bar">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search e.g. RTX 5070, 9800X3D..."
                aria-label="Search PC parts"
                style={{ flex: 1, minWidth: 180 }}
              />
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as "all" | PcPartCategory)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {ALL_PART_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "grid", gap: 8, maxHeight: 420, overflowY: "auto" }}>
              {matchingParts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  className="ts-option-btn"
                  style={focusedPart?.slug === part.slug ? { borderColor: "var(--color-primary)", background: "var(--color-button-secondary-hover)" } : undefined}
                  onClick={() => setFocusedSlug(part.slug)}
                >
                  <span>
                    <small style={{ color: "var(--color-text-muted)", marginRight: 6 }}>{part.category.toUpperCase()}</small>
                    {part.brand} {part.model}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pc-tools-card">
            {focusedPart && (
              <>
                <div className="pc-tools-card-head">
                  <div>
                    <small className="pct-badge is-muted">{focusedPart.category.toUpperCase()}</small>
                    <h3 style={{ marginTop: 6 }}>{focusedPart.brand} {focusedPart.model}</h3>
                    <p>{focusedPart.summary}</p>
                    <PriceTrend part={focusedPart} />
                  </div>
                  <a href={focusedPart.official_url} target="_blank" rel="noopener noreferrer" className="pc-tools-handoff-btn">
                    Official specs <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>

                <div className="pct-filter-bar">
                  <select
                    value={retailerFilter}
                    onChange={(e) => setRetailerFilter(e.target.value)}
                    aria-label="Filter by retailer"
                  >
                    <option value="all">All retailers ({market.country_code})</option>
                    {marketRetailers.map((r) => (
                      <option key={r.slug} value={r.slug}>{r.name}</option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as "all" | PriceStatus)}
                    aria-label="Filter by price status"
                  >
                    <option value="all">All statuses</option>
                    <option value="estimate">Estimate</option>
                    <option value="cached_offer">Store price</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>

                <div style={{ display: "grid", gap: 10 }}>
                  {focusedOffers.map((offer) => {
                    const badge = priceBadge(offer.priceStatus, offer.isStale);
                    const isSelected = selectedOffers[focusedPart.category] === offer.id;
                    return (
                      <div
                        key={offer.id}
                        className={`pct-offer-row${offer.isBestValue ? " is-best" : ""}${offer.priceStatus === "unavailable" ? " is-unavailable" : ""}`}
                      >
                        <div>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                            <strong>{offer.retailerName}</strong>
                            {offer.isBestValue && <span className="pct-badge is-ok">Lowest</span>}
                            <span className={`pct-badge ${badge.cls}`}>{badge.label}</span>
                            {!offer.isExactMatch && <span className="pct-badge is-info">Near match</span>}
                          </div>
                          <div className="pc-tools-market-meta">{offer.variantLabel} · {offer.condition}</div>
                          <div className="pc-tools-market-meta">{offer.sourceNote}</div>
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                            {formatMoney(offer.priceLocal, offer.currencyCode, offer.currencySymbol)}
                          </div>
                          <div className="pc-tools-market-meta">
                            {offer.shippingCostLocal === null
                              ? "Shipping: Unknown (check store)"
                              : offer.shippingCostLocal === 0
                                ? "Free / store pickup"
                                : `+ ${formatMoney(offer.shippingCostLocal, offer.currencyCode, offer.currencySymbol)} ship`}
                          </div>
                        </div>
                        <div className="pc-tools-market-meta">
                          <div>
                            <strong>{offer.priceStatus === "estimate" ? "Estimate:" : "Total:"}</strong>{" "}
                            {formatMoney(offer.deliveredTotalLocal, offer.currencyCode, offer.currencySymbol)}
                          </div>
                          <div>Last checked: {offer.checkedAt.slice(0, 10)}</div>
                        </div>
                        <div className="pct-offer-actions">
                          {partsMap[focusedPart.category] === focusedPart.slug && offer.priceStatus !== "unavailable" && (
                            <button
                              type="button"
                              className="pc-tools-handoff-btn"
                              onClick={() => onSelectOffer(focusedPart.category, offer.id)}
                            >
                              {isSelected ? <><Check size={12} aria-hidden="true" /> Used</> : "Use in build"}
                            </button>
                          )}
                          <a href={offer.sourceUrl} target="_blank" rel="noopener noreferrer" className="pc-tools-handoff-btn">
                            Visit <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                  {focusedOffers.length === 0 && (
                    <p className="pc-tools-market-meta">No offers match those filters.</p>
                  )}
                </div>

                {priceHistory.length === 2 && (
                  <div style={{ paddingTop: 6 }}>
                    <strong style={{ fontSize: "0.86rem" }}>Launch price vs now</strong>
                    <svg viewBox="0 0 420 110" className="price-history-svg" role="img" aria-label="Reference price comparison">
                      <line x1="40" y1="80" x2="380" y2="80" stroke="var(--color-border)" strokeWidth="1" />
                      {(() => {
                        const max = Math.max(priceHistory[0].priceLocal, priceHistory[1].priceLocal, 1);
                        const y0 = 76 - Math.round((priceHistory[0].priceLocal / max) * 44);
                        const y1 = 76 - Math.round((priceHistory[1].priceLocal / max) * 44);
                        return (
                          <>
                            <line x1="100" y1={y0} x2="320" y2={y1} stroke="var(--color-primary)" strokeWidth="3" strokeDasharray="6 4" />
                            <circle cx="100" cy={y0} r="6" fill="var(--color-primary)" />
                            <circle cx="320" cy={y1} r="6" fill="#3b7ea8" />
                            <text x="100" y={y0 - 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text)">
                              {formatMoney(priceHistory[0].priceLocal, market.currency_code, market.currency_symbol)}
                            </text>
                            <text x="320" y={y1 - 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-text)">
                              {formatMoney(priceHistory[1].priceLocal, market.currency_code, market.currency_symbol)}
                            </text>
                            <text x="100" y="96" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
                              {priceHistory[0].date}
                            </text>
                            <text x="320" y="96" textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
                              {market.country_code} Ref ({priceHistory[1].date})
                            </text>
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {view === "compare" && (
        <div className="pc-tools-card">
          <div className="pc-tools-card-head">
            <div>
              <h3>Side-by-Side {compareCat === "gpu" ? "GPU" : "SSD"} Comparison</h3>
              <p>Compare verified manufacturer specifications and regional reference cost.</p>
            </div>
            <div className="pct-filter-bar">
              <button
                type="button"
                className={`pc-tools-tab${compareCat === "gpu" ? " is-active" : ""}`}
                onClick={() => {
                  setCompareCat("gpu");
                  setCompareA("nvidia-rtx-5070-12gb");
                  setCompareB("amd-rx-9070-xt-16gb");
                }}
              >
                GPUs
              </button>
              <button
                type="button"
                className={`pc-tools-tab${compareCat === "storage" ? " is-active" : ""}`}
                onClick={() => {
                  setCompareCat("storage");
                  setCompareA("wd-black-sn850x-2tb");
                  setCompareB("samsung-990-pro-2tb");
                }}
              >
                SSDs
              </button>
            </div>
          </div>

          <div className="pc-tools-grid-2">
            <select value={partA?.slug ?? ""} onChange={(e) => setCompareA(e.target.value)} aria-label="First part to compare">
              {comparePool.map((p) => (
                <option key={p.slug} value={p.slug}>{p.brand} {p.model}</option>
              ))}
            </select>
            <select value={partB?.slug ?? ""} onChange={(e) => setCompareB(e.target.value)} aria-label="Second part to compare">
              {comparePool.map((p) => (
                <option key={p.slug} value={p.slug}>{p.brand} {p.model}</option>
              ))}
            </select>
          </div>

          {partA && partB && (
            <div className="pct-table-wrap">
              <table className="pct-table">
                <thead>
                  <tr>
                    <th>Spec</th>
                    <th>{partA.brand} {partA.model}</th>
                    <th>{partB.brand} {partB.model}</th>
                  </tr>
                </thead>
                <tbody>
                  {compareCat === "gpu" ? (
                    <>
                      <tr><td>VRAM</td><td>{partA.specs.vramGb} GB {partA.specs.vramType}</td><td>{partB.specs.vramGb} GB {partB.specs.vramType}</td></tr>
                      <tr><td>Board Power (TBP)</td><td>{partA.specs.tdpW}W</td><td>{partB.specs.tdpW}W</td></tr>
                      <tr><td>Recommended PSU</td><td>{listed(partA.specs.recommendedPsuW, "W")}</td><td>{listed(partB.specs.recommendedPsuW, "W")}</td></tr>
                      <tr><td>Card Length</td><td>{listed(partA.specs.lengthMm, " mm")}</td><td>{listed(partB.specs.lengthMm, " mm")}</td></tr>
                      <tr><td>Power Connector</td><td>{listed(partA.specs.powerConnector, "")}</td><td>{listed(partB.specs.powerConnector, "")}</td></tr>
                    </>
                  ) : (
                    <>
                      <tr><td>Interface</td><td>{partA.specs.interface}</td><td>{partB.specs.interface}</td></tr>
                      <tr><td>Form Factor</td><td>{partA.specs.storageFormFactor}</td><td>{partB.specs.storageFormFactor}</td></tr>
                      <tr><td>Capacity</td><td>{partA.specs.capacityGb} GB</td><td>{partB.specs.capacityGb} GB</td></tr>
                      <tr><td>Seq. Read</td><td>{listed(partA.specs.readMbps, " MB/s")}</td><td>{listed(partB.specs.readMbps, " MB/s")}</td></tr>
                      <tr><td>Seq. Write</td><td>{listed(partA.specs.writeMbps, " MB/s")}</td><td>{listed(partB.specs.writeMbps, " MB/s")}</td></tr>
                    </>
                  )}
                  <tr>
                    <td>Ref. Price ({market.currency_code})</td>
                    <td>{formatMoney(getOffersForPart(partA, market, retailers, dbOffers, fx).find((o) => o.isBestValue)?.deliveredTotalLocal ?? null, market.currency_code, market.currency_symbol)}</td>
                    <td>{formatMoney(getOffersForPart(partB, market, retailers, dbOffers, fx).find((o) => o.isBestValue)?.deliveredTotalLocal ?? null, market.currency_code, market.currency_symbol)}</td>
                  </tr>
                  <tr>
                    <td>Official Specs</td>
                    <td><a href={partA.official_url} target="_blank" rel="noopener noreferrer" className="source-inline-link">Manufacturer page <ExternalLink size={11} aria-hidden="true" /></a></td>
                    <td><a href={partB.official_url} target="_blank" rel="noopener noreferrer" className="source-inline-link">Manufacturer page <ExternalLink size={11} aria-hidden="true" /></a></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
