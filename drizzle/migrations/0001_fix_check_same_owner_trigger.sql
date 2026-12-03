CREATE OR REPLACE FUNCTION public.check_same_owner()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
begin
  if tg_table_name = 'memories' then
    if new.album_id is not null then
      if not exists (
        select 1
        from public.albums a
        where a.id = new.album_id
          and a.user_id = new.user_id
      ) then
        raise exception 'Álbum inválido';
      end if;
    end if;
  elsif tg_table_name = 'habit_logs' then
    if not exists (
      select 1
      from public.habits h
      where h.id = new.habit_id
        and h.user_id = new.user_id
    ) then
      raise exception 'Hábito inválido';
    end if;
  end if;
  return new;
end
$function$;