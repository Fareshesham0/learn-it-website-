-- Corrects commands in the Technical lessons and two repair guides:
--  * "&&" fails in the PowerShell that comes with Windows, so two commands now use ";"
--  * the old macOS Wi-Fi command stopped working in recent versions
--  * several titles described something else than what the command shows
-- Safe to run more than once.
do $$
declare
  fix record;
begin
  for fix in
    select * from (values
      ('powercfg /a && powercfg /lastwake', 'powercfg /a; powercfg /lastwake'),
      ('DISM /Online /Cleanup-Image /RestoreHealth && sfc /scannow', 'DISM /Online /Cleanup-Image /RestoreHealth; sfc /scannow'),
      ('networksetup -getairportnetwork en0', 'system_profiler SPAirPortDataType | head -n 30'),
      ('Option-click or wdutil', 'Wi-Fi link details'),
      ('Reports active Wi-Fi interface SSID; Option-click Wi-Fi icon shows full RSSI/noise dBm.', 'Shows the connected network, band, channel and signal. Option-click the Wi-Fi icon for a live view.'),
      ('Flush & inspect disk queues', 'List drives and their health'),
      ('Monitor live I/O throughput', 'List drives and partitions'),
      ('Cache & vulnerability mitigations', 'CPU cache and model'),
      ('Display driver & OpenGL', 'Graphics card and driver'),
      ('Check chassis type & battery', 'Check chassis type'),
      ('Detailed cache & flags', 'Cores and clock speeds'),
      ('NVMe SMART details', 'Drive type and connection'),
      ('Check TLS cert via curl', 'Check the site answers over HTTPS'),
      ('Wired speed check', 'Network adapters and addresses'),
      ('Ping gateway + tracepath', 'Ping your router'),
      ('Check SSD health & wear', 'Check drive health')
    ) as t(old_text, new_text)
  loop
    update public.lessons
    set content_json = replace(content_json::text, fix.old_text, fix.new_text)::jsonb
    where strpos(content_json::text, fix.old_text) > 0;
  end loop;

  update public.troubleshooting_guides
  set steps = replace(
    replace(steps::text, '`ipconfig /release && ipconfig /renew`', '`ipconfig /release`, then `ipconfig /renew`'),
    'run `DISM /Online /Cleanup-Image /RestoreHealth && sfc /scannow`', 'run `DISM /Online /Cleanup-Image /RestoreHealth`, then `sfc /scannow`')::jsonb
  where strpos(steps::text, ' && ') > 0;
end;
$$;
