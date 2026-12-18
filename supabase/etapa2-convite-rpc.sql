-- ============================================================
-- VISTRA · Etapa 2 · (OPCIONAL) validação pública de convite
-- Rode no SQL Editor do Supabase se quiser que a tela /convite
-- confirme na hora se um código existe / já foi usado / expirou.
-- Sem isto, a tela funciona igual, só que a confirmação é manual
-- (a tabela invite_codes continua visível só para admin).
-- A função devolve apenas um status, nunca os dados do convite.
-- ============================================================

create or replace function public.validate_invite_code(p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  invite public.invite_codes%rowtype;
begin
  select * into invite
  from public.invite_codes
  where upper(code) = upper(trim(p_code))
  limit 1;

  if not found then
    return 'not_found';
  end if;
  if invite.used_at is not null then
    return 'used';
  end if;
  if invite.expires_at is not null and invite.expires_at < now() then
    return 'expired';
  end if;
  return 'valid';
end;
$$;

revoke all on function public.validate_invite_code(text) from public;
grant execute on function public.validate_invite_code(text) to anon, authenticated;
