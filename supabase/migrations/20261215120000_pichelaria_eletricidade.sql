-- Novas frentes de serviço: pichelaria e eletricidade.
--
-- Até aqui a ALC fazia só pintura, tetos falsos e divisórias, pavimentos e acabamentos, e a
-- base de dados recusava qualquer outro tipo de trabalho. Esta migração abre os tipos nos
-- pedidos de contacto e no portefólio, junta os dois trabalhos ao catálogo (calculadora e
-- linhas de orçamento) e cria os sítios das fotografias dos novos cartões de serviço.
--
-- Tem de correr ANTES de o site novo ir para produção: sem ela, um pedido de contacto com
-- "Pichelaria" ou "Eletricidade" é recusado pela restrição e o contacto perde-se.

-- 1. Tipos de intervenção (pedidos de contacto e portefólio) -------------------------
--
-- As restrições foram criadas sem nome explícito. Em vez de adivinhar o nome gerado, apaga-se
-- qualquer restrição CHECK da tabela que fale de tipo_intervencao e cria-se a nova com nome.

do $$
declare
  r record;
begin
  for r in
    select c.conrelid::regclass as tabela, c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in ('public.pedidos_contacto'::regclass, 'public.obras_publicas'::regclass)
      and pg_get_constraintdef(c.oid) like '%tipo_intervencao%'
  loop
    execute format('alter table %s drop constraint %I', r.tabela, r.conname);
  end loop;
end;
$$;

alter table pedidos_contacto
  add constraint pedidos_contacto_tipo_intervencao_check
    check (tipo_intervencao in (
      'pintura', 'pladur', 'pavimentos', 'acabamentos', 'pichelaria', 'eletricidade', 'remodelacao'
    ));

alter table obras_publicas
  add constraint obras_publicas_tipo_intervencao_check
    check (tipo_intervencao in (
      'pintura', 'pladur', 'pavimentos', 'acabamentos', 'pichelaria', 'eletricidade', 'remodelacao'
    ));

-- 2. Catálogo de tipos de trabalho ------------------------------------------------
--
-- Preço por m² de área da casa, porque é assim que a calculadora multiplica (área × preço)
-- e que o gerador de linhas mede (pavimento). São valores de referência provisórios, para
-- renovação completa da instalação: rever com os preços reais da ALC no backoffice
-- (Tipos de trabalho). A estimativa nunca é mostrada ao visitante.
-- Não substitui valores já existentes, para não pisar o que alguém tenha criado à mão.

insert into precos_unitarios (chave, descricao, unidade, preco_cents, capitulo, ordem, ativo)
values
  ('pichelaria', 'Pichelaria (canalização de água e esgotos)', 'm2', 3500, 'Pichelaria', 100, true),
  ('eletricidade', 'Eletricidade (instalação elétrica)', 'm2', 4000, 'Eletricidade', 110, true)
on conflict (chave) do nothing;

-- 3. Fotografias dos novos cartões de serviço -----------------------------------

do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid = 'public.imagens_site'::regclass
      and pg_get_constraintdef(c.oid) like '%chave%'
  loop
    execute format('alter table imagens_site drop constraint %I', r.conname);
  end loop;
end;
$$;

alter table imagens_site
  add constraint imagens_site_chave_check
    check (chave in (
      'hero',
      'sobre',
      'servico_pintura',
      'servico_pladur',
      'servico_pavimentos',
      'servico_acabamentos',
      'servico_pichelaria',
      'servico_eletricidade'
    ));

insert into imagens_site (chave, url, texto_alternativo) values
  (
    'servico_pichelaria',
    '/site/servico-pichelaria.jpg',
    'Casa de banho em obra: canalização de água e esgotos à vista na parede e sanita suspensa instalada.'
  ),
  (
    'servico_eletricidade',
    '/site/servico-eletricidade.jpg',
    'Instalação elétrica em obra: quadro elétrico novo, tubos e cabos na parede e focos LED no teto.'
  )
on conflict (chave) do nothing;
