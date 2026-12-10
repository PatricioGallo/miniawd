-- ============================================================
-- Miniawd (hub de juegos): estadísticas de Sudokazo, Trucazo y Chinchón.
-- Solo lectura: crea un esquema privado `hub` con vistas que unifican
-- las partidas de los tres juegos y funciones RPC públicas que las resumen.
-- No modifica ninguna tabla de los juegos.
-- ============================================================

create schema if not exists hub;
revoke all on schema hub from public, anon, authenticated;

-- Jugadores reales (sin los bots del Trucazo)
create or replace function hub.is_bot(uid uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (select 1 from truco_bots b where b.user_id = uid);
$$;

-- Una fila por partida terminada de cualquier juego.
--   seconds: duración (sudoku: cronómetro; truco/chinchón: duración de la mesa,
--            o 10 minutos estimados en las partidas de chinchón sin mesa online)
create or replace view hub.games as
  select r.user_id, 'sudoku'::text as game, r.created_at as at,
         r.seconds::int as seconds, true as won, r.level as detail, 0 as points
  from public.results r
  union all
  select l.user_id, 'truco', l.created_at,
         least(greatest(extract(epoch from t.updated_at - t.created_at)::int, 60), 3600),
         l.delta > 0, null, l.delta
  from public.truco_rating_log l
  join public.truco_rooms t on t.id = l.room_id
  union all
  select c.user_id, 'chinchon', c.created_at,
         coalesce(least(greatest(extract(epoch from m.updated_at - m.created_at)::int, 60), 7200), 600),
         c.won, case when c.chinchon then 'chinchon' when c.abandoned then 'abandono' end, c.points
  from public.chinchon_results c
  left join public.chinchon_rooms m on m.id = c.room_id;

-- Tiempo de juego por usuario y día (Buenos Aires).
-- Truco: segundos jugando medidos por la app (incluye partidas contra la máquina).
create or replace view hub.play_time as
  select user_id, game, (at at time zone 'America/Argentina/Buenos_Aires')::date as day, sum(seconds)::bigint as seconds
  from hub.games where game <> 'truco'
  group by 1, 2, 3
  union all
  select user_id, 'truco', (created_at at time zone 'America/Argentina/Buenos_Aires')::date, sum(play_seconds)::bigint
  from public.truco_visits
  where user_id is not null and play_seconds > 0 and created_at > '2020-01-01'
  group by 1, 2, 3;

revoke all on all tables in schema hub from public, anon, authenticated;

-- ------------------------------------------------------------
-- ¿El usuario actual es administrador? (mismos admins que el Trucazo)
-- ------------------------------------------------------------
create or replace function public.hub_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from truco_admins where user_id = auth.uid());
$$;

-- ------------------------------------------------------------
-- Estadísticas del jugador que está logueado
-- ------------------------------------------------------------
create or replace function public.hub_my_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  tz text := 'America/Argentina/Buenos_Aires';
  res jsonb;
