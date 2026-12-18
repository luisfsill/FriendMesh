-- Friend Mesh: cole tudo no SQL Editor do Supabase e clique em Run.
-- Pode rodar de novo sem problema.

-- "Excluir conta" no app: apaga o próprio usuário; todas as linhas dele caem junto (cascade). Os arquivos, o app apaga antes.
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
