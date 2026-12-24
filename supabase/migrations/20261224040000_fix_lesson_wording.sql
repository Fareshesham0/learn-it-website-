-- Small lesson fixes: a typo, a complete macOS DNS flush command and no fixed count of build checks.
-- Safe to run more than once.
do $$
declare
  fix record;
begin
  for fix in
    select * from (values
      ('Always match PSU ATX 3.x / GPU clearance before ordering triple-fan flagship graphics cards.', 'Always check your power supply (ATX 3.x) and case clearance before ordering triple-fan flagship graphics cards.'),
      ('watch our 12-rule compatibility checker validate everything live', 'watch our compatibility checker validate everything live'),
      ('flush cache via sudo dscacheutil -flushcache.', 'flush cache via sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder.'),
      ('Always match PSUATX 3.x / 12V-2x6 cables natively or use separate PCIe cables per GPU socket rather than daisy-chaining high-draw cards.', 'Use your power supply''s own 12V-2x6 cable (ATX 3.x), or a separate PCIe cable for each GPU socket, instead of daisy-chaining high-draw cards.'),
      ('run all 12 compatibility checks automatically!', 'run our compatibility checks automatically!')
    ) as t(old_text, new_text)
  loop
    update public.lessons
    set content_json = replace(content_json::text, fix.old_text, fix.new_text)::jsonb
    where strpos(content_json::text, fix.old_text) > 0;
  end loop;
end;
$$;
