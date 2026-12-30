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

## Maratona (séries e filmes)

App separado, na pasta `series/`, publicado em `/series/` no mesmo endereço. Acompanha séries e filmes: próximo episódio, estreias, notas, tempo assistido e backup. Os dados ficam só no aparelho.

- `series/dados.js`: banco local, catálogos. `series/app.js`: telas. `series/estilo.css`: visual.
- Catálogos: TVmaze (séries) e Wikidata (filmes) sem chave; TMDB em português com uma chave gratuita, digitada em Perfil e guardada só no aparelho. **Não coloque a chave no código.**
- `node tests/series.js`: teste no navegador, com catálogos simulados. Rode `python3 build.py` antes.

### Versão que roda dentro do Claude

Uma página do Claude não acessa sites de fora, então leva junto um catálogo de séries do TVmaze com cartazes. As listas ficam na conta da pessoa (`data/users/<id>`), e filmes são procurados pelo Claude.

1. `python3 series/catalogo.py PASTA 2200`: baixa o catálogo (demora; pode parar e retomar). Para atualizar, use uma pasta nova.
2. `python3 series/monta_claude.py PASTA SAIDA`: monta a página (precisa do Pillow).
3. `node tests/series_claude.js SAIDA`: teste com a conta simulada.
4. Publicar `SAIDA` na mesma página. **Nunca tire do catálogo séries que já estavam nele**: as marcações são ligadas ao número da série.