begin
  if me is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  with g as (select * from hub.games where user_id = me),
  pt as (select * from hub.play_time where user_id = me),
  days as (select distinct (at at time zone tz)::date d from g
           union select day from pt where seconds > 0),
  -- racha de días seguidos jugando (termina hoy o ayer)
  streak as (
    select count(*) n from (
      select d, d - (row_number() over (order by d))::int grp from days
    ) x
    where grp = (select d - (row_number() over (order by d))::int from days order by d desc limit 1)
      and (select max(d) from days) >= (now() at time zone tz)::date - 1
  )
  select jsonb_build_object(
    'profile', (select jsonb_build_object('username', p.username, 'first_name', p.first_name,
                  'last_name', p.last_name, 'avatar_url', p.avatar_url, 'created_at', p.created_at)
                from profiles p where p.id = me),
    'is_admin', hub_is_admin(),
    'totals', jsonb_build_object(
      'games', (select count(*) from g),
      'wins', (select count(*) filter (where won) from g),
      'seconds', (select coalesce(sum(seconds), 0) from pt),
      'active_days', (select count(*) from days),
      'streak_days', (select n from streak),
      'first_at', (select min(at) from g),
      'last_at', (select max(at) from g)
    ),
    'per_game', (
      select coalesce(jsonb_object_agg(game, x), '{}'::jsonb) from (
        select gm.game, jsonb_build_object(
          'games', (select count(*) from g where g.game = gm.game),
          'wins', (select count(*) from g where g.game = gm.game and won),
          'seconds', (select coalesce(sum(seconds), 0) from pt where pt.game = gm.game),
          'last_at', (select max(at) from g where g.game = gm.game)
        ) x
        from (values ('sudoku'), ('truco'), ('chinchon')) gm(game)
      ) s
    ),
    'sudoku', (
      select coalesce(jsonb_agg(jsonb_build_object('level', level, 'seconds', seconds, 'errors', errors,
               'hints_used', hints_used, 'created_at', created_at) order by created_at), '[]'::jsonb)
      from results where user_id = me
    ),
    'truco', jsonb_build_object(
      'rating', (select jsonb_build_object('points', points, 'games', games, 'wins', wins, 'streak', streak)
                 from truco_ratings where user_id = me),
      'position', (select 1 + count(*) from truco_ratings r
                   where r.points > coalesce((select points from truco_ratings where user_id = me), 0)
                     and not hub.is_bot(r.user_id)),
      'players', (select count(*) from truco_ratings r where not hub.is_bot(r.user_id) and r.games > 0),
      'log', (select coalesce(jsonb_agg(jsonb_build_object('at', created_at, 'delta', delta, 'points', points_after)
                order by created_at), '[]'::jsonb)
              from (select * from truco_rating_log where user_id = me order by created_at desc limit 300) l)
    ),
    'chinchon', (
      select jsonb_build_object(
        'played', count(*), 'wins', count(*) filter (where won),
        'chinchones', count(*) filter (where chinchon), 'abandoned', count(*) filter (where abandoned),
        'points', coalesce(sum(points), 0),
        'by_players', (select coalesce(jsonb_object_agg(players, n), '{}'::jsonb)
                       from (select players, count(*) n from chinchon_results where user_id = me group by 1) b),
        'position', (select pos from chinchon_ranking('global', 'all', 100000) r where r.user_id = me)
      ) from chinchon_results where user_id = me
    ),
    'by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', day, 'game', game, 'seconds', seconds, 'games', games)
               order by day), '[]'::jsonb)
      from (
        select coalesce(a.day, b.day) as day, coalesce(a.game, b.game) game,
               coalesce(b.seconds, 0) seconds, coalesce(a.games, 0) games
        from (select (at at time zone tz)::date as day, game, count(*) games from g group by 1, 2) a
        full join (select day, game, sum(seconds) seconds from pt group by 1, 2) b
          on a.day = b.day and a.game = b.game
      ) d
      where day > (now() at time zone tz)::date - 371
    ),
    'by_hour', (
      select coalesce(jsonb_agg(jsonb_build_object('dow', dow, 'hour', hour, 'n', n)), '[]'::jsonb)
      from (select extract(isodow from at at time zone tz)::int as dow,
                   extract(hour from at at time zone tz)::int as hour, count(*) n
            from g group by 1, 2) h
    )
  ) into res;
  return res;
end;
$$;

