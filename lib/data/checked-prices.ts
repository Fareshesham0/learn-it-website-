/**
 * US prices looked up by hand on 24 December 2026, used until the daily price job has newer ones.
 * Sources: planmypc.com product pages, datacenterdisk.com (memory) and the Tom's Hardware price trackers.
 * When the exact model wasn't on sale, the store text names what the price belongs to.
 */
export type CheckedPrice = { usd: number; store: string; date: string };

export const CHECKED_PRICES: Record<string, CheckedPrice> = {
  "amd-ryzen-5-7600": { usd: 235, store: "Amazon", date: "2026-12-24" },
  "amd-ryzen-5-9600x": { usd: 177, store: "Amazon", date: "2026-12-23" },
  "amd-ryzen-7-7800x3d": { usd: 329.8, store: "Amazon", date: "2026-12-24" },
  "amd-ryzen-9-9900x": { usd: 331.99, store: "Amazon", date: "2026-12-24" },
  "amd-ryzen-5-5600": { usd: 138.99, store: "Amazon", date: "2026-12-24" },
  "intel-core-i5-12400": { usd: 189, store: "Amazon", date: "2026-12-23" },
  "intel-core-i5-13600kf": { usd: 268.29, store: "Newegg, i5-13600K", date: "2026-12-22" },
  "intel-core-i7-14700k": { usd: 299, store: "lowest US store", date: "2026-11-29" },
  "intel-core-ultra-7-265k": { usd: 324.7, store: "Amazon", date: "2026-12-23" },
  "amd-ryzen-5-7600x": { usd: 150.39, store: "Amazon", date: "2026-12-23" },
  "amd-ryzen-7-7700x": { usd: 238, store: "Newegg", date: "2026-12-23" },
  "amd-ryzen-7-9700x": { usd: 269, store: "Amazon", date: "2026-12-24" },
  "amd-ryzen-7-9800x3d": { usd: 399, store: "Amazon", date: "2026-12-23" },
  "amd-ryzen-9-9950x3d": { usd: 579, store: "Amazon", date: "2026-12-24" },
  "intel-core-i5-14400f": { usd: 149.99, store: "Amazon", date: "2026-12-23" },
  "intel-core-i5-14600k": { usd: 243.99, store: "Newegg", date: "2026-12-22" },
  "intel-core-ultra-5-245k": { usd: 169, store: "lowest US store", date: "2026-11-29" },
  "intel-core-ultra-9-285k": { usd: 629.99, store: "Central Computers", date: "2026-12-22" },
  "asus-tuf-b650-plus-wifi": { usd: 309.99, store: "Newegg", date: "2026-12-23" },
  "gigabyte-x870-aorus-elite-wifi7": { usd: 209.95, store: "Amazon", date: "2026-12-23" },
  "gigabyte-b760m-ds3h-ddr4": { usd: 136.96, store: "Newegg", date: "2026-12-22" },
  "asus-rog-strix-z790-h-gaming-wifi": { usd: 342.62, store: "Newegg", date: "2026-12-24" },
  "asrock-z890-pro-a-wifi": { usd: 199.99, store: "Amazon", date: "2026-12-24" },
  "nvidia-rtx-4060-ventus-2x": { usd: 599, store: "lowest US store, any RTX 4060", date: "2026-12-21" },
  "asus-dual-rtx-4070-super": { usd: 1059, store: "Amazon, cheapest RTX 4070 SUPER", date: "2026-12-24" },
  "gigabyte-rtx-4080-super-gaming-oc": { usd: 2199, store: "Amazon", date: "2026-12-23" },
  "sapphire-pulse-rx-7600": { usd: 429, store: "lowest US store, any RX 7600", date: "2026-12-21" },
  "powercolor-hellhound-rx-7900-xt": { usd: 1699, store: "lowest US store, any RX 7900 XT", date: "2026-12-21" },
  "intel-arc-b580-limited-edition": { usd: 729, store: "lowest US store, any Arc B580", date: "2026-12-21" },
  "nvidia-rtx-4090-founders-size-trio": { usd: 4799, store: "lowest US store, any RTX 4090", date: "2026-12-21" },
  "nvidia-rtx-5060-8gb": { usd: 519.99, store: "Amazon, cheapest RTX 5060", date: "2026-12-24" },
  "nvidia-rtx-5060-ti-16gb": { usd: 839.99, store: "Amazon", date: "2026-12-24" },
  "nvidia-rtx-5070-12gb": { usd: 899.99, store: "Central Computers, cheapest RTX 5070", date: "2026-12-20" },
  "nvidia-rtx-5070-ti-16gb": { usd: 1399.99, store: "Newegg, cheapest RTX 5070 Ti", date: "2026-12-23" },
  "nvidia-rtx-5080-16gb": { usd: 2099.99, store: "Amazon, cheapest RTX 5080", date: "2026-12-24" },
  "nvidia-rtx-5090-32gb": { usd: 7287, store: "Amazon, cheapest RTX 5090", date: "2026-12-23" },
  "amd-rx-9060-xt-16gb": { usd: 755, store: "Amazon, cheapest RX 9060 XT 16GB", date: "2026-12-23" },
  "amd-rx-9070-16gb": { usd: 749.99, store: "Newegg, cheapest RX 9070", date: "2026-12-23" },
  "amd-rx-9070-xt-16gb": { usd: 1045, store: "Amazon, cheapest RX 9070 XT", date: "2026-12-24" },
  "corsair-vengeance-lpx-16gb-ddr4": { usd: 109.99, store: "Amazon, similar 2x8GB DDR4-3200 kit", date: "2026-12-24" },
  "gskill-ripjaws-v-32gb-ddr4": { usd: 358.8, store: "Amazon", date: "2026-12-24" },
  "crucial-pro-32gb-ddr5-5600": { usd: 571.2, store: "Newegg", date: "2026-12-24" },
  "gskill-flare-x5-32gb-ddr5-6000": { usd: 624.99, store: "Amazon", date: "2026-12-24" },
  "corsair-vengeance-32gb-ddr5-6000": { usd: 643, store: "Amazon", date: "2026-12-24" },
  "kingston-fury-beast-64gb-ddr5": { usd: 1158.72, store: "Amazon", date: "2026-12-24" },
  "corsair-dominator-4x32-128gb-ddr5": { usd: 2800, store: "Amazon, cheapest 128GB DDR5 kit", date: "2026-12-23" },
  "samsung-990-pro-2tb": { usd: 379.74, store: "Amazon", date: "2026-12-24" },
  "wd-black-sn850x-2tb": { usd: 519, store: "lowest US store", date: "2026-12-21" },
  "crucial-p3-plus-1tb": { usd: 185.99, store: "Newegg", date: "2026-12-23" },
  "kingston-kc3000-1tb": { usd: 269.99, store: "Central Computers, similar 1TB drive", date: "2026-12-22" },
  "crucial-t700-2tb-gen5": { usd: 348.13, store: "Newegg, newer Crucial T705 2TB", date: "2026-12-23" },
  "samsung-870-evo-1tb-sata": { usd: 335.2, store: "Amazon", date: "2026-12-24" },
  "wd-blue-sn580-1tb": { usd: 182.28, store: "Newegg", date: "2026-12-22" },
  "seasonic-focus-gx-750-atx3": { usd: 216.33, store: "Newegg", date: "2026-12-22" },
  "corsair-rm850x-shift-atx3": { usd: 99.99, store: "Central Computers", date: "2026-12-22" },
  "bequiet-pure-power-12m-1000w": { usd: 129.9, store: "Newegg", date: "2026-12-23" },
  "corsair-sf750-sfx-atx3": { usd: 159.99, store: "Amazon", date: "2026-12-24" },
  "seasonic-vertex-gx-1200-atx3": { usd: 365.82, store: "Newegg", date: "2026-12-23" },
  "thermalright-peerless-assassin-120-se": { usd: 34.9, store: "Amazon", date: "2026-12-24" },
  "noctua-nh-d15-g2": { usd: 169.95, store: "Amazon", date: "2026-12-24" },
  "noctua-nh-l9a-low-profile": { usd: 49.95, store: "Amazon", date: "2026-12-24" },
  "nzxt-h5-flow": { usd: 84.99, store: "Newegg, 2024 version", date: "2026-12-23" },
  "corsair-4000d-airflow": { usd: 104.99, store: "Newegg", date: "2026-12-23" },
  "fractal-design-terra-itx": { usd: 199.99, store: "Amazon", date: "2026-12-24" },
};

/**
 * No US store had these new on 24 December 2026. The number is a comparable part's price, used only
 * to compare parts with each other; visitors see "Unavailable".
 */
export const SOLD_OUT: Record<string, number> = {
  "amd-ryzen-7-5700x3d": 184.67,
  "sapphire-pulse-rx-7800-xt": 949.9,
  "intel-arc-b570-10gb": 729,
};
