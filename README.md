# AVALONE ELO — Supabase edition

Frontend configured for Supabase project:
- URL: https://meapkszxdnjsfcgzywzf.supabase.co
- Uses the publishable key in browser code (not a secret key).
- Shared data requires streamer sign-in. Create accounts via the login dialog.
- RLS policies from the earlier SQL allow authenticated users to manage rows.
- No demo data is inserted.

IMPORTANT:
1. In Supabase, enable Realtime for `players`, `guilds`, and `matches` if live updates do not arrive.
2. Current match flow writes the match and then updates both player records and rating history from the browser. For production integrity, move this into a Postgres RPC/transaction and add streamer roles/audit controls.
3. Overlay settings currently remain browser-local; this version does not yet sync OBS/PRISM overlay settings across devices.
4. Supabase Auth email confirmation may require checking email after sign-up.


## Диагностика
При JavaScript-ошибке или сбое загрузки ресурса на странице появится красная панель с подробностями. Скопируй текст ошибки или пришли скриншот этой панели.
