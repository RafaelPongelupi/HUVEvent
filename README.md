# HUB de Eventos (RSTCOM)

Sistema de gestão de eventos, do briefing ao pós-evento, rodando fora do Claude:
página estática na **Vercel** + banco, login, arquivos e IA no **Supabase**.

## Estrutura

| Arquivo | O que é |
| --- | --- |
| `src/index.html` | Molde da página do HUB |
| `src/app.js` / `src/app.css` | O HUB (telas e regras de negócio) e os estilos |
| `src/hub-supabase.js` | Ligação com o Supabase: banco, tempo real, cópia local, login, arquivos, downloads e IA |
| `index.html`, `assets/` | **Gerados** pelo build a partir de `src/` — não edite à mão |
| `config.js` | Endereço do projeto Supabase e chave **pública** (publishable) |
| `vendor/` | Bibliotecas com versão fixa: Supabase, leitor de Excel (xlsx) e gerador de Excel (ExcelJS) |
| `fonts/` | Fontes do HUB (hospedadas no próprio site) |
| `convites.html` / `importar.html` | Páginas do administrador: links de convite; importação do pacote de migração ou de um backup do HUB |
| `sql/` | Scripts do banco (estrutura, gravação parcial, equipe, limpeza de atividades) |
| `supabase/functions/` | Funções de IA e de convite (as chaves ficam em segredo no Supabase) |
| `tools/build.mjs` | Gera `index.html` e `assets/` (compacta e dá nome novo a cada versão) |
| `tests/` | Testes automáticos com um Supabase simulado e dados fictícios |
| `.vercelignore` | Lista do que vai para o site; `sql/`, `src/`, `tests/` etc. ficam só no GitHub |

### Alterar o HUB

1. Edite os arquivos em `src/`.
2. Gere a versão publicada: `cd tools && npm install && node build.mjs`
3. Rode os testes: `pip install playwright && playwright install chromium`, depois
   `python3 tests/teste_geral.py`, `python3 tests/teste_acesso.py`, `python3 tests/teste_desempenho.py`, `python3 tests/teste_backup.py`, `python3 tests/teste_avisos.py`, `python3 tests/teste_equipe.py`, `python3 tests/teste_docs.py` e `node tests/teste_resumo.mjs`
4. Envie para o GitHub (`index.html` e `assets/` junto). A Vercel publica sozinha.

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

## Calculadora "Quanto custa seu evento" (`/custaseuevento`)

Página pública da BFrees que estima o custo de um evento e capta leads. É um arquivo único,
independente do HUB: não usa login nem as tabelas do HUB.

| Arquivo | O que é |
| --- | --- |
| `custaseuevento/index.html` | A calculadora completa (motor de cálculo, perguntas, resultado e Excel) |
| `custaseuevento/og.png` | Imagem de compartilhamento (WhatsApp, LinkedIn) |
| `sql/05_leads_calculadora.sql` | Tabela `leads_calculadora`: visitante só insere; só o admin lê |

Para ativar a captação: rode `sql/05_leads_calculadora.sql` no SQL Editor do Supabase.
Os leads aparecem em **Table Editor → leads_calculadora** (exportáveis em CSV).

Configurações no início do script de `custaseuevento/index.html` (`CONFIG`): `CHECKOUT_URL`
(link de pagamento de R$ 49,90, com retorno para `https://hubevent.com.br/custaseuevento?pago=1`),
`WHATSAPP` e `PRIVACY_URL`. Sem `CHECKOUT_URL`, o pagamento fica em modo de teste.

### Painel de leads (`/leads`)

`leads.html`: lista diária dos leads da calculadora, com contato por WhatsApp e e-mail, status
(novo, em contato, qualificado, proposta enviada, ganho, perdido), anotações e exportação em CSV.
Entra com o mesmo login do HUB; só administradores veem os leads (regra do banco).
Para ativar status e anotações, rode `sql/06_leads_acompanhamento.sql`.
A origem de cada lead (LinkedIn, WhatsApp, campanha) vem dos parâmetros UTM do link
ou do site de onde a pessoa chegou; rode `sql/07_leads_origem.sql` antes de publicar essa versão.
O botão **Virar oportunidade** cria a oportunidade no Comercial do HUB, na carteira do responsável
escolhido, com contato, valor de referência, respostas da calculadora e próximo passo.
Rode `sql/10_leads_oportunidade.sql` para o painel guardar a ligação e mostrar "Ver no HUB".

### Proteção contra spam (função `lead`)
Os leads entram só pela função `supabase/functions/lead`, que confere o captcha da Cloudflare
(Turnstile, widget "Calculadora") e limita envios: 5 leads por visitante por hora e 10 por e-mail por dia.
1. Rode `sql/08_leads_protecao.sql`.
2. **Edge Functions → Secrets**: crie `TURNSTILE_SECRET` com a Secret Key do widget.
3. **Edge Functions → Deploy a new function → Via Editor**, nome `lead`, cole `supabase/functions/lead/index.ts`,
   publique e desligue *Verify JWT*.
