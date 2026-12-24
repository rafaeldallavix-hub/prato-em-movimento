# Prato em Movimento no Cloudflare Workers

Esta versão usa um banco D1 novo para registrar refeições, passos e exercícios. O login é feito por código enviado por e-mail pelo Cloudflare Access.

## Publicação

1. Na conta Cloudflare destinada ao projeto, use a versão atual do Wrangler e autentique-se com `npx wrangler login`.
2. Crie o banco vazio com `npx wrangler d1 create prato-em-movimento-diario`. Preencha o campo `database_id` em `wrangler.jsonc` com o ID retornado.
3. Aplique o esquema com `npx wrangler d1 migrations apply prato-em-movimento-diario --remote`.
4. Publique com `npx wrangler deploy`.
5. No painel do Worker, abra **Access** e proteja a produção. Configure o método **One-time PIN** e uma política de acesso para os endereços autorizados.
6. Abra o endereço informado pelo Wrangler, autentique-se e teste o salvamento e a consulta de um dia no diário.

A API recebe a identidade verificada pelo Cloudflare Access. Sem ela, a API rejeita a solicitação. Os dados ficam no D1 e o acesso é limitado ao e-mail autenticado.
