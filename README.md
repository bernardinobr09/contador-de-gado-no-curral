# Contador de gado no curral

Aplicativo de gestão de rebanho de corte, em português, que funciona sem internet depois de instalado no celular: contador de toque no curral, contagem por lote, pesagem, vacinas e carência, pastos, reprodução, estoque, tarefas, custos e simulador.

Os dados ficam só no aparelho. **Este repositório é público: não coloque aqui backup nem dados da fazenda.**

## Instalar no iPhone

1. Abra o endereço do app no Safari, com sinal.
2. Compartilhar > Adicionar à Tela de Início.
3. Abra pelo ícone e espere aparecer "Pronto para usar sem internet".

## Código

- `src/app.js`: o aplicativo. `src/head.html`: página e estilo.
- `src/base.js`: só na versão instalada; guarda os dados no aparelho (IndexedDB).
- `python3 build.py`: gera `dist/offline` (instalável) e `dist/claude` (página do Claude).
- `node tests/rebanho.js`, `tests/contador.js`, `tests/po.js`, `tests/offline.js`: testes no navegador, precisam do Playwright.
- A cada envio para `main`, o GitHub Actions publica `dist/offline` no GitHub Pages. Em Settings > Pages, a origem precisa ser "GitHub Actions".

Fontes Barlow e Barlow Condensed sob a licença em `src/assets/OFL.txt`.
