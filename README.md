# HUB de Eventos (RSTCOM)

Sistema de gestão de eventos, do briefing ao pós-evento, rodando fora do Claude:
página estática na **Vercel** + banco, login, arquivos e IA no **Supabase**.

## Estrutura

| Arquivo | O que é |
| --- | --- |
| `index.html` | O HUB (telas e regras de negócio) |
| `hub-supabase.js` | Ligação com o Supabase: banco, tempo real, login, arquivos, downloads e IA |
| `config.js` | Endereço do projeto Supabase e chave **pública** (publishable) |
| `vendor/` | Biblioteca do Supabase (versão fixa) |
| `sql/01_estrutura_banco.sql` | Tabelas, regras de acesso, tempo real e pasta de arquivos |
| `sql/02_atualizacao_parcial.sql` | Gravação parcial (junta só os campos alterados) |
| `supabase/functions/ia/index.ts` | Função de IA: chama a Anthropic com a chave guardada em segredo |

> Nunca coloque no repositório a chave `secret`/`service_role` do Supabase nem a chave da Anthropic.

## Colocar no ar

### 1. Supabase
1. **SQL Editor**: rode `sql/01_estrutura_banco.sql` e depois `sql/02_atualizacao_parcial.sql`.
2. **Authentication → Sign In / Providers**: desligue *Allow new users to sign up* (só entra quem for convidado).
3. **Authentication → URL Configuration**:
   - *Site URL*: `https://hubevent.com.br`
   - *Redirect URLs*: `https://hubevent.com.br/**`, `https://www.hubevent.com.br/**` e o endereço `*.vercel.app` do projeto.

### 2. Função de IA
1. **Edge Functions → Deploy a new function → Via Editor**, nome `ia`, cole `supabase/functions/ia/index.ts` e publique.
2. Nos detalhes da função, desligue *Verify JWT* (a própria função confere o login).
3. **Edge Functions → Secrets**: crie `ANTHROPIC_API_KEY` com a chave da Anthropic.

### 3. Vercel
1. **Add New → Project → Import** o repositório `HUVEvent`.
2. *Framework Preset*: **Other**. Sem comando de build. **Deploy**.
3. **Settings → Domains**: adicione `hubevent.com.br` e `www.hubevent.com.br` e crie, na Hostinger, os registros DNS que a Vercel mostrar.

### 4. Pessoas
Para cada pessoa (o `legacy_id` liga a pessoa ao histórico do HUB antigo):

```sql
insert into public.pre_cadastro (email, legacy_id, nome, is_admin)
values ('pessoa@rstcom.com.br', 'u_xxxxxxxx', 'Nome da Pessoa', false);
```

Depois: **Authentication → Users → Invite user** com o mesmo e-mail. A pessoa recebe o link, cria a senha e entra.

## Regras de acesso (aplicadas no banco)
- Só quem tem login vê dados.
- Carteira do Comercial (`carteiras/<pessoa>/...`): só a própria pessoa e o administrador.
- Configurações: só o administrador altera.
- Job (`eventos`): só o administrador apaga.
- Ninguém consegue se promover a administrador pelo HUB.
- Anexos: pasta privada `arquivos` (até 50 MB por arquivo); só quem enviou ou o administrador apaga.
