-- =====================================================================
-- STAGE 28b — photos sent to the Slack bot (Edge Function "slack-todo")
--
-- WHAT THIS DOES, in plain words:
--   * One storage bucket, card-photos, for photos sent with a Slack message.
--     The card keeps the link, like the photos people add on the site.
--   * Anyone who has a photo's link can open it (the site's own card photos on
--     imgbb work the same way). The names are random and can't be listed.
--   * Only the server puts files in: there are no upload rules for people.
--
-- SAFETY: adds one bucket. Changes and deletes nothing else.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-photos', 'card-photos', true, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
