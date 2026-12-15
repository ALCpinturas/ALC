-- "Orçamentos emitidos" no painel contava cada versão emitida como um orçamento.
--
-- Passa a contar cada orçamento uma vez, pela versão mais recente já emitida, como o
-- "por aceitar". Um orçamento cuja última versão foi emitida fora do período não conta
-- nesse período.

create or replace function metricas_periodo(p_inicio timestamptz, p_fim timestamptz)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resultado json;
begin
  if not tem_acesso_gestao() then
    raise exception 'Sem permissão.';
  end if;

  select json_build_object(
    'leads_total', (
      select count(*) from leads_unificadas where criado_em between p_inicio and p_fim
    ),
    'leads_por_origem', coalesce((
      select json_agg(t) from (
        select origem, count(*)::integer as total
        from leads_unificadas
        where criado_em between p_inicio and p_fim
        group by origem
      ) t
    ), '[]'::json),
    'leads_por_estado', coalesce((
      select json_agg(t) from (
        select estado, count(*)::integer as total
        from leads_unificadas
        where criado_em between p_inicio and p_fim
        group by estado
      ) t
    ), '[]'::json),
    'leads_por_mes', coalesce((
      select json_agg(t order by t.mes) from (
        select
          to_char(criado_em at time zone 'Europe/Lisbon', 'MM/YYYY') as mes,
          count(*)::integer as total
        from leads_unificadas
        where criado_em between p_inicio and p_fim
        group by 1
      ) t
    ), '[]'::json),
    'obras_por_estado', coalesce((
      select json_agg(t) from (
        select estado, count(*)::integer as total from obras group by estado
      ) t
    ), '[]'::json),
    'valor_adjudicado_cents', coalesce((
      select sum(valor_adjudicado_cents)::integer from obras
      where estado in ('adjudicada', 'em_curso', 'concluida')
        and criado_em between p_inicio and p_fim
    ), 0),
    -- Só a versão mais recente já emitida de cada orçamento: uma versão nova substitui a
    -- anterior em vez de se somar. Enquanto a nova está em rascunho, conta a que o cliente tem.
    'valor_por_aceitar_cents', coalesce((
      select sum(o.total_cents)::integer
      from orcamentos o
      where o.estado = 'enviado'
        and not exists (
          select 1 from orcamentos n
          where n.numero = o.numero
            and n.versao > o.versao
            and n.estado <> 'rascunho'
        )
    ), 0),
    -- Mesma regra do "por aceitar": cada orçamento conta uma vez, pela versão mais recente
    -- já emitida, e não uma vez por cada versão.
    'orcamentos_emitidos', (
      select count(*) from orcamentos o
      where o.data_emissao is not null
        and o.data_emissao between (p_inicio at time zone 'Europe/Lisbon')::date
                               and (p_fim at time zone 'Europe/Lisbon')::date
        and not exists (
          select 1 from orcamentos n
          where n.numero = o.numero
            and n.versao > o.versao
            and n.data_emissao is not null
        )
    ),
    'orcamentos_aceites', (
      select count(*) from orcamentos
      where estado = 'aceite' and atualizado_em between p_inicio and p_fim
    ),
    'mediana_horas_primeiro_contacto', (
      select percentile_cont(0.5) within group (
        order by extract(epoch from (primeiro_contacto_em - criado_em)) / 3600
      )
      from leads_unificadas
      where primeiro_contacto_em is not null and criado_em between p_inicio and p_fim
    )
  ) into v_resultado;

  return v_resultado;
end;
$$;