4. Publique a calculadora (a Site Key pública está no `CONFIG` de `custaseuevento/index.html`).
5. Teste um cálculo e, só então, rode `sql/09_leads_fechar_insercao.sql`: visitantes deixam de gravar direto na tabela.

## Regras de acesso (aplicadas no banco)
- Só quem tem login vê dados.
- Carteira do Comercial (`carteiras/<pessoa>/...`): só a própria pessoa e o administrador.
- Configurações: só o administrador altera.
- Job (`eventos`): só o administrador apaga.
- Ninguém consegue se promover a administrador pelo HUB.
- Anexos: pasta privada `arquivos` (até 50 MB por arquivo); só quem enviou ou o administrador apaga.

### Resumo com gráficos (/leads → aba Resumo)
Período (30 dias, 90 dias, 12 meses ou desde o início) e, sempre contando cada pessoa uma vez pelo cálculo mais recente:
- Indicadores: pessoas que calcularam, valor em jogo (soma da referência dos leads sem ganho ou perda), ticket médio, % que pediu proposta e ganhos.
- Leads por dia, semana ou mês, com tabela de apoio.
- Funil: calcularam → foram contatados → viraram oportunidade → ganhos.
- Origem (com quantos de prioridade alta) e formatos mais calculados com valor médio. Clicar numa origem ou formato abre a lista já filtrada.

### E-mails automáticos (Resend)
A função `lead` envia, quando a chave do Resend está configurada:
- para quem calculou: a faixa estimada, o resumo do evento e o botão do WhatsApp (no máximo um por dia por e-mail);
- para a equipe (`ALERTA_EMAIL`): aviso de lead de prioridade Alta ou Estratégica e de pedido de proposta, com link para o painel. Responder o aviso vai direto para o lead.

Segredos no Supabase (Edge Functions → Secrets): `RESEND_API_KEY`, `ALERTA_EMAIL` (e-mails separados por vírgula) e, se quiser outro remetente, `EMAIL_REMETENTE`. O domínio hubevent.com.br precisa estar verificado no Resend. Se o e-mail falhar, o lead é gravado normalmente e o erro aparece nos logs da função.

### Resumo diário por e-mail (central de avisos, fase 2)
A função `supabase/functions/resumo` manda, nos dias úteis às 8h, um e-mail curto só para quem tem algo
atrasado, para hoje ou aviso novo (tarefas, pagamentos sob sua responsabilidade e passos do próprio Comercial).
Cada pessoa liga/desliga no sino do HUB; o administrador tem os botões "Enviar um teste para mim" e "Quem receberia hoje?".
1. **Edge Functions → Deploy a new function → Via Editor**, nome `resumo`, cole `supabase/functions/resumo/index.ts`, desligue "Verify JWT".
2. **Edge Functions → Secrets**: `RESEND_API_KEY` (a mesma da função `lead`) e `RESUMO_SEGREDO` (texto longo qualquer).
3. No HUB, sino → "Enviar um teste para mim" para conferir o e-mail.
4. Rode `sql/13_permissao_resumo.sql` (libera a tabela docs para a função) e `sql/12_resumo_diario.sql` trocando `COLE_AQUI_O_MESMO_RESUMO_SEGREDO` pelo mesmo texto do passo 2.
Teste local: `node tests/teste_resumo.mjs`.

## Congelar / reativar / excluir login e logout de sexta
- Tela **Acessos e papéis** (administrador): coluna "Acesso" com Congelar, Reativar e Excluir login (excluir só depois de congelar, confirmando o nome). Se a pessoa tem oportunidades no Comercial, o HUB pergunta para quem transferir.
- Precisa de `sql/14_congelar_usuarios.sql` (coluna `perfis.ativo`, regras de leitura/gravação recusando quem está congelado) e da função `supabase/functions/usuario` publicada com o nome **usuario** e **Verify JWT desligado**.
- Logout semanal: toda sexta às 11h (Brasília) quem entrou antes disso volta para a tela de login; faixa de aviso a partir das 10h50. Regra no próprio HUB (`src/hub-supabase.js`), valendo a partir de 04/12/2026.
- Teste: `python3 tests/teste_usuarios.py`.

## Proposta em PDF e aceite eletrônico (BFrees)
- Orçamento → planilha → **📄 Proposta PDF** ou **🔗 Enviar para aceite**. Padrões (rodapé, validade, textos) em **Padrões da proposta** (administrador).
- O link (`/proposta?c=…`, página `proposta.html`) mostra uma cópia congelada (`propostas`); o cliente aceita ou pede ajustes sem login.
- Precisa de `sql/15_propostas_aceite.sql` e da função `supabase/functions/proposta` publicada com o nome **proposta** e **Verify JWT desligado** (usa RESEND_API_KEY e ALERTA_EMAIL já existentes).
- O aceite (`aceites`) só é gravado pela função: ninguém altera ou apaga pelo HUB. Guarda nome, cargo, e-mail, CPF, data, IP, código e a cópia exata aceita.
- Testes: `python3 tests/teste_aceite.py`, `python3 tests/teste_proposta.py`, `node tests/teste_proposta_funcao.mjs`.