-- ------------------------------------------------------------
-- Panel de administración: todo el sitio, últimos p_days días
-- ------------------------------------------------------------
create or replace function public.hub_admin_stats(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  tz text := 'America/Argentina/Buenos_Aires';
  today date := (now() at time zone tz)::date;
  d0 date;
  since timestamptz;
  res jsonb;
begin
  if not hub_is_admin() then
    raise exception 'Solo para administradores';
  end if;
  p_days := least(greatest(coalesce(p_days, 30), 1), 3650);
  d0 := today - (p_days - 1);
  since := d0::timestamp at time zone tz;

  with humans as (
    select u.id, u.created_at,
           exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google') google,
           exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')
             or u.email like '%@jugadores.sudoku-pato.app' as password,
           u.last_sign_in_at
    from auth.users u
    where not hub.is_bot(u.id)
  ),
  g as (select x.*, (x.at at time zone tz)::date as day from hub.games x join humans h on h.id = x.user_id),
  pt as (select x.* from hub.play_time x join humans h on h.id = x.user_id),
  gp as (select * from g where day >= d0),
  ptp as (select * from pt where day >= d0),
  -- actividad (jugó o tuvo tiempo de juego) por usuario y día
  act as (select user_id, day, game from g union select user_id, day, game from pt where seconds > 0),
  played as (select user_id, array_agg(distinct game order by game) games from act group by 1)
  select jsonb_build_object(
    'days', p_days,
    'generated_at', now(),
    'users', jsonb_build_object(
      'total', (select count(*) from humans),
      'google', (select count(*) from humans where google),
      'password', (select count(*) from humans where password and not google),
      'both', (select count(*) from humans where password and google),
      'new_period', (select count(*) from humans where created_at >= since),
      'new_prev', (select count(*) from humans where created_at >= since - make_interval(days => p_days) and created_at < since),
      'never_played', (select count(*) from humans h where not exists (select 1 from act a where a.user_id = h.id)),
      'active_today', (select count(distinct user_id) from act where day = today),
      'active_7', (select count(distinct user_id) from act where day > today - 7),
      'active_30', (select count(distinct user_id) from act where day > today - 30),
      'active_period', (select count(distinct user_id) from act where day >= d0),
      'active_prev', (select count(distinct user_id) from act where day >= d0 - p_days and day < d0),
      'signed_in_7', (select count(*) from humans where last_sign_in_at > now() - interval '7 days')
    ),
    'totals', jsonb_build_object(
      'games', (select count(*) from g),
      'games_period', (select count(*) from gp),
      'games_prev', (select count(*) from g where day >= d0 - p_days and day < d0),
      'seconds', (select coalesce(sum(seconds), 0) from pt),
      'seconds_period', (select coalesce(sum(seconds), 0) from ptp),
      'seconds_prev', (select coalesce(sum(seconds), 0) from pt where day >= d0 - p_days and day < d0)
    ),
    'per_game', (
      select jsonb_object_agg(gm.game, jsonb_build_object(
        'players', (select count(distinct user_id) from act where act.game = gm.game),
        'players_period', (select count(distinct user_id) from act where act.game = gm.game and day >= d0),
        'games', (select count(*) from g where g.game = gm.game),
        'games_period', (select count(*) from gp where gp.game = gm.game),
        'wins_period', (select count(*) from gp where gp.game = gm.game and won),
        'seconds', (select coalesce(sum(seconds), 0) from pt where pt.game = gm.game),
        'seconds_period', (select coalesce(sum(seconds), 0) from ptp where ptp.game = gm.game),
        'avg_game_seconds', (select round(avg(seconds)) from gp where gp.game = gm.game),
        'active_7', (select count(distinct user_id) from act where act.game = gm.game and day > today - 7)
      ))
      from (values ('sudoku'), ('truco'), ('chinchon')) gm(game)
    ),
    -- series diarias del período, completas (días sin datos en 0)
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'day', d::date,
        'signups', (select count(*) from humans where (created_at at time zone tz)::date = d::date),
        'active', (select count(distinct user_id) from act where day = d::date),
        'games', (select jsonb_object_agg(gm, (select count(*) from g where day = d::date and game = gm))
                  from unnest(array['sudoku', 'truco', 'chinchon']) gm),
        'players', (select jsonb_object_agg(gm, (select count(distinct user_id) from act where day = d::date and game = gm))
                    from unnest(array['sudoku', 'truco', 'chinchon']) gm),
        'seconds', (select jsonb_object_agg(gm, (select coalesce(sum(seconds), 0) from pt where day = d::date and game = gm))
                    from unnest(array['sudoku', 'truco', 'chinchon']) gm)
      ) order by d)
      from generate_series(d0, today, interval '1 day') d
    ),
    -- crecimiento acumulado de usuarios desde el primero
    'growth', (
      select coalesce(jsonb_agg(jsonb_build_object('day', day, 'total', total) order by day), '[]'::jsonb)
      from (select day, sum(n) over (order by day) as total
            from (select (created_at at time zone tz)::date as day, count(*) n from humans group by 1) x) y
    ),
    -- en cuántos juegos jugó cada usuario
    'overlap', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select array_to_string(games, '+') k, count(*) n from played group by 1) o
    ),
    'heatmap', (
      select coalesce(jsonb_agg(jsonb_build_object('dow', dow, 'hour', hour, 'n', n)), '[]'::jsonb)
      from (select extract(isodow from at at time zone tz)::int as dow,
                   extract(hour from at at time zone tz)::int as hour, count(*) n
            from gp group by 1, 2) h
    ),
    -- cohortes semanales: de los que se registraron cada semana, cuántos jugaron en las semanas siguientes
    'cohorts', (
      select coalesce(jsonb_agg(jsonb_build_object('week', wk, 'size', size, 'retained', ret) order by wk), '[]'::jsonb)
      from (
        select wk, count(*) as size,
          (select jsonb_agg((
             select count(distinct a.user_id) from act a
             join humans h2 on h2.id = a.user_id
             where date_trunc('week', (h2.created_at at time zone tz))::date = c.wk
               and a.day >= c.wk + 7 * k and a.day < c.wk + 7 * (k + 1)
           ) order by k) from generate_series(0, 5) k
           where c.wk + 7 * k <= today) as ret
        from (select date_trunc('week', (created_at at time zone tz))::date wk from humans) c
        where wk > today - 7 * 9
        group by wk
      ) z
    ),
    'sudoku', jsonb_build_object(
      'levels', (
        select coalesce(jsonb_agg(jsonb_build_object('level', level, 'games', n, 'players', p,
                 'avg_seconds', avg_s, 'best_seconds', best, 'avg_errors', e, 'hints', hints) order by n desc), '[]'::jsonb)
        from (select r.level, count(*) n, count(distinct r.user_id) p, round(avg(r.seconds)) avg_s, min(r.seconds) best,
                     round(avg(r.errors), 2) e, round(avg(r.hints_used), 2) hints
              from results r join humans h on h.id = r.user_id
              where r.created_at >= since group by 1) s
      ),
      'clean_share', (select round(100.0 * count(*) filter (where errors = 0 and hints_used = 0) / greatest(count(*), 1))
                      from results r join humans h on h.id = r.user_id where r.created_at >= since)
    ),
    'truco', jsonb_build_object(
      'points', (select coalesce(jsonb_agg(points), '[]'::jsonb) from truco_ratings r
                 join humans h on h.id = r.user_id where r.games > 0),
      'rooms', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
                from (select status, count(*) n from truco_rooms
                      where created_at >= since and not coalesce((state->>'fake')::boolean, false) group by 1) s),
      'visits_period', (select count(*) from truco_visits where created_at >= since),
      'visitors_period', (select count(distinct coalesce(user_id::text, session_id)) from truco_visits where created_at >= since),
      'devices', (select coalesce(jsonb_object_agg(coalesce(device, 'otro'), n), '{}'::jsonb)
                  from (select device, count(*) n from truco_visits where created_at >= since group by 1) d),
      'installed_share', (select round(100.0 * count(*) filter (where installed) / greatest(count(*), 1))
                          from truco_visits where created_at >= since),
      'online_now', (select count(distinct coalesce(user_id::text, session_id)) from truco_visits
                     where last_seen_at > now() - interval '2 minutes'),
      'playing_now', (select count(distinct coalesce(user_id::text, session_id)) from truco_visits
                      where playing and last_seen_at > now() - interval '2 minutes')
    ),
    'chinchon', (
      select jsonb_build_object(
        'games', count(*), 'wins', count(*) filter (where won),
        'chinchones', count(*) filter (where chinchon), 'abandoned', count(*) filter (where abandoned),
        'by_players', (select coalesce(jsonb_object_agg(players, n), '{}'::jsonb)
                       from (select c2.players, count(*) n from chinchon_results c2 join humans h2 on h2.id = c2.user_id
                             where c2.created_at >= since group by 1) b)
      )
      from chinchon_results c join humans h on h.id = c.user_id where c.created_at >= since
    ),
    'top', (
      select coalesce(jsonb_object_agg(game, rows), '{}'::jsonb) from (
        select game, jsonb_agg(jsonb_build_object('username', username, 'avatar_url', avatar_url,
                 'games', games, 'wins', wins, 'seconds', seconds) order by seconds desc, games desc) as rows
        from (
          select x.game, p.username, p.avatar_url, x.games, x.wins, x.seconds,
                 row_number() over (partition by x.game order by x.seconds desc, x.games desc) rn
          from (
            select coalesce(a.user_id, b.user_id) user_id, coalesce(a.game, b.game) game,
                   coalesce(a.games, 0) games, coalesce(a.wins, 0) wins, coalesce(b.seconds, 0) seconds
            from (select user_id, game, count(*) games, count(*) filter (where won) wins from gp group by 1, 2) a
            full join (select user_id, game, sum(seconds) seconds from ptp group by 1, 2) b
              on a.user_id = b.user_id and a.game = b.game
          ) x join profiles p on p.id = x.user_id
        ) r where rn <= 10
        group by game
      ) t
    ),
    'recent_users', (
      select coalesce(jsonb_agg(x order by (x->>'created_at') desc), '[]'::jsonb) from (
        select jsonb_build_object('username', p.username, 'first_name', p.first_name, 'avatar_url', p.avatar_url,
                 'created_at', h.created_at, 'google', h.google,
                 'games', coalesce((select games from played where user_id = h.id), '{}'),
                 'last_active', (select max(day) from act where user_id = h.id)) x
        from humans h join profiles p on p.id = h.id
        order by h.created_at desc limit 25
      ) r
    )
  ) into res;
  return res;
end;
$$;

revoke all on function public.hub_my_stats() from public, anon;
revoke all on function public.hub_admin_stats(int) from public, anon;
revoke all on function public.hub_is_admin() from public, anon;
grant execute on function public.hub_my_stats() to authenticated;
grant execute on function public.hub_admin_stats(int) to authenticated;
grant execute on function public.hub_is_admin() to authenticated;
revoke all on function hub.is_bot(uuid) from public, anon, authenticated;
