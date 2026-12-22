-- Seed 58 official branded PC Builder parts.

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-5-7600', 'cpu', 'AMD', 'Ryzen 5 7600', 199, '{"socket":"AM5","cores":6,"threads":12,"tdpW":65,"maxTurboW":88,"baseClockGhz":3.8,"boostClockGhz":5.1,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html', 'Efficient 6-core AM5 processor with built-in RDNA 2 graphics — great everyday & 1080p/1440p gaming starter.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-5-9600x', 'cpu', 'AMD', 'Ryzen 5 9600X', 249, '{"socket":"AM5","cores":6,"threads":12,"tdpW":65,"maxTurboW":88,"baseClockGhz":3.9,"boostClockGhz":5.4,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-5-9600x.html', 'Modern Zen 5 6-core CPU combining snappy single-core speed with cool 65 W efficiency.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-7-7800x3d', 'cpu', 'AMD', 'Ryzen 7 7800X3D', 399, '{"socket":"AM5","cores":8,"threads":16,"tdpW":120,"maxTurboW":162,"baseClockGhz":4.2,"boostClockGhz":5,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html', 'Renowned 8-core gaming champion with 3D V-Cache for ultra-smooth frame rates and low power draw.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-9-9900x', 'cpu', 'AMD', 'Ryzen 9 9900X', 429, '{"socket":"AM5","cores":12,"threads":24,"tdpW":120,"maxTurboW":162,"baseClockGhz":4.4,"boostClockGhz":5.6,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9900x.html', '12-core Zen 5 creator and workstation chip built for 4K video editing, compiling, and heavy multitasking.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('amd-ryzen-5-5600', 'cpu', 'AMD', 'Ryzen 5 5600', 119, '{"socket":"AM4","cores":6,"threads":12,"tdpW":65,"maxTurboW":88,"baseClockGhz":3.5,"boostClockGhz":4.4,"integratedGraphics":false,"memorySupport":["DDR4"]}'::jsonb, 'https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-5-5600.html', 'Proven budget AM4 gaming CPU (requires a dedicated GPU because it has no integrated graphics).', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-i5-12400', 'cpu', 'Intel', 'Core i5-12400', 149, '{"socket":"LGA1700","cores":6,"threads":12,"tdpW":65,"maxTurboW":117,"baseClockGhz":2.5,"boostClockGhz":4.4,"integratedGraphics":true,"memorySupport":["DDR4","DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/134586/intel-core-i512400-processor-18m-cache-up-to-4-40-ghz/specifications.html', 'Reliable everyday office, school, and starter gaming CPU with Intel UHD 730 built-in graphics.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-i5-13600kf', 'cpu', 'Intel', 'Core i5-13600KF', 259, '{"socket":"LGA1700","cores":14,"threads":20,"tdpW":125,"maxTurboW":181,"baseClockGhz":3.5,"boostClockGhz":5.1,"integratedGraphics":false,"memorySupport":["DDR4","DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/230494/intel-core-i513600kf-processor-24m-cache-up-to-5-10-ghz/specifications.html', 'Hybrid 6P+8E powerhouse (KF model omits integrated graphics — pair with a dedicated GPU).', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-i7-14700k', 'cpu', 'Intel', 'Core i7-14700K', 369, '{"socket":"LGA1700","cores":20,"threads":28,"tdpW":125,"maxTurboW":253,"baseClockGhz":3.4,"boostClockGhz":5.6,"integratedGraphics":true,"memorySupport":["DDR4","DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/236783/intel-core-i714700k-processor-33m-cache-up-to-5-60-ghz/specifications.html', '20-core productivity & gaming CPU requiring strong air or 280/360 mm AIO cooling (keep BIOS updated).', 8)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-core-ultra-7-265k', 'cpu', 'Intel', 'Core Ultra 7 265K', 389, '{"socket":"LGA1851","cores":20,"threads":20,"tdpW":125,"maxTurboW":250,"baseClockGhz":3.9,"boostClockGhz":5.5,"integratedGraphics":true,"memorySupport":["DDR5"]}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/241063/intel-core-ultra-7-processor-265k-30m-cache-up-to-5-50-ghz/specifications.html', 'Modern LGA1851 desktop processor with integrated NPU, DDR5-only controller, and cool multi-core efficiency.', 9)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('asus-tuf-b650-plus-wifi', 'motherboard', 'ASUS', 'TUF GAMING B650-PLUS WIFI', 189, '{"socket":"AM5","chipset":"AMD B650","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRamGb":192,"m2Slots":3,"sataPorts":4,"pcieVersion":"PCIe 4.0","wifi":true}'::jsonb, 'https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b650-plus-wifi/', 'Durable full-size ATX AM5 board with Wi-Fi 6, 3× M.2 slots, and strong VRM cooling.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('msi-mag-b650m-mortar-wifi', 'motherboard', 'MSI', 'MAG B650M MORTAR WIFI', 179, '{"socket":"AM5","chipset":"AMD B650","formFactor":"Micro-ATX","ramType":"DDR5","ramSlots":4,"maxRamGb":192,"m2Slots":2,"sataPorts":6,"pcieVersion":"PCIe 4.0","wifi":true}'::jsonb, 'https://www.msi.com/Motherboard/MAG-B650M-MORTAR-WIFI', 'Compact Micro-ATX AM5 board packed with heavy heatsinks, 2.5G LAN, and Wi-Fi 6E.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('asrock-b650i-lightning-wifi', 'motherboard', 'ASRock', 'B650I Lightning WiFi', 199, '{"socket":"AM5","chipset":"AMD B650","formFactor":"Mini-ITX","ramType":"DDR5","ramSlots":2,"maxRamGb":96,"m2Slots":2,"sataPorts":2,"pcieVersion":"PCIe 4.0","wifi":true}'::jsonb, 'https://pg.asrock.com/mb/AMD/B650I%20Lightning%20WiFi/index.asp', 'Small-form-factor Mini-ITX AM5 board engineered for compact living-room or desk builds.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('gigabyte-x870-aorus-elite-wifi7', 'motherboard', 'Gigabyte', 'X870 AORUS ELITE WIFI7', 289, '{"socket":"AM5","chipset":"AMD X870","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRamGb":256,"m2Slots":4,"sataPorts":4,"pcieVersion":"PCIe 5.0","wifi":true}'::jsonb, 'https://www.gigabyte.com/Motherboard/X870-AORUS-ELITE-WIFI7', 'Flagship-ready AM5 ATX board featuring PCIe 5.0, USB4, Wi-Fi 7, and 4× M.2 bays.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('msi-b550m-pro-vdh-wifi', 'motherboard', 'MSI', 'B550M PRO-VDH WIFI', 109, '{"socket":"AM4","chipset":"AMD B550","formFactor":"Micro-ATX","ramType":"DDR4","ramSlots":4,"maxRamGb":128,"m2Slots":2,"sataPorts":4,"pcieVersion":"PCIe 4.0","wifi":true}'::jsonb, 'https://www.msi.com/Motherboard/B550M-PRO-VDH-WIFI', 'High-value AM4 DDR4 Micro-ATX motherboard with built-in Wi-Fi and BIOS Flash button.', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('gigabyte-b760m-ds3h-ddr4', 'motherboard', 'Gigabyte', 'B760M DS3H DDR4', 105, '{"socket":"LGA1700","chipset":"Intel B760","formFactor":"Micro-ATX","ramType":"DDR4","ramSlots":4,"maxRamGb":128,"m2Slots":2,"sataPorts":4,"pcieVersion":"PCIe 4.0","wifi":false}'::jsonb, 'https://www.gigabyte.com/Motherboard/B760M-DS3H-DDR4-rev-10', 'Affordable Intel LGA1700 DDR4 board (wired 2.5G Ethernet; pair with PCIe Wi-Fi card if needed).', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('asus-rog-strix-z790-h-gaming-wifi', 'motherboard', 'ASUS', 'ROG Strix Z790-H Gaming WiFi', 269, '{"socket":"LGA1700","chipset":"Intel Z790","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRamGb":192,"m2Slots":4,"sataPorts":4,"pcieVersion":"PCIe 5.0","wifi":true}'::jsonb, 'https://rog.asus.com/motherboards/rog-strix/rog-strix-z790-h-gaming-wifi-model/', 'Enthusiast Intel Z790 DDR5 ATX platform with robust VRMs for unlocked K-series CPUs.', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('asrock-z890-pro-a-wifi', 'motherboard', 'ASRock', 'Z890 Pro-A WiFi', 229, '{"socket":"LGA1851","chipset":"Intel Z890","formFactor":"ATX","ramType":"DDR5","ramSlots":4,"maxRamGb":256,"m2Slots":4,"sataPorts":4,"pcieVersion":"PCIe 5.0","wifi":true}'::jsonb, 'https://www.asrock.com/mb/Intel/Z890%20Pro-A%20WiFi/index.asp', 'Clean Intel Core Ultra LGA1851 ATX motherboard supporting DDR5 and PCIe 5.0.', 8)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-4060-ventus-2x', 'gpu', 'MSI / NVIDIA', 'GeForce RTX 4060 Ventus 2X 8GB', 299, '{"vramGb":8,"vramType":"GDDR6","tdpW":115,"lengthMm":199,"slotWidth":2,"recommendedPsuW":550,"powerConnector":"8-pin"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/', 'Ultra-compact dual-fan 1080p card fitting virtually any Mini-ITX or mid-tower PC.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('asus-dual-rtx-4070-super', 'gpu', 'ASUS / NVIDIA', 'Dual GeForce RTX 4070 SUPER 12GB', 599, '{"vramGb":12,"vramType":"GDDR6X","tdpW":220,"lengthMm":267,"slotWidth":2.5,"recommendedPsuW":650,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx4070s-12g/', 'Quiet, compact 1440p gaming and creator GPU using modern 12V-2x6 power connector.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('gigabyte-rtx-4080-super-gaming-oc', 'gpu', 'Gigabyte / NVIDIA', 'GeForce RTX 4080 SUPER Gaming OC 16GB', 1029, '{"vramGb":16,"vramType":"GDDR6X","tdpW":320,"lengthMm":342,"slotWidth":3.5,"recommendedPsuW":850,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.gigabyte.com/Graphics-Card/GV-N408SGAMING-OC-16GD', 'Massive 342 mm triple-fan 4K powerhouse — double-check case GPU length clearance before picking!', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('sapphire-pulse-rx-7600', 'gpu', 'Sapphire / AMD', 'PULSE Radeon RX 7600 8GB', 259, '{"vramGb":8,"vramType":"GDDR6","tdpW":165,"lengthMm":240,"slotWidth":2,"recommendedPsuW":550,"powerConnector":"8-pin"}'::jsonb, 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-7600-8g-gddr6', 'Strong value 1080p gaming card using a single classic 8-pin PCIe power cable.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('sapphire-pulse-rx-7800-xt', 'gpu', 'Sapphire / AMD', 'PULSE Radeon RX 7800 XT 16GB', 489, '{"vramGb":16,"vramType":"GDDR6","tdpW":263,"lengthMm":280,"slotWidth":2.5,"recommendedPsuW":700,"powerConnector":"2x8-pin"}'::jsonb, 'https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-7800-xt-16g-gddr6', '16 GB VRAM sweet-spot 1440p card with classic dual 8-pin power headers.', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('powercolor-hellhound-rx-7900-xt', 'gpu', 'PowerColor / AMD', 'Hellhound Radeon RX 7900 XT 20GB', 699, '{"vramGb":20,"vramType":"GDDR6","tdpW":315,"lengthMm":320,"slotWidth":2.5,"recommendedPsuW":750,"powerConnector":"2x8-pin"}'::jsonb, 'https://www.powercolor.com/', '20 GB VRAM 4K gaming and Linux-friendly open-source driver favorite.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('intel-arc-b580-limited-edition', 'gpu', 'Intel', 'Arc B580 Limited Edition 12GB', 249, '{"vramGb":12,"vramType":"GDDR6","tdpW":190,"lengthMm":272,"slotWidth":2,"recommendedPsuW":600,"powerConnector":"8-pin"}'::jsonb, 'https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html', 'Modern 12 GB budget card excelling at AV1 video encoding and 1080p/1440p value.', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nvidia-rtx-4090-founders-size-trio', 'gpu', 'MSI / NVIDIA', 'GeForce RTX 4090 Gaming X Trio 24GB', 1799, '{"vramGb":24,"vramType":"GDDR6X","tdpW":450,"lengthMm":337,"slotWidth":3.5,"recommendedPsuW":850,"powerConnector":"12V-2x6"}'::jsonb, 'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4090/', 'Enthusiast 24 GB 4K & local AI flagship demanding an 850 W+ ATX 3.x PSU and roomy case.', 8)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-vengeance-lpx-16gb-ddr4', 'ram', 'Corsair', 'Vengeance LPX 16GB (2×8GB) DDR4-3200', 39, '{"ramType":"DDR4","capacityGb":16,"modules":2,"speedMt":3200,"casLatency":"CL16","tdpW":8}'::jsonb, 'https://www.corsair.com/us/en/p/memory/cmk16gx4m2b3200c16/vengeancea-lpx-16gb-2-x-8gb-ddr4-dram-3200mhz-c16-memory-kit-black-cmk16gx4m2b3200c16', 'Low-profile dual-channel DDR4 starter kit clearing large air coolers effortlessly.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('gskill-ripjaws-v-32gb-ddr4', 'ram', 'G.Skill', 'Ripjaws V 32GB (2×16GB) DDR4-3600', 59, '{"ramType":"DDR4","capacityGb":32,"modules":2,"speedMt":3600,"casLatency":"CL16","tdpW":10}'::jsonb, 'https://www.gskill.com/product/165/184/1562831134/F4-3600C16D-32GVKC', 'Sweet-spot 32 GB DDR4 kit ideal for AM4 and LGA1700 DDR4 builds.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('crucial-pro-32gb-ddr5-5600', 'ram', 'Crucial', 'Pro 32GB (2×16GB) DDR5-5600', 89, '{"ramType":"DDR5","capacityGb":32,"modules":2,"speedMt":5600,"casLatency":"CL46","tdpW":10}'::jsonb, 'https://www.crucial.com/memory/ddr5/cp2k16g56c46u5', 'Rock-solid, low-profile JEDEC DDR5 kit that boots cleanly across Intel and AMD boards.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('gskill-flare-x5-32gb-ddr5-6000', 'ram', 'G.Skill', 'Flare X5 32GB (2×16GB) DDR5-6000 CL30', 104, '{"ramType":"DDR5","capacityGb":32,"modules":2,"speedMt":6000,"casLatency":"CL30","tdpW":12}'::jsonb, 'https://www.gskill.com/product/165/396/1662622664/F5-6000J3038F16GX2-FX5', 'Low-latency AMD EXPO sweet-spot kit (10.0 ns first-word latency) with compact height.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-vengeance-32gb-ddr5-6000', 'ram', 'Corsair', 'Vengeance 32GB (2×16GB) DDR5-6000 CL30', 112, '{"ramType":"DDR5","capacityGb":32,"modules":2,"speedMt":6000,"casLatency":"CL30","tdpW":12}'::jsonb, 'https://www.corsair.com/us/en/c/memory', 'Versatile high-speed DDR5 kit popular for both Intel XMP 3.0 and AMD builds.', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('kingston-fury-beast-64gb-ddr5', 'ram', 'Kingston', 'FURY Beast 64GB (2×32GB) DDR5-6000', 199, '{"ramType":"DDR5","capacityGb":64,"modules":2,"speedMt":6000,"casLatency":"CL30","tdpW":14}'::jsonb, 'https://www.kingston.com/en/memory/gaming/kingston-fury-beast-ddr5-memory', 'Heavy multitasking, 4K editing, and local VM capacity in two clean DIMM slots.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-dominator-4x32-128gb-ddr5', 'ram', 'Corsair', 'Vengeance 128GB (4×32GB) DDR5-5200', 379, '{"ramType":"DDR5","capacityGb":128,"modules":4,"speedMt":5200,"casLatency":"CL40","tdpW":20}'::jsonb, 'https://www.corsair.com/us/en/c/memory', '4-stick workstation kit (note: requires a motherboard with 4 RAM slots — won''t fit 2-slot Mini-ITX!).', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('samsung-990-pro-2tb', 'storage', 'Samsung', '990 PRO 2TB NVMe PCIe 4.0', 169, '{"interface":"NVMe PCIe 4.0","storageFormFactor":"M.2 2280","capacityGb":2000,"readMbps":7450,"writeMbps":6900,"tdpW":6}'::jsonb, 'https://semiconductor.samsung.com/consumer-storage/internal-ssd/990-pro/', 'Top-tier PCIe 4.0 NVMe SSD with dedicated DRAM cache and 1,200 TBW endurance.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('wd-black-sn850x-2tb', 'storage', 'Western Digital', 'WD_BLACK SN850X 2TB NVMe PCIe 4.0', 149, '{"interface":"NVMe PCIe 4.0","storageFormFactor":"M.2 2280","capacityGb":2000,"readMbps":7300,"writeMbps":6600,"tdpW":6}'::jsonb, 'https://www.westerndigital.com/products/internal-drives/wd-black-sn850x-nvme-ssd', 'Blazing-fast gaming and editing NVMe SSD with great sustained write consistency.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('crucial-p3-plus-1tb', 'storage', 'Crucial', 'P3 Plus 1TB NVMe PCIe 4.0', 64, '{"interface":"NVMe PCIe 4.0","storageFormFactor":"M.2 2280","capacityGb":1000,"readMbps":5000,"writeMbps":3600,"tdpW":5}'::jsonb, 'https://www.crucial.com/ssd/p3-plus/ct1000p3pssd8', 'Budget-friendly M.2 NVMe boot drive ideal for everyday study, office, and starter PCs.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('kingston-kc3000-1tb', 'storage', 'Kingston', 'KC3000 1TB NVMe PCIe 4.0', 84, '{"interface":"NVMe PCIe 4.0","storageFormFactor":"M.2 2280","capacityGb":1000,"readMbps":7000,"writeMbps":6000,"tdpW":6}'::jsonb, 'https://www.kingston.com/en/ssd/kc3000-nvme-m2-solid-state-drive', 'Reliable DRAM-cached TLC NVMe SSD tuned for fast OS boots and creative apps.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('crucial-t700-2tb-gen5', 'storage', 'Crucial', 'T700 2TB NVMe PCIe 5.0', 259, '{"interface":"NVMe PCIe 5.0","storageFormFactor":"M.2 2280","capacityGb":2000,"readMbps":12400,"writeMbps":11800,"tdpW":11}'::jsonb, 'https://www.crucial.com/ssd/t700/ct2000t700ssd3', 'Ultra-fast PCIe 5.0 drive for heavy pro workflows (use motherboard heatsink for cooling).', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('samsung-870-evo-1tb-sata', 'storage', 'Samsung', '870 EVO 1TB SATA 2.5"', 89, '{"interface":"SATA III","storageFormFactor":"2.5-inch","capacityGb":1000,"readMbps":560,"writeMbps":530,"tdpW":3}'::jsonb, 'https://semiconductor.samsung.com/consumer-storage/internal-ssd/870-evo/', 'Dependable SATA III drive ideal as secondary storage or reviving older desktops/laptops.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('wd-blue-sn580-1tb', 'storage', 'Western Digital', 'WD Blue SN580 1TB NVMe PCIe 4.0', 69, '{"interface":"NVMe PCIe 4.0","storageFormFactor":"M.2 2280","capacityGb":1000,"readMbps":4150,"writeMbps":4150,"tdpW":4}'::jsonb, 'https://www.westerndigital.com/products/internal-drives/wd-blue-sn580-nvme-ssd', 'Cool-running, power-efficient TLC NVMe drive great for compact cases and laptops.', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-cx550-550w', 'psu', 'Corsair', 'CX550 550W 80+ Bronze', 59, '{"wattage":550,"efficiency":"80 PLUS Bronze","modular":"Non","atx3":false,"psuFormFactor":"ATX"}'::jsonb, 'https://www.corsair.com/us/en/p/psu/cp-9020277-na/cx-series-cx550-550-watt-80-plus-bronze-atx-power-supply-cp-9020277-na', 'Honest budget PSU suited for office rigs or low-draw 1080p builds (not enough for high-end GPUs).', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('seasonic-focus-gx-750-atx3', 'psu', 'Seasonic', 'FOCUS GX-750 ATX 3.0 80+ Gold', 119, '{"wattage":750,"efficiency":"80 PLUS Gold","modular":"Full","atx3":true,"psuFormFactor":"ATX"}'::jsonb, 'https://seasonic.com/focus-gx-atx-3/', 'Quiet, rock-solid fully modular ATX 3.0 unit with native 12V-2x6 cable for modern GPUs.', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-rm850x-shift-atx3', 'psu', 'Corsair', 'RM850e 850W ATX 3.1 80+ Gold', 129, '{"wattage":850,"efficiency":"80 PLUS Gold","modular":"Full","atx3":true,"psuFormFactor":"ATX"}'::jsonb, 'https://www.corsair.com/us/en/c/power-supply-units', 'Modern ATX 3.1 850 W powerhouse handling RTX 4080/4090 and RX 7900 XT smoothly.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('bequiet-pure-power-12m-1000w', 'psu', 'be quiet!', 'Pure Power 12 M 1000W ATX 3.0 Gold', 149, '{"wattage":1000,"efficiency":"80 PLUS Gold","modular":"Full","atx3":true,"psuFormFactor":"ATX"}'::jsonb, 'https://www.bequiet.com/en/powersupply/4161', 'Whisper-quiet 1000 W unit giving generous headroom for multi-GPU/flagship upgrades.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-sf750-sfx-atx3', 'psu', 'Corsair', 'SF750 750W SFX ATX 3.1 80+ Platinum', 179, '{"wattage":750,"efficiency":"80 PLUS Platinum","modular":"Full","atx3":true,"psuFormFactor":"SFX"}'::jsonb, 'https://www.corsair.com/us/en/c/power-supply-units', 'Compact SFX Platinum PSU designed specifically for Mini-ITX small-form-factor cases.', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('cooler-master-mwe-gold-650', 'psu', 'Cooler Master', 'MWE Gold 650 V2 Full Modular', 84, '{"wattage":650,"efficiency":"80 PLUS Gold","modular":"Full","atx3":false,"psuFormFactor":"ATX"}'::jsonb, 'https://www.coolermaster.com/en-global/catalog/power-supplies/', 'Solid 650 W Gold modular pick for classic dual 8-pin mid-range builds.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('evga-450-br-bronze', 'psu', 'EVGA', '450 BR 450W 80+ Bronze', 45, '{"wattage":450,"efficiency":"80 PLUS Bronze","modular":"Non","atx3":false,"psuFormFactor":"ATX"}'::jsonb, 'https://www.evga.com/products/productlist.aspx?type=10', 'Entry-level 450 W unit strictly for low-power integrated-graphics office desktops.', 7)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('thermalright-peerless-assassin-120-se', 'cooler', 'Thermalright', 'Peerless Assassin 120 SE', 36, '{"coolerType":"Air","heightMm":155,"supportedSockets":["AM5","AM4","LGA1700","LGA1851"],"maxTdpW":220,"tdpW":5}'::jsonb, 'https://www.thermalright.com/product/peerless-assassin-120-se/', 'Legendary value dual-tower air cooler rivaling pricier AIOs at only 155 mm tall.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('noctua-nh-d15-g2', 'cooler', 'Noctua', 'NH-D15 G2', 149, '{"coolerType":"Air","heightMm":168,"supportedSockets":["AM5","AM4","LGA1700","LGA1851"],"maxTdpW":280,"tdpW":6}'::jsonb, 'https://noctua.at/en/nh-d15-g2', 'Tall 168 mm flagship quiet air cooler — verify case clearance before installing!', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('noctua-nh-l9a-low-profile', 'cooler', 'Noctua', 'NH-L9a-AM5 Low Profile', 45, '{"coolerType":"Air","heightMm":37,"supportedSockets":["AM5"],"maxTdpW":95,"tdpW":3}'::jsonb, 'https://noctua.at/en/nh-l9a-am5', 'Tiny 37 mm AM5-only low-profile cooler engineered for ultra-compact Mini-ITX rigs.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('arctic-liquid-freezer-iii-240', 'cooler', 'ARCTIC', 'Liquid Freezer III 240', 89, '{"coolerType":"AIO","radiatorMm":240,"supportedSockets":["AM5","AM4","LGA1700","LGA1851"],"maxTdpW":240,"tdpW":10}'::jsonb, 'https://www.arctic.de/en/Liquid-Freezer-III-240/', 'High-efficiency 240 mm AIO water cooler with integrated VRM fan.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('arctic-liquid-freezer-iii-360', 'cooler', 'ARCTIC', 'Liquid Freezer III 360', 112, '{"coolerType":"AIO","radiatorMm":360,"supportedSockets":["AM5","AM4","LGA1700","LGA1851"],"maxTdpW":300,"tdpW":12}'::jsonb, 'https://www.arctic.de/en/Liquid-Freezer-III-360/', 'Massive 360 mm AIO for hot unlocked i7/i9 or Ryzen 9 workloads (needs 360 mm case mount).', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('bequiet-pure-rock-2', 'cooler', 'be quiet!', 'Pure Rock 2', 39, '{"coolerType":"Air","heightMm":155,"supportedSockets":["AM5","AM4","LGA1700"],"maxTdpW":150,"tdpW":4}'::jsonb, 'https://www.bequiet.com/en/cpucooler/1841', 'Whisper-quiet single-tower cooler great for 65–120 W everyday CPUs.', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('fractal-design-pop-air', 'case', 'Fractal Design', 'Pop Air Mesh Mid-Tower', 89, '{"formFactor":"Mid-Tower","supportedMoboFormFactors":["ATX","Micro-ATX","Mini-ITX"],"supportedPsuFormFactors":["ATX"],"maxGpuLengthMm":405,"maxCoolerHeightMm":170,"supportedRadiatorsMm":[120,240,280],"includedFans":3,"color":"Black"}'::jsonb, 'https://www.fractal-design.com/products/cases/pop/pop-air/', 'Beginner-friendly mesh ATX tower with 405 mm GPU room and 170 mm cooler clearance.', 1)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('nzxt-h5-flow', 'case', 'NZXT', 'H5 Flow Mid-Tower', 94, '{"formFactor":"Mid-Tower","supportedMoboFormFactors":["ATX","Micro-ATX","Mini-ITX"],"supportedPsuFormFactors":["ATX"],"maxGpuLengthMm":365,"maxCoolerHeightMm":165,"supportedRadiatorsMm":[120,240,280],"includedFans":2,"color":"Matte White / Black"}'::jsonb, 'https://nzxt.com/product/h5-flow', 'Clean minimalist ATX airflow case (note: 165 mm cooler limit skips extra-tall 168 mm towers!).', 2)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('corsair-4000d-airflow', 'case', 'Corsair', '4000D Airflow Mid-Tower', 104, '{"formFactor":"Mid-Tower","supportedMoboFormFactors":["ATX","Micro-ATX","Mini-ITX"],"supportedPsuFormFactors":["ATX"],"maxGpuLengthMm":360,"maxCoolerHeightMm":170,"supportedRadiatorsMm":[120,240,280,360],"includedFans":2,"color":"Black"}'::jsonb, 'https://www.corsair.com/us/en/p/pc-cases/cc-9011200-ww/4000d-airflow-tempered-glass-mid-tower-atx-case-black-cc-9011200-ww', 'Benchmark easy-to-build ATX mesh chassis supporting 360 mm front AIO and tall air coolers.', 3)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('lian-li-lancool-216', 'case', 'Lian Li', 'LANCOOL 216 Airflow', 99, '{"formFactor":"Mid-Tower","supportedMoboFormFactors":["ATX","Micro-ATX","Mini-ITX"],"supportedPsuFormFactors":["ATX"],"maxGpuLengthMm":392,"maxCoolerHeightMm":180,"supportedRadiatorsMm":[120,240,280,360],"includedFans":3,"color":"Black"}'::jsonb, 'https://lian-li.com/product/lancool-216/', 'Enormous twin 160 mm front intake fans with top 360 mm radiator support and 180 mm clearance.', 4)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('fractal-design-terra-itx', 'case', 'Fractal Design', 'Terra Compact Mini-ITX', 179, '{"formFactor":"Mini-ITX","supportedMoboFormFactors":["Mini-ITX"],"supportedPsuFormFactors":["SFX"],"maxGpuLengthMm":322,"maxCoolerHeightMm":77,"supportedRadiatorsMm":[120],"includedFans":0,"color":"Jade Green"}'::jsonb, 'https://www.fractal-design.com/products/cases/terra/', 'Gorgeous anodized Mini-ITX desk case — strictly requires Mini-ITX board, SFX PSU, and low-profile cooler!', 5)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;

insert into public.pc_parts (slug, category, brand, model, price_usd, specs, official_url, summary, sort_order)
values ('cooler-master-masterbox-q300l', 'case', 'Cooler Master', 'MasterBox Q300L Micro-ATX', 39, '{"formFactor":"Micro-ATX","supportedMoboFormFactors":["Micro-ATX","Mini-ITX"],"supportedPsuFormFactors":["ATX"],"maxGpuLengthMm":360,"maxCoolerHeightMm":159,"supportedRadiatorsMm":[120,240],"includedFans":1,"color":"Black"}'::jsonb, 'https://www.coolermaster.com/en-global/products/masterbox-q300l/', 'Affordable compact Micro-ATX chassis (does not fit full ATX motherboards or 360 mm AIOs).', 6)
on conflict (slug) do update set
  category = excluded.category, brand = excluded.brand, model = excluded.model,
  price_usd = excluded.price_usd, specs = excluded.specs, official_url = excluded.official_url,
  summary = excluded.summary, sort_order = excluded.sort_order;
