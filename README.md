# Página do Águas do Cerrado (anúncios)

https://aguasdocerrado.vitryaimoveis.com — página estática, sem compilação. Publica sozinha pelo GitHub Pages: pasta `docs/`, branch `main`.

- Pré-cadastro: `docs/pagina.js` envia para o CRM (`/api/public-landing-aguas`, código em `trajeto-crm/apps/api/src/landing-aguas/`).
- O botão abre o WhatsApp oficial (65) 94300-0040. A frase "pré-cadastro do Águas do Cerrado" é o que liga a conversa à IA.
- Condições citadas: conferir em `docs/index.html` quando a Ilha mudar preço ou regra.
- Teste: `node testes/pagina.mjs` (usa CRM simulado; não grava nem envia nada).
