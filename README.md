# Método PLENA — plataforma (SaaS) integrada à Hotmart e à Eduzz

Página de vendas + área da aluna pensada para 50+ + painel admin. Quando alguém compra na Hotmart ou na Eduzz, o acesso é liberado sozinho e a pessoa recebe um link no e-mail para entrar **sem senha**. Reembolso, chargeback ou cancelamento retiram o acesso sozinhos.

## Rodar no seu computador (teste)
1. Instale o **Node.js LTS** (versão 22.13 ou mais nova): https://nodejs.org
2. Dê dois cliques em **INICIAR.bat**. Na primeira vez ele instala o que precisa e abre o navegador em http://localhost:3000
3. Painel admin: http://localhost:3000/admin, com a senha do arquivo `.env` (`ADMIN_PASSWORD`).

> Sem o e-mail configurado, os links de acesso aparecem na janela preta do servidor e no painel (Alunas → abrir → “Gerar link de entrada”), com um botão para mandar pelo WhatsApp.

## O que tem para a aluna 50+
- Entrada sem senha (link no e-mail, válido por 7 dias; fica conectada no aparelho por 120 dias)
- Letra em 3 tamanhos, modo de alto contraste e botões grandes (mínimo 60px)
- Botão **🔊 Ouvir**: a aula é lida em voz alta em português
- Exercícios com **cronômetro falado** (“faltam dez segundos… 3, 2, 1… pode descansar”)
- Aviso de segurança em cada exercício de equilíbrio (apoio na parede/cadeira)
- Checklist de aulas com ✓, barra de progresso e “Continuar de onde parei”
- **Diário “Como estou hoje?”**: dor 0–10 com carinhas, disposição, equilíbrio, sono, com gráfico
- **Minha prática**: aulas favoritas em um só lugar (Módulo A, aula 5)
- **Mentoria**: semana atual das 8 semanas, o ritual do encontro e um botão para marcar pelo WhatsApp
- Menu fixo embaixo no celular, com ícone e nome

## Painel admin
- Visão geral: vendas por plataforma, alunas ativas e **quem está parada há 10+ dias** (para chamar no WhatsApp)
- Alunas: busca, liberar acesso manual (Pix direto, cortesia), gerar link e mandar por WhatsApp, ver o diário
- Conteúdo: editar módulos e aulas (vídeo do Drive/YouTube/Vimeo, texto, exercícios, tarefa, aula grátis)
- Hotmart e Eduzz: IDs dos produtos, links de checkout e passo a passo dos webhooks
- Histórico de vendas: cada notificação recebida e o que o sistema fez com ela

## Ligar na Hotmart
1. Hotmart → Ferramentas → **Webhook (API e notificações)** → Cadastrar.
2. URL: `https://SEU-DOMINIO/webhooks/hotmart` (versão **2.0.0**).
3. Eventos: Compra aprovada, Compra completa, Reembolsada, Chargeback, Cancelada, Cancelamento de assinatura.
4. Copie o **Hottok** (aba Autenticação) para `HOTMART_HOTTOK` no `.env`.
5. No admin, em “Hotmart e Eduzz”, coloque o **ID do produto** e o link do checkout.

## Ligar na Eduzz
1. Acesse https://integrations.eduzz.com/webhook/configs
2. Em “Chaves de acesso”, crie uma chave e coloque no `.env` como `EDUZZ_SECRET`.
3. Crie a configuração com a URL `https://SEU-DOMINIO/webhooks/eduzz` e os eventos `myeduzz.invoice_paid`, `invoice_refunded`, `invoice_chargeback` e `invoice_canceled`.
4. No admin, coloque o **ID do produto** da Eduzz e o link do checkout.

O produto **Mentoria** libera Curso + Mentoria. Enquanto nenhum ID estiver preenchido, qualquer venda libera o Curso (bom para o primeiro teste).

## Colocar no ar (internet)
A Hotmart e a Eduzz precisam de um endereço público com **https**. Serve qualquer serviço que rode Node.js com disco permanente (Render, Railway, uma VPS da Hostinger etc.):
- Comando de início: `npm start`
- Variáveis: as mesmas do `.env.example` (com `BASE_URL` = seu domínio)
- O banco fica em `data/plena.db`. Use um **disco persistente** e faça backup desse arquivo.

## E-mail
Preencha `SMTP_*` no `.env` (Brevo, Gmail com senha de app, e-mail da hospedagem...). Assunto e texto ficam em `src/access.js`.

## Antes de vender
- Ajuste preços e descrições em Admin → Hotmart e Eduzz (os textos atuais são exemplos)
- Coloque seu nome/CREFITO e WhatsApp em Admin → Ajustes
- Os vídeos do Drive precisam estar como “Qualquer pessoa com o link pode ver”
- Os módulos L, N e A têm o texto base; complete com o roteiro das suas gravações
