-- Add 10 verified CPUs, 10 verified GPUs, and 1 1200W ATX 3.1 PSU (58 -> 79 pc_parts).

-- ================= NEW CPUs (10) =================
insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-5-7600x', 'cpu', 'AMD', 'Ryzen 5 7600X', 209, '{"socket":"AM5","cores":6,"threads":12,"tdpW":105,"maxTurboW":142,"baseClockGhz":4.7,"boostClockGhz":5.3,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600x.html', 'Higher-clocked 6-core Zen 4 AM5 gaming processor with integrated RDNA 2 graphics.', 10)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-7-7700x', 'cpu', 'AMD', 'Ryzen 7 7700X', 289, '{"socket":"AM5","cores":8,"threads":16,"tdpW":105,"maxTurboW":142,"baseClockGhz":4.5,"boostClockGhz":5.4,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7700x.html', 'Fast 8-core AM5 all-rounder balancing gaming responsiveness with streaming and productivity.', 11)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-7-9700x', 'cpu', 'AMD', 'Ryzen 7 9700X', 329, '{"socket":"AM5","cores":8,"threads":16,"tdpW":65,"maxTurboW":88,"baseClockGhz":3.8,"boostClockGhz":5.5,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9700x.html', 'Cool, quiet 8-core Zen 5 CPU delivering strong gaming and multitasking at 65 W default TDP.', 12)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-7-9800x3d', 'cpu', 'AMD', 'Ryzen 7 9800X3D', 479, '{"socket":"AM5","cores":8,"threads":16,"tdpW":120,"maxTurboW":162,"baseClockGhz":4.7,"boostClockGhz":5.2,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9800x3d.html', 'Second-gen 3D V-Cache Zen 5 flagship gaming processor with unlocked clocks and cool efficiency.', 13)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-9-9950x3d', 'cpu', 'AMD', 'Ryzen 9 9950X3D', 699, '{"socket":"AM5","cores":16,"threads":32,"tdpW":170,"maxTurboW":200,"baseClockGhz":4.3,"boostClockGhz":5.7,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9950x3d.html', '16-core 3D V-Cache powerhouse combining top gaming frame rates with workstation rendering speed.', 14)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-7-5700x3d', 'cpu', 'AMD', 'Ryzen 7 5700X3D', 219, '{"socket":"AM4","cores":8,"threads":16,"tdpW":105,"maxTurboW":142,"baseClockGhz":3,"boostClockGhz":4.1,"integratedGraphics":false,"memorySupport":["DDR4"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-7-5700x3d.html', 'Drop-in AM4 DDR4 gaming upgrade with 96 MB L3 3D V-Cache (requires a dedicated GPU).', 15)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-i5-14400f', 'cpu', 'Intel', 'Core i5-14400F', 159, '{"socket":"LGA1700","cores":10,"threads":16,"tdpW":65,"maxTurboW":148,"baseClockGhz":2.5,"boostClockGhz":4.7,"integratedGraphics":false,"memorySupport":["DDR4","DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/236777/intel-core-i5-processor-14400f-20m-cache-up-to-4-70-ghz/specifications.html', 'Affordable 10-core (6P+4E) LGA1700 gaming value pick (F-series omits integrated graphics).', 16)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-i5-14600k', 'cpu', 'Intel', 'Core i5-14600K', 249, '{"socket":"LGA1700","cores":14,"threads":20,"tdpW":125,"maxTurboW":181,"baseClockGhz":3.5,"boostClockGhz":5.3,"integratedGraphics":true,"memorySupport":["DDR4","DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/236799/intel-core-i5-processor-14600k-24m-cache-up-to-5-30-ghz/specifications.html', '14-core (6P+8E) unlocked mid-range workhorse with Intel UHD 770 graphics for Quick Sync video.', 17)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-ultra-5-245k', 'cpu', 'Intel', 'Core Ultra 5 245K', 299, '{"socket":"LGA1851","cores":14,"threads":14,"tdpW":125,"maxTurboW":159,"baseClockGhz":4.2,"boostClockGhz":5.2,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/241067/intel-core-ultra-5-processor-245k-24m-cache-up-to-5-20-ghz/specifications.html', 'Efficient LGA1851 Arrow Lake 14-core desktop CPU with built-in AI NPU and cool load temps.', 18)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-ultra-9-285k', 'cpu', 'Intel', 'Core Ultra 9 285K', 589, '{"socket":"LGA1851","cores":24,"threads":24,"tdpW":125,"maxTurboW":250,"baseClockGhz":3.7,"boostClockGhz":5.7,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/241060/intel-core-ultra-9-processor-285k-36m-cache-up-to-5-70-ghz/specifications.html', 'Flagship 24-core (8P+16E) LGA1851 creator processor built for 3D rendering, encoding, and compiling.', 19)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

-- ================= NEW GPUs (10) =================
insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5060-8gb', 'gpu', 'MSI / NVIDIA', 'GeForce RTX 5060 Ventus 2X 8GB', 299, '{"vramGb":8,"vramType":"GDDR7","tdpW":145,"lengthMm":242,"slotWidth":2,"recommendedPsuW":550,"powerConnector":"8-pin"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5060-family/', 'Compact Blackwell 1080p GPU with GDDR7 memory, DLSS 4 Multi Frame Generation, and single 8-pin power.', 9)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5060-ti-16gb', 'gpu', 'ASUS / NVIDIA', 'Dual GeForce RTX 5060 Ti 16GB', 429, '{"vramGb":16,"vramType":"GDDR7","tdpW":180,"lengthMm":250,"slotWidth":2,"recommendedPsuW":600,"powerConnector":"8-pin"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5060-family/', '16 GB GDDR7 mid-range card ideal for 1440p gaming, video editing, and local AI models.', 10)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5070-12gb', 'gpu', 'NVIDIA', 'GeForce RTX 5070 Founders Edition 12GB', 549, '{"vramGb":12,"vramType":"GDDR7","tdpW":250,"lengthMm":242,"slotWidth":2,"recommendedPsuW":650,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070-family/', 'SFF-Ready 2-slot Blackwell 1440p gaming GPU fitting compact Mini-ITX and ATX towers alike.', 11)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5070-ti-16gb', 'gpu', 'MSI / NVIDIA', 'GeForce RTX 5070 Ti Ventus 3X 16GB', 749, '{"vramGb":16,"vramType":"GDDR7","tdpW":300,"lengthMm":303,"slotWidth":2.5,"recommendedPsuW":750,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070-family/', 'High-refresh 1440p and entry 4K powerhouse with 16 GB GDDR7 on a 256-bit bus.', 12)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5080-16gb', 'gpu', 'NVIDIA', 'GeForce RTX 5080 Founders Edition 16GB', 999, '{"vramGb":16,"vramType":"GDDR7","tdpW":360,"lengthMm":304,"slotWidth":2,"recommendedPsuW":850,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/', 'Sleek 2-slot 4K gaming and 3D rendering GPU requiring an 850 W+ ATX 3.x power supply.', 13)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-5090-32gb', 'gpu', 'NVIDIA', 'GeForce RTX 5090 Founders Edition 32GB', 1999, '{"vramGb":32,"vramType":"GDDR7","tdpW":575,"lengthMm":304,"slotWidth":2,"recommendedPsuW":1000,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/', '32 GB GDDR7 flagship built for 4K ultra gaming and local AI workstations (pair with 1000–1200 W ATX 3.1 PSU).', 14)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-rx-9060-xt-16gb', 'gpu', 'ASRock / AMD', 'Challenger Radeon RX 9060 XT 16GB', 349, '{"vramGb":16,"vramType":"GDDR6","tdpW":160,"lengthMm":249,"slotWidth":2,"recommendedPsuW":550,"powerConnector":"8-pin"}'::jsonb, 'https://www.amd.com/en/products/specifications/graphics.html', '16 GB RDNA 4 value card with FSR 4 support and cool 160 W power draw on one 8-pin cable.', 15)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-rx-9070-16gb', 'gpu', 'Sapphire / AMD', 'PULSE Radeon RX 9070 16GB', 549, '{"vramGb":16,"vramType":"GDDR6","tdpW":220,"lengthMm":280,"slotWidth":2.5,"recommendedPsuW":650,"powerConnector":"2x8-pin"}'::jsonb, 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9070-16g-gddr6', 'Efficient 220 W RDNA 4 1440p card with 16 GB VRAM and classic dual 8-pin power connectors.', 16)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-rx-9070-xt-16gb', 'gpu', 'Sapphire / AMD', 'PULSE Radeon RX 9070 XT 16GB', 599, '{"vramGb":16,"vramType":"GDDR6","tdpW":304,"lengthMm":320,"slotWidth":3,"recommendedPsuW":750,"powerConnector":"2x8-pin"}'::jsonb, 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9070-xt-16g-gddr6', 'High-value 1440p/4K RDNA 4 triple-fan card using standard dual 8-pin PCIe cables (check 320 mm clearance).', 17)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-arc-b570-10gb', 'gpu', 'Sparkle / Intel', 'Arc B570 10GB GDDR6', 219, '{"vramGb":10,"vramType":"GDDR6","tdpW":150,"lengthMm":242,"slotWidth":2,"recommendedPsuW":600,"powerConnector":"8-pin"}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/241676/intel-arc-b570-graphics/specifications.html', 'Budget-friendly 10 GB Battlemage card with AV1 hardware encoding for starter 1080p rigs.', 18)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

-- ================= NEW PSU (1) =================
insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('seasonic-vertex-gx-1200-atx3', 'psu', 'Seasonic', 'VERTEX GX-1200 1200W ATX 3.1 80+ Gold', 219, '{"wattage":1200,"efficiency":"80 PLUS Gold","modular":"Full","atx3":true,"psuFormFactor":"ATX"}'::jsonb, 'https://seasonic.com/vertex-gx-atx-3-1-v2/', 'Heavy-duty 1200 W ATX 3.1 unit with native 12V-2x6 cables built for RTX 5090 flagship workstations.', 8)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;
