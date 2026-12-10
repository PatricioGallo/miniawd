-- ============================================================
-- Minia Web Designs: contacto y notificaciones
-- Mismo esquema que El Trucazo: el formulario guarda el mensaje en
-- la base (con o sin cuenta) y solo lo leen los administradores
-- (los mismos de truco_admins). Al llegar uno nuevo, la base llama a la
-- Edge Function "minia", que avisa a los celulares de los administradores.
-- No modifica ninguna tabla de los juegos.
-- ============================================================

-- ---------- mensajes de contacto ----------
create table if not exists public.hub_contact (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text not null,
  message text not null,
  status text not null default 'nuevo' check (status in ('nuevo', 'resuelto')),
  created_at timestamptz not null default now()
);
create index if not exists hub_contact_created on public.hub_contact (created_at desc);
alter table public.hub_contact enable row level security;

-- Solo los administradores la leen directo (lo usa el aviso en tiempo real)
drop policy if exists "admins ven los mensajes de minia" on public.hub_contact;
create policy "admins ven los mensajes de minia" on public.hub_contact for select to authenticated using (public.truco_is_admin());

-- Mandar un mensaje (con o sin cuenta), con las mismas reglas que el Truco
create or replace function public.hub_send_contact(p_first text, p_last text, p_email text, p_message text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  f text := btrim(coalesce(p_first, ''));
  l text := btrim(coalesce(p_last, ''));
  e text := lower(btrim(coalesce(p_email, '')));
  m text := btrim(coalesce(p_message, ''));
begin
  if f = '' or l = '' then raise exception 'Escribí tu nombre y tu apellido.'; end if;
  if length(f) > 40 or length(l) > 40 then raise exception 'Nombre y apellido: hasta 40 caracteres cada uno.'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 120 then raise exception 'Ese mail no parece válido.'; end if;
  if length(m) < 5 then raise exception 'Escribí tu mensaje.'; end if;
  if length(m) > 2000 then raise exception 'El mensaje puede tener hasta 2000 caracteres.'; end if;
  if (select count(*) from hub_contact where lower(email) = e and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Ya nos mandaste varios mensajes. Probá de nuevo en un rato.';
  end if;
  if (select count(*) from hub_contact where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Recibimos muchos mensajes. Probá de nuevo en un rato.';
  end if;
  insert into hub_contact (user_id, first_name, last_name, email, message) values (auth.uid(), f, l, e, m);
end;
$$;

-- Bandeja del administrador: los mensajes de Minia y los del Truco juntos
create or replace function public.hub_contact_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not truco_is_admin() then raise exception 'Solo para administradores'; end if;
  return coalesce((
    select jsonb_agg(x order by x.created_at desc)
    from (
      select 'minia' as source, c.id, c.user_id, c.first_name, c.last_name, c.email, c.message, c.status, c.created_at,
             p.username, p.avatar_url
      from hub_contact c left join profiles p on p.id = c.user_id
      union all
      select coalesce(t.game, 'truco'), t.id, t.user_id, t.first_name, t.last_name, t.email, t.message, t.status, t.created_at,
             p.username, p.avatar_url
      from truco_contact t left join profiles p on p.id = t.user_id
      order by created_at desc
      limit 500
    ) x
  ), '[]'::jsonb);
end;
$$;

-- Marcar como resuelto / volver a abrir, y borrar (de cualquiera de las dos bandejas)
create or replace function public.hub_contact_set_status(p_source text, p_id bigint, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not truco_is_admin() then raise exception 'Solo para administradores'; end if;
  if p_status not in ('nuevo', 'resuelto') then raise exception 'Estado inválido'; end if;
  if p_source = 'minia' then update hub_contact set status = p_status where id = p_id;
  else update truco_contact set status = p_status where id = p_id;
  end if;
end;
$$;

create or replace function public.hub_contact_delete(p_source text, p_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not truco_is_admin() then raise exception 'Solo para administradores'; end if;
  if p_source = 'minia' then delete from hub_contact where id = p_id;
  else delete from truco_contact where id = p_id;
  end if;
end;
$$;

-- ---------- notificaciones push (celulares y compus con la web app) ----------
-- Separadas de las del Truco: cada sitio avisa solo a quien lo activó ahí.
create table if not exists public.hub_push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.hub_push_subs enable row level security; -- sin políticas: solo la usa el servidor

-- Al llegar un mensaje nuevo, la base le pide a la función "minia" que avise a los administradores
create or replace function public.hub_contact_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform net.http_post(
      url := 'https://piuqvrtqooqppcurueid.supabase.co/functions/v1/minia',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer sb_publishable_pGTOCLWitz928WEb9lTfIQ_44rVgLTh',
        'apikey', 'sb_publishable_pGTOCLWitz928WEb9lTfIQ_44rVgLTh',
        'x-cron-key', (select value from public.truco_config where key = 'cron_key')
      ),
      body := jsonb_build_object('op', 'new_contact', 'id', new.id),
      timeout_milliseconds := 10000
    );
  exception when others then
    null; -- si falla el aviso, el mensaje igual queda guardado
  end;
  return new;
end;
$$;
drop trigger if exists hub_contact_notify on public.hub_contact;
create trigger hub_contact_notify after insert on public.hub_contact for each row execute function public.hub_contact_notify();

-- Aviso en tiempo real a la campanita de los administradores
do $$ begin
  alter publication supabase_realtime add table public.hub_contact;
exception when duplicate_object then null; end $$;

-- ---------- permisos ----------
revoke all on function public.hub_send_contact(text, text, text, text) from public;
revoke all on function public.hub_contact_list() from public, anon;
revoke all on function public.hub_contact_set_status(text, bigint, text) from public, anon;
revoke all on function public.hub_contact_delete(text, bigint) from public, anon;
revoke all on function public.hub_contact_notify() from public, anon, authenticated;
grant execute on function public.hub_send_contact(text, text, text, text) to anon, authenticated;
grant execute on function public.hub_contact_list() to authenticated;
grant execute on function public.hub_contact_set_status(text, bigint, text) to authenticated;
grant execute on function public.hub_contact_delete(text, bigint) to authenticated;
revoke all on public.hub_contact, public.hub_push_subs from anon;
revoke insert, update, delete on public.hub_contact from authenticated;
revoke all on public.hub_push_subs from authenticated;
