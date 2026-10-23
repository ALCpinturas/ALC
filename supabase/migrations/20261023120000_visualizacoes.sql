-- Estatísticas de visualizações do site público.
-- Sem cookies, sem IP, sem query string: só caminho, domínio de origem, tipo de dispositivo
-- e um identificador aleatório de sessão (vive no separador do browser, não persiste).

create table public.visualizacoes (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  caminho text not null check (char_length(caminho) between 1 and 200),
  origem text check (origem is null or char_length(origem) <= 100),
  dispositivo text not null check (dispositivo in ('telemovel', 'tablet', 'computador')),
  sessao text not null check (char_length(sessao) between 8 and 64)
);

create index visualizacoes_criado_em_idx on public.visualizacoes (criado_em desc);

-- RLS ligado e sem políticas: ninguém lê nem escreve diretamente; só as funções abaixo.
alter table public.visualizacoes enable row level security;

create or replace function public.registar_visualizacao(
  p_caminho text,
  p_origem text,
  p_dispositivo text,
  p_sessao text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_caminho is null or left(p_caminho, 1) <> '/' or char_length(p_caminho) > 200 then
    return;
  end if;
  if p_caminho like '/admin%' then
    return;
  end if;
  if p_dispositivo not in ('telemovel', 'tablet', 'computador') then
    return;
  end if;
  if p_sessao is null or char_length(p_sessao) not between 8 and 64 then
    return;
  end if;

  insert into public.visualizacoes (caminho, origem, dispositivo, sessao)
  values (p_caminho, nullif(left(p_origem, 100), ''), p_dispositivo, p_sessao);
end;
$$;

revoke all on function public.registar_visualizacao(text, text, text, text) from public;
grant execute on function public.registar_visualizacao(text, text, text, text) to anon, authenticated;

create or replace function public.estatisticas_visitas(p_inicio timestamptz, p_fim timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  resultado jsonb;
begin
  if not exists (select 1 from public.perfis where id = auth.uid()) then
    raise exception 'Sem permissão.' using errcode = '42501';
  end if;

  with base as (
    select * from public.visualizacoes where criado_em between p_inicio and p_fim
  )
  select jsonb_build_object(
    'visualizacoes', (select count(*) from base),
    'sessoes', (select count(distinct sessao) from base),
    'por_dia', coalesce((
      select jsonb_agg(jsonb_build_object('dia', dia, 'total', total, 'sessoes', sessoes) order by dia)
      from (
        select to_char(criado_em at time zone 'Europe/Lisbon', 'YYYY-MM-DD') as dia,
               count(*) as total, count(distinct sessao) as sessoes
        from base group by 1
      ) d
    ), '[]'::jsonb),
    'paginas', coalesce((
      select jsonb_agg(jsonb_build_object('caminho', caminho, 'total', total) order by total desc)
      from (select caminho, count(*) as total from base group by 1 order by 2 desc limit 10) p
    ), '[]'::jsonb),
    'origens', coalesce((
      select jsonb_agg(jsonb_build_object('origem', origem, 'total', total) order by total desc)
      from (
        select coalesce(origem, 'direto') as origem, count(*) as total
        from base group by 1 order by 2 desc limit 10
      ) o
    ), '[]'::jsonb),
    'dispositivos', coalesce((
      select jsonb_agg(jsonb_build_object('dispositivo', dispositivo, 'total', total) order by total desc)
      from (select dispositivo, count(*) as total from base group by 1) v
    ), '[]'::jsonb)
  ) into resultado;

  return resultado;
end;
$$;

revoke all on function public.estatisticas_visitas(timestamptz, timestamptz) from public, anon;
grant execute on function public.estatisticas_visitas(timestamptz, timestamptz) to authenticated;
