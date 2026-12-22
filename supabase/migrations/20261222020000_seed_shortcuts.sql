-- Seed 96 official keyboard shortcuts across Windows, macOS, and Linux/GNOME.

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-copy', 'windows', 'Essentials', 'Copy selected item or text', array['Ctrl', 'C']::text[], array['Control', 'c']::text[], false, 'Copies selected text, files, or images to the clipboard.', 'Beginner', 'copy', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 1)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-cut', 'windows', 'Essentials', 'Cut selected item or text', array['Ctrl', 'X']::text[], array['Control', 'x']::text[], false, 'Removes the selection and places it on the clipboard to move it.', 'Beginner', 'cut', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 2)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-paste', 'windows', 'Essentials', 'Paste from clipboard', array['Ctrl', 'V']::text[], array['Control', 'v']::text[], false, 'Pastes the most recently copied or cut item.', 'Beginner', 'paste', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 3)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-undo', 'windows', 'Essentials', 'Undo last action', array['Ctrl', 'Z']::text[], array['Control', 'z']::text[], false, 'Reverses your most recent edit, move, or accidental deletion.', 'Beginner', 'undo', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 4)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-redo', 'windows', 'Essentials', 'Redo last undone action', array['Ctrl', 'Y']::text[], array['Control', 'y']::text[], false, 'Re-applies an action you just undid.', 'Beginner', 'redo', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 5)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-select-all', 'windows', 'Essentials', 'Select all items or text', array['Ctrl', 'A']::text[], array['Control', 'a']::text[], false, 'Highlights every file in a folder or all text in the active field.', 'Beginner', 'select-all', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 6)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-save', 'windows', 'Essentials', 'Save current file', array['Ctrl', 'S']::text[], array['Control', 's']::text[], true, 'Writes active changes from RAM to your drive or cloud.', 'Beginner', 'save', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 7)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-find', 'windows', 'Essentials', 'Find text on page or document', array['Ctrl', 'F']::text[], array['Control', 'f']::text[], true, 'Opens the search bar inside browsers, editors, and PDFs.', 'Beginner', 'find', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 8)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-switch-app', 'windows', 'Window Management', 'Switch between open apps', array['Alt', 'Tab']::text[], array['Alt', 'Tab']::text[], true, 'Cycles rapidly across active windows in most-recently-used order.', 'Beginner', 'switch-app', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 9)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-close-window', 'windows', 'Window Management', 'Close active window or app', array['Alt', 'F4']::text[], array['Alt', 'F4']::text[], true, 'Closes the active window; on the Desktop opens the Shut Down dialog.', 'Beginner', 'quit-app', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 10)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-snap-left', 'windows', 'Window Management', 'Snap window to left half', array['Win', '←']::text[], array['Meta', 'ArrowLeft']::text[], true, 'Tiles the current window cleanly to the left half of your screen.', 'Beginner', 'snap-left', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 11)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-snap-right', 'windows', 'Window Management', 'Snap window to right half', array['Win', '→']::text[], array['Meta', 'ArrowRight']::text[], true, 'Tiles the current window cleanly to the right half of your screen.', 'Beginner', 'snap-right', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 12)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-snap-layouts', 'windows', 'Window Management', 'Open Snap Layouts menu', array['Win', 'Z']::text[], array['Meta', 'z']::text[], true, 'Opens Windows 11 grid templates for splitting 2, 3, or 4 apps.', 'Intermediate', null, 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 13)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-show-desktop', 'windows', 'Window Management', 'Show or hide desktop', array['Win', 'D']::text[], array['Meta', 'd']::text[], true, 'Minimizes every open window immediately (press again to restore).', 'Beginner', 'show-desktop', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 14)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-task-view', 'windows', 'Window Management', 'Open Task View & desktops', array['Win', 'Tab']::text[], array['Meta', 'Tab']::text[], true, 'Shows thumbnails of all open windows and virtual desktops.', 'Intermediate', 'mission-control', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 15)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-new-desktop', 'windows', 'Window Management', 'Create a new virtual desktop', array['Win', 'Ctrl', 'D']::text[], array['Meta', 'Control', 'd']::text[], true, 'Adds a fresh uncluttered workspace for separating tasks.', 'Intermediate', 'new-workspace', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 16)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-file-explorer', 'windows', 'Files & Folders', 'Open File Explorer', array['Win', 'E']::text[], array['Meta', 'e']::text[], true, 'Launches File Explorer instantly from anywhere.', 'Beginner', 'file-manager', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 17)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-new-folder', 'windows', 'Files & Folders', 'Create a new folder', array['Ctrl', 'Shift', 'N']::text[], array['Control', 'Shift', 'n']::text[], true, 'Creates a new folder inside File Explorer (incognito window inside browsers).', 'Beginner', 'new-folder', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 18)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-rename', 'windows', 'Files & Folders', 'Rename selected file or folder', array['F2']::text[], array['F2']::text[], false, 'Highlights the filename (excluding extension) for fast renaming.', 'Beginner', 'rename-file', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 19)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-clipboard-history', 'windows', 'Text & Editing', 'Open Clipboard History', array['Win', 'V']::text[], array['Meta', 'v']::text[], true, 'Shows your last ~25 copied items (text, links, and screenshots).', 'Intermediate', null, 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 20)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-word-left', 'windows', 'Text & Editing', 'Jump cursor one word left', array['Ctrl', '←']::text[], array['Control', 'ArrowLeft']::text[], false, 'Moves text cursor word-by-word instead of one letter at a time.', 'Intermediate', 'word-left', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 21)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-paste-plain', 'windows', 'Text & Editing', 'Paste as plain text', array['Ctrl', 'Shift', 'V']::text[], array['Control', 'Shift', 'v']::text[], false, 'Pastes text without fonts, colors, or oversized formatting.', 'Intermediate', 'paste-plain', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 22)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-new-tab', 'windows', 'Browser & Tabs', 'Open a new browser tab', array['Ctrl', 'T']::text[], array['Control', 't']::text[], true, 'Opens a fresh tab in Chrome, Edge, Firefox, or File Explorer.', 'Beginner', 'new-tab', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 23)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-close-tab', 'windows', 'Browser & Tabs', 'Close current tab', array['Ctrl', 'W']::text[], array['Control', 'w']::text[], true, 'Closes the active tab immediately.', 'Beginner', 'close-tab', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 24)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-reopen-tab', 'windows', 'Browser & Tabs', 'Reopen last closed tab', array['Ctrl', 'Shift', 'T']::text[], array['Control', 'Shift', 't']::text[], true, 'Brings back tabs you accidentally closed — works multiple times!', 'Beginner', 'reopen-tab', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 25)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-address-bar', 'windows', 'Browser & Tabs', 'Focus browser address bar', array['Ctrl', 'L']::text[], array['Control', 'l']::text[], true, 'Highlights the URL bar so you can type a site or search immediately.', 'Beginner', 'address-bar', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 26)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-screenshot-snip', 'windows', 'Screenshots & Media', 'Capture screen area (Snipping Tool)', array['Win', 'Shift', 'S']::text[], array['Meta', 'Shift', 's']::text[], true, 'Freezes screen so you can drag a region, window, or full capture.', 'Beginner', 'screenshot-area', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 27)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-lock', 'windows', 'System & Accessibility', 'Lock your PC immediately', array['Win', 'L']::text[], array['Meta', 'l']::text[], true, 'Locks the screen whenever you step away from your desk or cafe table.', 'Beginner', 'lock-screen', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 28)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-settings', 'windows', 'System & Accessibility', 'Open Windows Settings', array['Win', 'I']::text[], array['Meta', 'i']::text[], true, 'Opens the main Settings dashboard directly.', 'Beginner', 'open-settings', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 29)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-task-manager', 'windows', 'System & Accessibility', 'Open Task Manager directly', array['Ctrl', 'Shift', 'Esc']::text[], array['Control', 'Shift', 'Escape']::text[], true, 'Launches Task Manager in one press to check CPU, RAM, or frozen apps.', 'Intermediate', 'force-quit', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 30)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-power-menu', 'windows', 'Terminal & Power User', 'Open Quick Link (Power User) menu', array['Win', 'X']::text[], array['Meta', 'x']::text[], true, 'Instant menu for Terminal, Device Manager, Disk Management, and Settings.', 'Advanced', null, 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 31)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('win-run-dialog', 'windows', 'Terminal & Power User', 'Open Run dialog', array['Win', 'R']::text[], array['Meta', 'r']::text[], true, 'Launches commands like msinfo32, winver, or cmd fast.', 'Advanced', 'open-launcher', 'Keyboard shortcuts in Windows — Microsoft Support', 'https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec', 32)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-copy', 'macos', 'Essentials', 'Copy selected item or text', array['Cmd', 'C']::text[], array['Meta', 'c']::text[], false, 'Copies selected text, images, or Finder items to the clipboard.', 'Beginner', 'copy', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 1)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-cut', 'macos', 'Essentials', 'Cut selected text (or move file via Option)', array['Cmd', 'X']::text[], array['Meta', 'x']::text[], false, 'Cuts selected text; in Finder, copy with Cmd+C then move with Cmd+Option+V.', 'Beginner', 'cut', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 2)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-paste', 'macos', 'Essentials', 'Paste from clipboard', array['Cmd', 'V']::text[], array['Meta', 'v']::text[], false, 'Pastes the latest copied item at the cursor or active folder.', 'Beginner', 'paste', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 3)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-undo', 'macos', 'Essentials', 'Undo last command', array['Cmd', 'Z']::text[], array['Meta', 'z']::text[], false, 'Reverses your previous edit, file move, or deletion.', 'Beginner', 'undo', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 4)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-redo', 'macos', 'Essentials', 'Redo last undone command', array['Cmd', 'Shift', 'Z']::text[], array['Meta', 'Shift', 'z']::text[], false, 'Re-applies the command you just undid.', 'Beginner', 'redo', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 5)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-select-all', 'macos', 'Essentials', 'Select all items', array['Cmd', 'A']::text[], array['Meta', 'a']::text[], false, 'Selects everything inside the active document or Finder window.', 'Beginner', 'select-all', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 6)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-save', 'macos', 'Essentials', 'Save current document', array['Cmd', 'S']::text[], array['Meta', 's']::text[], true, 'Saves active changes to storage.', 'Beginner', 'save', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 7)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-find', 'macos', 'Essentials', 'Find items or text', array['Cmd', 'F']::text[], array['Meta', 'f']::text[], true, 'Opens Find inside Safari, Chrome, Preview, Pages, and Finder.', 'Beginner', 'find', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 8)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-switch-app', 'macos', 'Window Management', 'Switch between open apps', array['Cmd', 'Tab']::text[], array['Meta', 'Tab']::text[], true, 'Switches to the next most recently used application.', 'Beginner', 'switch-app', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 9)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-quit-app', 'macos', 'Window Management', 'Quit active application completely', array['Cmd', 'Q']::text[], array['Meta', 'q']::text[], true, 'Fully exits the app (unlike the red window button which keeps apps open).', 'Beginner', 'quit-app', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 10)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-cycle-windows', 'macos', 'Window Management', 'Cycle windows of the SAME app', array['Cmd', '`']::text[], array['Meta', '`']::text[], false, 'Flips smoothly between multiple browser or Finder windows.', 'Intermediate', null, 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 11)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-tile-left', 'macos', 'Window Management', 'Tile window left (macOS Sequoia+)', array['Fn', 'Ctrl', '←']::text[], array['Control', 'ArrowLeft']::text[], true, 'Tiles the focused window to the left half of the display.', 'Intermediate', 'snap-left', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 12)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-tile-right', 'macos', 'Window Management', 'Tile window right (macOS Sequoia+)', array['Fn', 'Ctrl', '→']::text[], array['Control', 'ArrowRight']::text[], true, 'Tiles the focused window to the right half of the display.', 'Intermediate', 'snap-right', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 13)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-show-desktop', 'macos', 'Window Management', 'Peek at desktop', array['Cmd', 'F3']::text[], array['Meta', 'F3']::text[], true, 'Moves all open windows to the edges so you can grab desktop files.', 'Intermediate', 'show-desktop', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 14)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-mission-control', 'macos', 'Window Management', 'Open Mission Control', array['Ctrl', '↑']::text[], array['Control', 'ArrowUp']::text[], true, 'Zooms out to view every open window and Space across displays.', 'Beginner', 'mission-control', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 15)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-hide-app', 'macos', 'Window Management', 'Hide front app windows', array['Cmd', 'H']::text[], array['Meta', 'h']::text[], true, 'Cleanly tucks away the current app without closing it.', 'Beginner', null, 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 16)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-spotlight', 'macos', 'Files & Folders', 'Open Spotlight Search', array['Cmd', 'Space']::text[], array['Meta', ' ']::text[], true, 'Launches apps, finds files, calculates math, and converts units instantly.', 'Beginner', 'open-launcher', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 17)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-new-folder', 'macos', 'Files & Folders', 'Create new folder in Finder', array['Cmd', 'Shift', 'N']::text[], array['Meta', 'Shift', 'n']::text[], true, 'Adds a fresh untitled folder ready to type a name.', 'Beginner', 'new-folder', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 18)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-rename', 'macos', 'Files & Folders', 'Rename selected Finder item', array['Return']::text[], array['Enter']::text[], false, 'Starts renaming the selected file (different from Enter opening files on Windows!).', 'Beginner', 'rename-file', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 19)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-quick-look', 'macos', 'Files & Folders', 'Preview file with Quick Look', array['Space']::text[], array[' ']::text[], false, 'Peeks inside PDFs, photos, and videos instantly without launching an app.', 'Beginner', null, 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 20)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-toggle-hidden', 'macos', 'Files & Folders', 'Show or hide hidden dotfiles', array['Cmd', 'Shift', '.']::text[], array['Meta', 'Shift', '.']::text[], false, 'Reveals hidden files starting with ''.'' inside Finder and file dialogs.', 'Advanced', 'toggle-hidden', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 21)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-word-left', 'macos', 'Text & Editing', 'Jump cursor one word left', array['Option', '←']::text[], array['Alt', 'ArrowLeft']::text[], false, 'Moves insertion point to the beginning of the previous word.', 'Intermediate', 'word-left', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 22)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-paste-plain', 'macos', 'Text & Editing', 'Paste and Match Style', array['Cmd', 'Option', 'Shift', 'V']::text[], array['Meta', 'Alt', 'Shift', 'v']::text[], false, 'Pastes unformatted text matching the destination document''s style.', 'Intermediate', 'paste-plain', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 23)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-new-tab', 'macos', 'Browser & Tabs', 'Open a new tab', array['Cmd', 'T']::text[], array['Meta', 't']::text[], true, 'Opens a fresh tab in Safari, Chrome, Firefox, or Finder.', 'Beginner', 'new-tab', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 24)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-close-tab', 'macos', 'Browser & Tabs', 'Close current window or tab', array['Cmd', 'W']::text[], array['Meta', 'w']::text[], true, 'Closes the front tab or document window.', 'Beginner', 'close-tab', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 25)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-reopen-tab', 'macos', 'Browser & Tabs', 'Reopen last closed tab', array['Cmd', 'Shift', 'T']::text[], array['Meta', 'Shift', 't']::text[], true, 'Restores recently closed tabs in order.', 'Beginner', 'reopen-tab', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 26)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-address-bar', 'macos', 'Browser & Tabs', 'Jump to browser address bar', array['Cmd', 'L']::text[], array['Meta', 'l']::text[], true, 'Selects the URL field for instant typing.', 'Beginner', 'address-bar', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 27)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-screenshot-area', 'macos', 'Screenshots & Media', 'Screenshot selected area', array['Cmd', 'Shift', '4']::text[], array['Meta', 'Shift', '4']::text[], true, 'Turns cursor into a crosshair to capture any rectangular region (press Space for a window).', 'Beginner', 'screenshot-area', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 28)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-screenshot-hud', 'macos', 'Screenshots & Media', 'Screenshot & screen record toolbar', array['Cmd', 'Shift', '5']::text[], array['Meta', 'Shift', '5']::text[], true, 'Opens full visual toolbar for captures, timers, and video screen recordings.', 'Intermediate', null, 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 29)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-lock', 'macos', 'System & Accessibility', 'Lock your Mac immediately', array['Ctrl', 'Cmd', 'Q']::text[], array['Control', 'Meta', 'q']::text[], true, 'Locks the display right away when stepping away.', 'Beginner', 'lock-screen', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 30)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-settings', 'macos', 'System & Accessibility', 'Open active app''s Settings', array['Cmd', ',']::text[], array['Meta', ',']::text[], false, 'Works consistently across nearly every native Mac application.', 'Intermediate', 'open-settings', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 31)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('mac-force-quit', 'macos', 'System & Accessibility', 'Open Force Quit Applications', array['Cmd', 'Option', 'Esc']::text[], array['Meta', 'Alt', 'Escape']::text[], true, 'Closes unresponsive frozen apps immediately without restarting the Mac.', 'Intermediate', 'force-quit', 'Mac keyboard shortcuts — Apple Support (102650)', 'https://support.apple.com/en-us/102650', 32)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-copy', 'linux', 'Essentials', 'Copy selected item or text', array['Ctrl', 'C']::text[], array['Control', 'c']::text[], false, 'Copies selection in desktop apps (in Terminal use Ctrl+Shift+C).', 'Beginner', 'copy', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 1)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-cut', 'linux', 'Essentials', 'Cut selected item or text', array['Ctrl', 'X']::text[], array['Control', 'x']::text[], false, 'Moves the selected text or files to the clipboard.', 'Beginner', 'cut', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 2)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-paste', 'linux', 'Essentials', 'Paste from clipboard', array['Ctrl', 'V']::text[], array['Control', 'v']::text[], false, 'Pastes the copied text or files (in Terminal use Ctrl+Shift+V).', 'Beginner', 'paste', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 3)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-undo', 'linux', 'Essentials', 'Undo last action', array['Ctrl', 'Z']::text[], array['Control', 'z']::text[], false, 'Reverts your most recent action inside editors and Files.', 'Beginner', 'undo', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 4)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-redo', 'linux', 'Essentials', 'Redo last undone action', array['Ctrl', 'Shift', 'Z']::text[], array['Control', 'Shift', 'z']::text[], false, 'Re-applies an undone edit in most GTK/GNOME and web apps.', 'Beginner', 'redo', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 5)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-select-all', 'linux', 'Essentials', 'Select all items', array['Ctrl', 'A']::text[], array['Control', 'a']::text[], false, 'Selects all text or all files inside the active view.', 'Beginner', 'select-all', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 6)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-save', 'linux', 'Essentials', 'Save current file', array['Ctrl', 'S']::text[], array['Control', 's']::text[], true, 'Saves open edits to storage.', 'Beginner', 'save', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 7)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-find', 'linux', 'Essentials', 'Find text on page or document', array['Ctrl', 'F']::text[], array['Control', 'f']::text[], true, 'Opens quick search bar inside browsers, editors, and Files.', 'Beginner', 'find', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 8)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-switch-app', 'linux', 'Window Management', 'Switch between open apps', array['Alt', 'Tab']::text[], array['Alt', 'Tab']::text[], true, 'Cycles open applications (Alt+` switches windows within one app).', 'Beginner', 'switch-app', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 9)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-close-window', 'linux', 'Window Management', 'Close active window', array['Alt', 'F4']::text[], array['Alt', 'F4']::text[], true, 'Closes the currently focused window.', 'Beginner', 'quit-app', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 10)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-snap-left', 'linux', 'Window Management', 'Tile window to left half', array['Super', '←']::text[], array['Meta', 'ArrowLeft']::text[], true, 'Snaps window cleanly to the left side of the monitor.', 'Beginner', 'snap-left', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 11)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-snap-right', 'linux', 'Window Management', 'Tile window to right half', array['Super', '→']::text[], array['Meta', 'ArrowRight']::text[], true, 'Snaps window cleanly to the right side of the monitor.', 'Beginner', 'snap-right', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 12)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-maximize', 'linux', 'Window Management', 'Maximize active window', array['Super', '↑']::text[], array['Meta', 'ArrowUp']::text[], true, 'Expands the focused window to fill the screen.', 'Beginner', null, 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 13)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-hide-window', 'linux', 'Window Management', 'Hide / minimize window', array['Super', 'H']::text[], array['Meta', 'h']::text[], true, 'Minimizes the active window cleanly out of view.', 'Beginner', 'show-desktop', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 14)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-overview', 'linux', 'Window Management', 'Open Activities Overview', array['Super']::text[], array['Meta']::text[], true, 'Zooms out to search apps, view all windows, and jump workspaces.', 'Beginner', 'mission-control', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 15)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-switch-workspace', 'linux', 'Window Management', 'Switch to next workspace', array['Ctrl', 'Alt', '→']::text[], array['Control', 'Alt', 'ArrowRight']::text[], true, 'Slides cleanly across GNOME/Ubuntu virtual workspaces.', 'Intermediate', 'new-workspace', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 16)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-toggle-hidden', 'linux', 'Files & Folders', 'Show or hide dotfiles', array['Ctrl', 'H']::text[], array['Control', 'h']::text[], true, 'Reveals hidden Linux config files starting with ''.'' inside Files.', 'Intermediate', 'toggle-hidden', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 17)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-new-folder', 'linux', 'Files & Folders', 'Create new folder in Files', array['Ctrl', 'Shift', 'N']::text[], array['Control', 'Shift', 'n']::text[], true, 'Creates a new directory inside the active Files view.', 'Beginner', 'new-folder', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 18)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-rename', 'linux', 'Files & Folders', 'Rename selected file or folder', array['F2']::text[], array['F2']::text[], false, 'Renames the highlighted file directly in Files (Nautilus).', 'Beginner', 'rename-file', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 19)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-file-location', 'linux', 'Files & Folders', 'Edit exact path in Files', array['Ctrl', 'L']::text[], array['Control', 'l']::text[], true, 'Turns breadcrumbs into an editable absolute path bar.', 'Intermediate', 'file-manager', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 20)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-word-left', 'linux', 'Text & Editing', 'Jump cursor one word left', array['Ctrl', '←']::text[], array['Control', 'ArrowLeft']::text[], false, 'Moves cursor word-by-word quickly across lines.', 'Intermediate', 'word-left', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 21)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-paste-plain', 'linux', 'Text & Editing', 'Paste plain text', array['Ctrl', 'Shift', 'V']::text[], array['Control', 'Shift', 'v']::text[], false, 'Pastes unformatted text in editors and pastes inside Terminal!', 'Intermediate', 'paste-plain', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 22)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-new-tab', 'linux', 'Browser & Tabs', 'Open a new browser tab', array['Ctrl', 'T']::text[], array['Control', 't']::text[], true, 'Opens a fresh tab in Firefox, Chrome, or Files.', 'Beginner', 'new-tab', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 23)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-close-tab', 'linux', 'Browser & Tabs', 'Close active tab', array['Ctrl', 'W']::text[], array['Control', 'w']::text[], true, 'Closes the currently active tab.', 'Beginner', 'close-tab', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 24)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-reopen-tab', 'linux', 'Browser & Tabs', 'Reopen last closed tab', array['Ctrl', 'Shift', 'T']::text[], array['Control', 'Shift', 't']::text[], true, 'Brings back tabs you closed by mistake.', 'Beginner', 'reopen-tab', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 25)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-address-bar', 'linux', 'Browser & Tabs', 'Focus browser address bar', array['Ctrl', 'L']::text[], array['Control', 'l']::text[], true, 'Highlights the URL bar in browsers.', 'Beginner', 'address-bar', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 26)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-screenshot-ui', 'linux', 'Screenshots & Media', 'Open Screenshot & Recording tool', array['Print']::text[], array['PrintScreen']::text[], true, 'Launches GNOME''s built-in selection, window, and screen recorder overlay.', 'Beginner', 'screenshot-area', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 27)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-lock', 'linux', 'System & Accessibility', 'Lock screen immediately', array['Super', 'L']::text[], array['Meta', 'l']::text[], true, 'Locks your Linux desktop session when stepping away.', 'Beginner', 'lock-screen', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 28)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-run-command', 'linux', 'System & Accessibility', 'Open Run Command dialog', array['Alt', 'F2']::text[], array['Alt', 'F2']::text[], true, 'Lets you launch commands or restart GNOME Shell on X11.', 'Advanced', 'open-launcher', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 29)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-open-terminal', 'linux', 'Terminal & Power User', 'Open Terminal', array['Ctrl', 'Alt', 'T']::text[], array['Control', 'Alt', 't']::text[], true, 'Launches a fresh bash/zsh Terminal window immediately on Ubuntu & GNOME.', 'Intermediate', 'force-quit', 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 30)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-terminal-copy', 'linux', 'Terminal & Power User', 'Copy inside Terminal', array['Ctrl', 'Shift', 'C']::text[], array['Control', 'Shift', 'c']::text[], false, 'Copies selected Terminal output (plain Ctrl+C sends SIGINT to stop a running command!).', 'Advanced', null, 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 31)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;

insert into public.shortcuts (slug, os, category, action, keys, key_codes, browser_reserved, description, difficulty, equivalent_group, source_title, source_url, sort_order)
values ('linux-reverse-search', 'linux', 'Terminal & Power User', 'Fuzzy-search Terminal history', array['Ctrl', 'R']::text[], array['Control', 'r']::text[], true, 'Searches commands you ran previously — press Enter to rerun!', 'Advanced', null, 'Useful keyboard shortcuts — GNOME / Ubuntu Desktop Help', 'https://help.gnome.org/users/gnome-help/stable/keyboard-shortcuts-set.html', 32)
on conflict (slug) do update set
  os = excluded.os, category = excluded.category, action = excluded.action,
  keys = excluded.keys, key_codes = excluded.key_codes, browser_reserved = excluded.browser_reserved,
  description = excluded.description, difficulty = excluded.difficulty,
  equivalent_group = excluded.equivalent_group, source_title = excluded.source_title,
  source_url = excluded.source_url, sort_order = excluded.sort_order;
