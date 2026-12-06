# BI CD Solar — Orçamentos (versão React)

Mesmo painel da pasta `site/`, refeito em **React + Vite**. Os indicadores, gráficos, abas, filtros,
Modo TV e a fonte de dados (planilha Google ao vivo, recarga a cada 5 minutos, CSV local de reserva)
são os mesmos. Não precisa mais de Python para rodar.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20.19 ou mais novo (recomendado: versão LTS).

```bash
cd react
npm install      # só na primeira vez
cp .env.example .env   # só na primeira vez; preencha VITE_SHEET_ID (no Windows: copy .env.example .env)
npm run dev      # abre http://localhost:5173 no navegador
```

Mudanças no `.env` só valem depois de parar e rodar `npm run dev` de novo (ou um novo `npm run build`).

## Publicar

```bash
npm run build    # gera a pasta dist/
```

Envie o conteúdo de `dist/` para qualquer hospedagem estática (GitHub Pages, Netlify, Vercel,
servidor da empresa). Para testar o build localmente: `npm run preview`.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Planilha (id, aba, `gid`, formato) e tempo de recarga | `.env` (modelo em `.env.example`) |
| CSV de reserva e uso das variáveis | `src/config.js` |
| Mínimo de orçamentos para os rankings de taxa no Modo TV (`TV_MIN`) | `src/config.js` |
| Leitura da planilha e conversão do layout do CRM (cliente vira código anônimo) | `src/lib/dados.js` |
| Cálculo dos indicadores (conversão, dias úteis, ticket médio etc.) | `src/lib/calc.js` |
| Formatos de número, moeda, data e cores dos status | `src/lib/format.js` |
| Páginas, cards e tabelas | `src/App.jsx` |
| Gráficos (barras, linha semanal, colunas mensais, comparativo) | `src/components/Charts.jsx` |
| Filtros de Ano, Mês e datas | `src/components/Filtros.jsx` |
| Modo TV (rankings em rotação, tela cheia, atalhos) | `src/components/ModoTV.jsx` |
| Cores e layout | `src/styles.css` |
| Logo e CSV de reserva | `public/assets/logo.png`, `public/dados/orcamentos.csv` |

Os indicadores e as regras (status "em aberto", dias úteis de segunda a sexta, mínimo de 20
orçamentos no Modo TV) estão descritos no README da pasta principal.

## Dados e LGPD

O id da planilha fica no `.env`, fora do git. Ele não é secreto de verdade: o Vite embute as variáveis `VITE_` no JavaScript do build, e quem abrir o painel consegue ver. Não coloque senhas nem chaves de API no `.env` deste painel.

A planilha precisa estar compartilhada como "Qualquer pessoa com o link pode ver". Nome, telefone e
CPF/CNPJ de clientes não entram no painel: o cliente vira um código anônimo. Publique o build apenas
em local com acesso restrito à equipe autorizada.
