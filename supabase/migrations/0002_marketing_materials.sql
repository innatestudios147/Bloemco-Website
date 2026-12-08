-- Marketing materials: a staff-only library of downloadable files (logos,
-- brochures, templates, etc.) linked from the site footer.
--
-- Design notes:
--   * Any approved staff member (editor or admin) can view and download
--     files, but only an admin can upload or remove them — this mirrors
--     "inekestemmet is the sole authoriser" being the only one who can
--     change what's in the shared library.
--   * Unlike blog media, this bucket is private (not public): every
--     download goes through a short-lived signed URL generated client-side
--     after Supabase confirms the visitor is signed-in staff, so a stray
--     link can't be used by someone outside the company.
--   * No edge function needed here — there's no HTML body to sanitize,
--     just file metadata, so direct RLS-gated table/storage access is
--     enough (same pattern already used for blog_categories).

-- ---------------------------------------------------------- marketing_materials

create table if not exists public.marketing_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  storage_path text not null,
  file_name text not null,
  file_size bigint not null default 0,
  mime_type text not null default '',
  uploaded_by uuid references auth.users (id) on delete set null,
  uploaded_by_name text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists marketing_materials_created_idx
  on public.marketing_materials (created_at desc);

alter table public.marketing_materials enable row level security;

drop policy if exists "staff can read marketing materials" on public.marketing_materials;
create policy "staff can read marketing materials"
  on public.marketing_materials for select
  to authenticated
  using (public.current_staff_role() in ('editor', 'admin'));

drop policy if exists "admin can add marketing materials" on public.marketing_materials;
create policy "admin can add marketing materials"
  on public.marketing_materials for insert
  to authenticated
  with check (public.current_staff_role() = 'admin');

drop policy if exists "admin can delete marketing materials" on public.marketing_materials;
create policy "admin can delete marketing materials"
  on public.marketing_materials for delete
  to authenticated
  using (public.current_staff_role() = 'admin');

-- ---------------------------------------------------------------- storage

insert into storage.buckets (id, name, public)
values ('marketing-materials', 'marketing-materials', false)
on conflict (id) do nothing;

drop policy if exists "staff can read marketing material files" on storage.objects;
create policy "staff can read marketing material files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'marketing-materials' and public.current_staff_role() in ('editor', 'admin'));

drop policy if exists "admin can upload marketing material files" on storage.objects;
create policy "admin can upload marketing material files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'marketing-materials' and public.current_staff_role() = 'admin');

drop policy if exists "admin can delete marketing material files" on storage.objects;
create policy "admin can delete marketing material files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'marketing-materials' and public.current_staff_role() = 'admin');
