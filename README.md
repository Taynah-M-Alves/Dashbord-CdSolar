# ☀️ CD Solar · Gestão de Orçamentos

Painel web da equipe comercial da **CD Solar Distribuidora**. Mostra, quase em tempo real, quantos orçamentos cada consultor fez, quantos viraram venda e onde as propostas estão paradas no funil.

Feito em **React 19 + Vite**, com gráficos em SVG desenhados com escalas do **d3**. Não tem servidor próprio: o painel lê os dados direto de uma planilha Google e roda inteiro no navegador.

![Visão geral do painel](docs/telas/1-visao-geral.png)

> As telas deste README usam a cópia local de reserva dos dados, com **nomes de consultores fictícios**.

---

## Sumário

- [Visão geral](#visão-geral)
- [Páginas do painel](#páginas-do-painel)
- [Filtros, sincronização e impressão](#filtros-sincronização-e-impressão)
- [Modo TV](#modo-tv)
- [De onde vêm os dados](#de-onde-vêm-os-dados)
- [Como os indicadores são calculados](#como-os-indicadores-são-calculados)
- [Como rodar](#como-rodar)
- [Variáveis de ambiente (.env)](#variáveis-de-ambiente-env)
- [Publicar](#publicar)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Dados e LGPD](#dados-e-lgpd)
- [Problemas comuns](#problemas-comuns)

---

## Visão geral

| | |
|---|---|
| **Para quem** | Gestão comercial e consultores da CD Solar |
| **O que mostra** | Orçamentos criados, conversão em venda, produtividade por consultor, funil e pontos de atenção |
| **Fonte** | Planilha Google de **leitura**, alimentada todos os dias pelo pipeline (API do CRM → Apps Script → Airflow) |
| **Atualização** | Recarrega a planilha a cada 5 minutos e no botão **Sincronizar** |
| **Tecnologia** | React 19, Vite 8, d3 7 · sem back-end |

No topo, o painel mostra o período analisado, os dias úteis e um resumo em uma frase: quantos orçamentos foram feitos, quantos viraram venda, a taxa de conversão, quanto teve desfecho registrado e quantos seguem em aberto.

---

## Páginas do painel

O painel tem 4 páginas, em abas. Cada aba tem um link próprio (`#visao-geral`, `#ranking`, `#funil`, `#perfil`), então dá para mandar o link direto de uma página.

### 1. Visão Geral e Produtividade

O retrato do período.

- **Cartões:** média de orçamentos por dia útil, taxa de conversão, total de orçamentos e ticket médio orçado.
- **Orçamentos por status:** barras com quantos orçamentos estão em cada etapa (pendente, emitida, em negociação, ganha, perdida etc.).
- **Evolução de produtividade diária:** linha com os orçamentos criados em cada dia do mês. Cada dia soma todos os meses do filtro (dia 1 = 01/01 + 01/02 + …). A linha tracejada é a média.
- **Média por dia útil, por consultor:** barras horizontais com o ritmo de cada consultor.

A tela desta página é a imagem do topo do README.

### 2. Ranking

Quatro rankings lado a lado, com posição e barra proporcional:

| Ranking | O que mede |
|---|---|
| Quantidade de orçamentos | Total criado no período |
| Média por dia útil | Total ÷ dias úteis |
| Maior taxa de conversão | Ganhas ÷ total (mostra também quantas ganhas) |
| % de propostas movimentadas | (Ganhas + perdidas) ÷ total, com quantas seguem em aberto |

![Página 2: Ranking](docs/telas/2-ranking.png)

### 3. Funil e Gargalos

Onde o dinheiro está e onde as propostas param.

- **Evolução e conversão mensal:** colunas de valor orçado e valor ganho por mês, com a linha da taxa de conversão no eixo da direita.
- **Resumo mensal:** tabela com orçamentos, ganhas, valor orçado, valor ganho e conversão de cada mês.
- **Status por consultor:** emitidas, pendentes, ganhas e perdidas de cada um. Muitos pendentes ou emitidos sem desfecho indicam negociação sem atualização no CRM.

![Página 3: Funil e Gargalos](docs/telas/3-funil.png)

### 4. Perfil Consultor

A visão individual. Escolha o consultor na lista (o padrão é quem mais orçou no período).

- **Cartões:** total de orçamentos, taxa de conversão, ticket médio ganho e propostas em aberto.
- **Orçamentos por status** do consultor.
- **Consultor × média da equipe:** comparação lado a lado da conversão, da produtividade e da movimentação no CRM.

![Página 4: Perfil Consultor](docs/telas/4-perfil.png)

---

## Filtros, sincronização e impressão

- **Filtros:** Ano, Mês e intervalo de datas (**De** / **Até**). Todos os indicadores, gráficos, rankings e o Modo TV respeitam os filtros. **Limpar filtros** volta para o período completo.
- **Dias úteis:** segunda a sexta, dentro do período filtrado.
- **Sincronizar:** o botão no canto superior lê a planilha na hora. Ao lado aparece a hora da última leitura que deu certo. Se a planilha falhar, o painel mantém os dados que já estavam na tela e avisa.
- **Recarga automática:** a cada 5 minutos (ajustável no `.env`), só enquanto a aba do navegador está visível.
- **Rodapé:** mostra a fonte usada, o número de orçamentos e o intervalo de datas carregado.
- **Impressão / PDF:** ao imprimir (Ctrl+P), as 4 páginas saem em sequência, uma por folha.
- **Como os indicadores são calculados:** seção expansível no fim da página, com as fórmulas.

---

## Modo TV

Botão **Modo TV** ao lado das abas. Abre em tela cheia um "Ranking Show" para a TV da sala comercial, com os rankings em rotação:

1. **Quem mais orçou**
2. **Orçamentos por dia útil**
3. **Taxa de conversão** (só entra quem tem pelo menos 20 orçamentos no período)
4. **Movimentação no CRM** (mesmo mínimo de 20)
5. **Quem precisa atualizar o CRM**: ponto de atenção, com os orçamentos em aberto

![Modo TV](docs/telas/5-modo-tv.png)

| Controle | Ação |
|---|---|
| Lista **Ranking** | Vai direto para um ranking |
| Lista **Troca a cada** | 10 s, 15 s, 30 s ou 1 min |
| `←` / `→` | Ranking anterior / próximo |
| `Espaço` | Pausa ou continua a rotação |
| `Esc` | Sai do Modo TV |

O link `#tv` abre o painel direto no Modo TV. O mínimo de orçamentos dos rankings de taxa fica em `TV_MIN`, no `src/config.js`.

---

## De onde vêm os dados

```
 API do CRM
     │  (Apps Script, seg. a sáb. às 7h e 12h)
     ▼
 Sheet de EXTRAÇÃO ── abas Orcamentos_API, Integradores, Logs        (privado)
     │  (Airflow, seg. a sáb. às 8h15 e 13h15)
     ▼
 Sheet de LEITURA ─── aba Orçamentos + Log_Sincronizacao + Atualizacao
     │  (o painel lê ao vivo, a cada 5 min)
     ▼
 Painel React
```

### 1. Apps Script → Sheet de extração

Um Apps Script dentro do Sheet de extração chama a API do CRM e grava todos os orçamentos na aba `Orcamentos_API` e os integradores na aba `Integradores` (com o consultor de cada um). O **consultor responsável** de cada orçamento é definido assim:

| Situação | Consultor |
|---|---|
| Orçamento da própria CD Solar | O vendedor que fez a proposta |
| Integrador com consultor cadastrado | O consultor do integrador |
| Integrador **sem** consultor | O *seller* da proposta, e a linha fica com **fundo amarelo** para conferência |

### 2. Airflow → Sheet de leitura

O pipeline Airflow (pasta `Pipeline_CD_Solar`) lê a extração, valida, trata e **sincroniza** a aba `Orçamentos` do Sheet de leitura. A aba de leitura é a base oficial (até 02/12/2026 veio da exportação do CRM, com os responsáveis já tratados) e **nunca é reescrita inteira**. Para cada orçamento, pelo código:

| Situação | O que acontece |
|---|---|
| Já existe e nada mudou | Fica como está |
| Já existe e mudou **status, valor, cliente ou nome** | Atualiza só esses campos e registra no log |
| Não existe | É inserido no topo, já com o consultor tratado |
| Existe na leitura mas não veio na extração | Fica como está |

- O **responsável pelo orçamento nunca é alterado** em orçamentos que já existem.
- Dado vazio na extração não apaga o que já está na leitura.
- Cada alteração vira uma linha na aba **`Log_Sincronizacao`**: data/hora, código, tipo (ATUALIZADO ou INSERIDO), campo, valor anterior e valor novo.
- A aba **`Atualizacao`** guarda a hora e o resumo da última sincronização.
- As colunas de **telefone e CPF/CNPJ** do cliente são apagadas automaticamente se aparecerem.

### 3. Painel

O painel lê a aba `Orçamentos` pelo endpoint público do Google (`gviz`, em CSV) e converte o layout do CRM nas colunas que usa (`src/lib/dados.js`):

| Coluna da planilha | Uso no painel |
|---|---|
| Código | Identificador do orçamento |
| Data criação / Data última modificação | Datas (convertidas para AAAA-MM-DD) |
| Responsável pelo Orçamento | Consultor |
| Status, Valor, Potência | Indicadores |
| Fase, Tipo dimensionamento, Frete | Detalhes |
| Integrador Cidade | Cidade |
| Cliente | Vira um **código anônimo** (hash); o nome não fica no painel |

Se a planilha não responder, o painel usa a cópia local `public/dados/orcamentos.csv` e avisa no topo.

---

## Como os indicadores são calculados

| Indicador | Fórmula |
|---|---|
| Taxa de conversão | Propostas ganhas ÷ total de orçamentos |
| Média de orçamentos por dia | Total ÷ dias úteis do período (seg. a sex.) |
| Ticket médio orçado | Valor orçado ÷ total de orçamentos |
| Ticket médio ganho | Valor ganho ÷ propostas ganhas |
| % propostas movimentadas | (Ganhas + perdidas) ÷ total |
| Em aberto | Pendente, proposta emitida, em negociação, fechamento ou análise de crédito |
| Média da equipe (Perfil) | Conversão de todos os orçamentos do período; produtividade por consultor ativo |

"Proposta ganha" é só o status do CRM na planilha. Vendas não são cruzadas com orçamentos.

---

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) **20.19 ou mais novo** (recomendado: a versão LTS).

```bash
cd react
npm install                 # só na primeira vez
copy .env.example .env      # só na primeira vez (Linux/Mac: cp .env.example .env)
npm run dev                 # abre http://localhost:5173
```

Preencha o `.env` (veja abaixo) antes do `npm run dev`. O Vite só lê o `.env` ao iniciar: depois de mudar algo nele, pare (Ctrl+C) e rode de novo.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Gera a versão de produção na pasta `dist/` |
| `npm run preview` | Abre localmente o conteúdo de `dist/` para conferir |

---

## Variáveis de ambiente (.env)

O `.env` fica fora do git (`.gitignore`). O modelo, sem valores, é o `.env.example`.

| Variável | Obrigatória | Exemplo | Descrição |
|---|---|---|---|
| `VITE_SHEET_ID` | Sim\* | `1AbC...xYz` | ID do Sheet de leitura: trecho da URL entre `/d/` e `/edit` |
| `VITE_SHEET_ABA` | Não | `Orçamentos` | Nome da aba lida (padrão `Orçamentos`) |
| `VITE_SHEET_GID` | Não | `0` | Número da aba (depois de `#gid=` na URL). Se preenchido, tem prioridade sobre o nome |
| `VITE_SHEET_FORMATO` | Não | `crm` | `crm` (layout da exportação do CRM) ou `painel` |
| `VITE_REFRESH_MINUTES` | Não | `5` | Minutos entre as recargas automáticas |

\* Sem `VITE_SHEET_ID`, o painel funciona só com o CSV local de reserva.

> ⚠️ O Vite embute as variáveis `VITE_` no JavaScript do build. Quem abrir o painel consegue ver o ID da planilha. O `.env` serve para tirar o ID do código e do git, não para escondê-lo do navegador. **Nunca coloque senhas ou chaves de API aqui.**

---

## Publicar

```bash
npm run build
```

Envie o conteúdo de `dist/` para qualquer hospedagem estática. O build usa caminhos relativos (`base: './'`), então funciona em qualquer pasta.

**Vercel**
1. Importe o repositório na Vercel.
2. Framework: **Vite**. Build command: `npm run build`. Output: `dist`. Se o repositório tiver outras pastas, aponte o *Root Directory* para `react`.
3. Em **Settings → Environment Variables**, cadastre as mesmas variáveis do `.env`.
4. A cada push, a Vercel gera uma nova versão.

**Outras opções:** Netlify (mesmas configurações), GitHub Pages ou o servidor da empresa (basta copiar a pasta `dist/`).

Mudou o `.env` ou as variáveis da hospedagem? Gere um build novo: os valores são gravados no build.

---

## Estrutura do projeto

```
react/
├── .env.example            modelo das variáveis (sem valores)
├── docs/telas/             imagens das telas usadas neste README
├── index.html
├── vite.config.js
├── public/
│   ├── assets/logo.png
│   └── dados/orcamentos.csv    cópia de reserva
└── src/
    ├── main.jsx
    ├── App.jsx                 cabeçalho, abas, páginas e cartões
    ├── config.js               fonte de dados (lê o .env), recarga e TV_MIN
    ├── styles.css              cores e layout
    ├── components/
    │   ├── Charts.jsx          barras, linha diária, colunas mensais, comparativo
    │   ├── Filtros.jsx         Ano, Mês, De/Até e Limpar filtros
    │   ├── ModoTV.jsx          rankings em rotação, tela cheia e atalhos
    │   └── Tabela.jsx          tabelas e rankings
    └── lib/
        ├── dados.js            leitura da planilha, conversão do CRM, recarga
        ├── calc.js             indicadores, dias úteis, perfil
        └── format.js           número, moeda, data e cores dos status
```

| Quero mudar… | Arquivo |
|---|---|
| Planilha, aba, formato, tempo de recarga | `.env` |
| Mínimo de orçamentos dos rankings de taxa no Modo TV | `src/config.js` (`TV_MIN`) |
| Regras dos indicadores (o que é "em aberto", dias úteis…) | `src/lib/calc.js` |
| Leitura da planilha e conversão das colunas | `src/lib/dados.js` |
| Formatos e cores dos status | `src/lib/format.js` |
| Páginas, cartões e textos | `src/App.jsx` |
| Gráficos | `src/components/Charts.jsx` |
| Cores e layout | `src/styles.css` |

---

## Dados e LGPD

- O painel **não guarda nem mostra** nome, telefone ou CPF/CNPJ de clientes: o cliente vira um código anônimo calculado no navegador.
- O Sheet de leitura não tem telefone nem CPF/CNPJ (o pipeline apaga essas colunas), mas ainda tem o **nome do cliente**. Como ele precisa estar compartilhado por link para o painel ler, trate o link da planilha como restrito.
- Publique o painel só em local com acesso restrito à equipe autorizada.
- O Sheet de extração e a chave da API do CRM ficam fora do painel.

---

## Problemas comuns

| Sintoma | Causa provável e solução |
|---|---|
| "Planilha indisponível: mostrando a cópia local" | A planilha não está compartilhada como *Qualquer pessoa com o link pode ver*, ou o `VITE_SHEET_ID` está errado |
| Mudei o `.env` e nada mudou | Pare o `npm run dev` e rode de novo (ou gere um build novo) |
| Faltam orçamentos recentes | O Airflow ainda não rodou ou falhou: veja a aba `Atualizacao` do Sheet de leitura e a interface do Airflow |
| Consultor errado num orçamento novo | Confira a aba `Integradores` do Sheet de extração; linhas amarelas na `Orcamentos_API` estão sem consultor do integrador |
| Datas trocadas (dia/mês) | A planilha precisa estar com localidade Brasil (Arquivo → Configurações) |
