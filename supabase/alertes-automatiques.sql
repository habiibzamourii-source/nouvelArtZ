-- À exécuter une fois, après avoir créé la fonction "alerter".
-- Chaque minute, envoie les notifications en attente. Sert surtout aux artisans gratuits,
-- prévenus 30 minutes après une urgence.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('artizpro-alertes', '* * * * *', $$
  select net.http_post(
    url := 'https://ucjhxdgrdzfmlvuzoocn.supabase.co/functions/v1/alerter',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjamh4ZGdyZHpmbWx2dXpvb2NuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2ODAxMTAsImV4cCI6MjEwNTI1NjExMH0.I2TUv1H00mT40q8emMqWHtGifLmMWz0OyXBEYyhw_Cg"}'::jsonb,
    body := '{}'::jsonb
  )
  where exists (select 1 from public.alertes where envoyee_le is null and envoyer_le <= now());
$$);
