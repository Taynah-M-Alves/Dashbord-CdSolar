import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CONFIG } from "./config.js";
import { useOrcamentos } from "./lib/dados.js";
import { calcular } from "./lib/calc.js";
import { dBR, fBRL, fDec, fInt, mesNome, pct } from "./lib/format.js";
import Filtros from "./components/Filtros.jsx";
import Tabela from "./components/Tabela.jsx";
import ModoTV from "./components/ModoTV.jsx";
import {
  BarrasH,
  BarrasStatus,
  ColunasMensal,
  Comparativo,
  LinhaDia,
} from "./components/Charts.jsx";

const LOGO = import.meta.env.BASE_URL + "assets/logo.png";
const PAGINAS = [
  { id: "visao-geral", nome: "1. Visão Geral e Produtividade" },
  { id: "ranking", nome: "2. Ranking" },
  { id: "funil", nome: "3. Funil e Gargalos" },
  { id: "perfil", nome: "4. Perfil Consultor" },
];
const hashAtual = () => (location.hash || "").slice(1);
const setLink = (nome) => {
  try {
    history.replaceState(null, "", "#" + nome);
  } catch {
    /* ignore */
  }
};

const hora = (d) =>
  d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
function quando(d) {
  const hoje = new Date();
  if (d.toDateString() === hoje.toDateString()) return "hoje às " + hora(d);
  return (
    d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
    " às " +
    hora(d)
  );
}

// Botão "Sincronizar" e a hora da última sincronização com a planilha.
function Sincronizar({ dados }) {
  // atualiza o texto "hoje/ontem" quando vira o dia
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);
  let info,
    alerta = false;
  if (dados.sincronizando) info = "Sincronizando com a planilha…";
  else if (dados.status === "error") {
    info = "Não foi possível ler a planilha.";
    alerta = true;
  } else if (dados.status !== "ok") info = "Carregando…";
  else if (dados.reserva) {
    info = "Planilha indisponível: mostrando a cópia local.";
    alerta = true;
  } else if (dados.falhouEm) {
    info = `Falhou às ${hora(dados.falhouEm)}. Dados de ${quando(dados.sincronizadoEm)}.`;
    alerta = true;
  } else info = "Última sincronização: " + quando(dados.sincronizadoEm);
  return (
    <div className="cd-sync">
      <button
        className="cd-syncbtn"
        type="button"
        onClick={dados.sincronizar}
        disabled={dados.sincronizando}
        aria-label="Sincronizar com a planilha"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={dados.sincronizando ? "girando" : undefined}
        >
          <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
          <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M3 21v-5h5" />
        </svg>
        {dados.sincronizando ? "Sincronizando…" : "Sincronizar"}
      </button>
      <p
        className={alerta ? "cd-sync-info alerta" : "cd-sync-info"}
        role="status"
        aria-live="polite"
      >
        {info}
      </p>
    </div>
  );
}

function rodape(dados) {
  if (dados.status === "error")
    return "Não foi possível carregar os orçamentos: " + dados.message;
  if (dados.status !== "ok") return "Carregando orçamentos da planilha…";
  if (!dados.data.length)
    return "Fonte: " + dados.origem + ", nenhum orçamento encontrado.";
  const ds = dados.data.map((r) => r.data_criacao).sort();
  return `Fonte: ${dados.origem}, ${dados.data.length} orçamentos de ${dBR(ds[0])} a ${dBR(ds[ds.length - 1])}.`;
}

export default function App() {
  const dados = useOrcamentos(CONFIG.orcamentos);
  const [params, setParamsState] = useState(CONFIG.params);
  const setParams = useCallback(
    (novos) => setParamsState((p) => ({ ...p, ...novos })),
    [],
  );
  const [pagina, setPagina] = useState(() =>
    PAGINAS.some((p) => p.id === hashAtual()) ? hashAtual() : PAGINAS[0].id,
  );
  const [tv, setTv] = useState(() => hashAtual() === "tv");
  const [imprimindo, setImprimindo] = useState(false);
  const raiz = useRef(null);
  const telaCheia = useRef(false);

  const st = dados.status;
  const c = useMemo(
    () => (st === "ok" ? calcular(dados.data, params) : null),
    [st, dados.data, params],
  );

  // Valor de um indicador com o formato certo ('—' carregando, 'erro' se falhou).
  const valor = (obj) => (campo, fmt) =>
    st === "ok" && obj ? fmt(obj[campo]) : st === "error" ? "erro" : "—";
  const k = valor(c && c.kpis);
  const pf = valor(c && c.perfil);

  const abrirPagina = (id) => {
    setPagina(id);
    setLink(id);
  };

  const abrirTv = () => {
    setTv(true);
    setLink("tv");
    const el = raiz.current;
    if (el && el.requestFullscreen)
      el.requestFullscreen()
        .then(() => {
          telaCheia.current = true;
        })
        .catch(() => {});
  };
  const sairTv = useCallback(() => {
    setTv(false);
    if (telaCheia.current && document.fullscreenElement)
      document.exitFullscreen().catch(() => {});
    telaCheia.current = false;
    setLink(pagina);
  }, [pagina]);

  // Saiu da tela cheia (Esc do navegador): sai do Modo TV também.
  useEffect(() => {
    const fs = () => {
      if (!document.fullscreenElement && telaCheia.current) {
        telaCheia.current = false;
        sairTv();
      }
    };
    document.addEventListener("fullscreenchange", fs);
    return () => document.removeEventListener("fullscreenchange", fs);
  }, [sairTv]);

  // Na impressão, todas as páginas aparecem, uma por folha.
  useEffect(() => {
    const antes = () => flushSync(() => setImprimindo(true));
    const depois = () => setImprimindo(false);
    window.addEventListener("beforeprint", antes);
    window.addEventListener("afterprint", depois);
    return () => {
      window.removeEventListener("beforeprint", antes);
      window.removeEventListener("afterprint", depois);
    };
  }, []);

  const mostra = (id) => imprimindo || pagina === id;
  const porConsultor = c ? c.por_consultor : null;

  return (
    <div className={"cd" + (tv ? " cd-tv-on" : "")} id="bi" ref={raiz}>
      <div className="cd-head" id="cabecalho">
        <div className="cd-brand">
          <img className="cd-logo" src={LOGO} alt="CD Solar Distribuidora" />
          <div>
            <h1 className="cd-title">Gestão de Orçamentos</h1>
            <p className="cd-sub">
              Período: {k("periodo_ini", dBR)} a {k("periodo_fim", dBR)} ·{" "}
              {k("dias_uteis", fInt)} dias úteis
            </p>
          </div>
        </div>
        <Sincronizar dados={dados} />
      </div>

      <p className="cd-take" id="resumo">
        No período foram feitos <b>{k("total", fInt)}</b> orçamentos e{" "}
        <b>{k("ganhas", fInt)}</b> viraram venda (conversão de{" "}
        <b>{k("taxa_conversao", pct)}</b>). <b>{k("pct_movimentadas", pct)}</b>{" "}
        dos orçamentos tiveram desfecho registrado (ganha ou perdida) e{" "}
        <b>{k("abertas", fInt)}</b> seguem em aberto.
      </p>

      <nav
        className="cd-tabs"
        id="abas"
        role="tablist"
        aria-label="Páginas do painel"
      >
        {PAGINAS.map((p) => (
          <button
            key={p.id}
            className="cd-tab"
            role="tab"
            aria-selected={pagina === p.id}
            onClick={() => abrirPagina(p.id)}
          >
            {p.nome}
          </button>
        ))}
        <button
          className="cd-tvbtn"
          id="abrir-tv"
          type="button"
          onClick={abrirTv}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="4" width="20" height="13" rx="2" />
            <path d="M8 21h8M12 17v4" />
          </svg>
          Modo TV
        </button>
      </nav>

      <Filtros
        dados={dados}
        params={params}
        setParams={setParams}
        limpar={() => setParamsState(CONFIG.params)}
      />

      {mostra("visao-geral") && (
        <section className="cd-page" id="visao-geral" role="tabpanel">
          <div className="cd-cards">
            <Card
              label="Média orçamentos/dia"
              valor={k("media_dia", fDec)}
              nota="Total ÷ dias úteis (seg. a sex.)"
            />
            <Card
              label="Taxa de conversão"
              valor={k("taxa_conversao", pct)}
              nota="Propostas ganhas ÷ total"
            />
            <Card
              label="Total de orçamentos"
              valor={k("total", fInt)}
              nota="Criados no período"
            />
            <Card
              label="Ticket médio orçado"
              valor={k("ticket_medio", fBRL)}
              nota="Valor orçado ÷ total de orçamentos"
            />
          </div>
          <div className="cd-grid2">
            <div className="cd-panel" id="status-geral">
              <h3>Orçamentos por status</h3>
              <BarrasStatus
                status={st}
                data={c && c.por_status}
                aria="Barras com a quantidade de orçamentos por status"
              />
            </div>
            <div className="cd-panel" id="evolucao">
              <h3>Evolução de produtividade diária</h3>
              <p className="cd-note">
                Cada dia soma todos os meses do período filtrado (dia 1 = 01/01
                + 01/02 + ... + 01/12). Linha tracejada = média. Os dias 29, 30
                e 31 não existem em todos os meses.
              </p>
              <LinhaDia status={st} data={c && c.por_dia} />
            </div>
          </div>
          <div className="cd-panel" id="produtividade">
            <h3>Média de orçamentos por dia útil, por consultor</h3>
            <BarrasH
              status={st}
              data={porConsultor}
              label="consultor"
              value="media_dia"
              fmt={fDec}
              color={() => "#FFA000"}
              aria="Barras com a média de orçamentos por dia útil de cada consultor"
            />
          </div>
        </section>
      )}

      {mostra("ranking") && (
        <section className="cd-page" id="ranking" role="tabpanel">
          <div className="cd-grid2">
            <div className="cd-panel" id="rank-total">
              <h3>Quantidade de Orçamentos</h3>
              <Tabela
                status={st}
                data={porConsultor}
                rank
                sort="total"
                bar="total"
                rowKey="consultor"
                cols={[
                  { f: "consultor", titulo: "Consultor" },
                  { f: "total", titulo: "Orçamentos", n: 1, fmt: fInt },
                ]}
              />
            </div>
            <div className="cd-panel" id="rank-media">
              <h3>Média de orçamentos por dia útil</h3>
              <Tabela
                status={st}
                data={porConsultor}
                rank
                sort="media_dia"
                bar="media_dia"
                rowKey="consultor"
                cols={[
                  { f: "consultor", titulo: "Consultor" },
                  { f: "media_dia", titulo: "Orç./dia", n: 1, fmt: fDec },
                ]}
              />
            </div>
            <div className="cd-panel" id="rank-conversao">
              <h3>Maior Taxa de conversão</h3>
              <Tabela
                status={st}
                data={porConsultor}
                rank
                sort="taxa_conversao"
                rowKey="consultor"
                cols={[
                  { f: "consultor", titulo: "Consultor" },
                  { f: "taxa_conversao", titulo: "Conversão", n: 1, fmt: pct },
                  { f: "ganhas", titulo: "Ganhas", n: 1, fmt: fInt },
                ]}
              />
            </div>
            <div className="cd-panel" id="rank-movimentadas">
              <h3>% de propostas movimentadas</h3>
              <p className="cd-note">
                Orçamentos com desfecho registrado no CRM (ganha + perdida) ÷
                total.
              </p>
              <Tabela
                status={st}
                data={porConsultor}
                rank
                sort="pct_movimentadas"
                rowKey="consultor"
                cols={[
                  { f: "consultor", titulo: "Consultor" },
                  {
                    f: "pct_movimentadas",
                    titulo: "Movimentadas",
                    n: 1,
                    fmt: pct,
                  },
                  { f: "abertas", titulo: "Em aberto", n: 1, fmt: fInt },
                ]}
              />
            </div>
          </div>
        </section>
      )}

      {mostra("funil") && (
        <section className="cd-page" id="funil" role="tabpanel">
          <div className="cd-panel" id="funil-mensal">
            <h3>Evolução e Conversão Mensal</h3>
            <ul className="cd-legend">
              <li>
                <span style={{ background: "#2563EB" }} />
                Valor orçado
              </li>
              <li>
                <span style={{ background: "#10B981" }} />
                Valor ganho
              </li>
              <li>
                <span style={{ background: "#FFA000" }} />
                Taxa de conversão (eixo da direita)
              </li>
            </ul>
            <ColunasMensal status={st} data={c && c.por_mes} />
          </div>
          <div className="cd-grid2">
            <div className="cd-panel" id="tabela-mensal">
              <h3>Resumo mensal</h3>
              <Tabela
                status={st}
                data={c && c.por_mes}
                rowKey="mes"
                cols={[
                  { f: "mes", titulo: "Mês", fmt: mesNome },
                  { f: "total", titulo: "Orçamentos", n: 1, fmt: fInt },
                  { f: "ganhas", titulo: "Ganhas", n: 1, fmt: fInt },
                  {
                    f: "valor_orcado",
                    titulo: "Valor orçado",
                    n: 1,
                    fmt: fBRL,
                  },
                  { f: "valor_ganho", titulo: "Valor ganho", n: 1, fmt: fBRL },
                  { f: "taxa_conversao", titulo: "Conversão", n: 1, fmt: pct },
                ]}
              />
            </div>
            <div className="cd-panel" id="tabela-status-consultor">
              <h3>Status por consultor</h3>
              <p className="cd-note">
                Onde os orçamentos param: muitos pendentes ou emitidos sem
                desfecho indicam negociação sem atualização no CRM.
              </p>
              <Tabela
                status={st}
                data={porConsultor}
                sort="total"
                rowKey="consultor"
                cols={[
                  { f: "consultor", titulo: "Consultor" },
                  { f: "emitidas", titulo: "Emitidas", n: 1, fmt: fInt },
                  { f: "pendentes", titulo: "Pendentes", n: 1, fmt: fInt },
                  { f: "ganhas", titulo: "Ganhas", n: 1, fmt: fInt },
                  { f: "perdidas", titulo: "Perdidas", n: 1, fmt: fInt },
                ]}
              />
            </div>
          </div>
        </section>
      )}

      {mostra("perfil") && (
        <section className="cd-page" id="perfil" role="tabpanel">
          <div className="cd-banner" id="consultor-selecionado">
            <div>
              <p className="cd-card-label">Consultor selecionado</p>
              <p className="cd-who">{pf("consultor", String)}</p>
            </div>
            <label className="cd-pick">
              Escolher consultor
              <select
                className="dash-select"
                aria-label="Consultor"
                value={(c && c.perfil && c.perfil.consultor) || ""}
                onChange={(ev) =>
                  setParams({ consultor: ev.target.value || "" })
                }
              >
                {(porConsultor || []).map((r) => (
                  <option key={r.consultor} value={r.consultor}>
                    {r.consultor}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="cd-cards">
            <Card label="Total de orçamentos" valor={pf("total", fInt)} />
            <Card label="Taxa de conversão" valor={pf("taxa_conversao", pct)} />
            <Card
              label="Ticket médio ganho"
              valor={pf("ticket_medio_ganho", fBRL)}
              nota="Valor ganho ÷ propostas ganhas"
            />
            <Card
              label="Propostas em aberto"
              valor={pf("abertas", fInt)}
              nota="Pendente, emitida, em negociação ou fechamento"
            />
          </div>
          <div className="cd-grid2">
            <div className="cd-panel" id="p-status">
              <h3>Orçamentos por status</h3>
              <BarrasStatus
                status={st}
                data={c && c.perfil_status}
                aria="Barras com os orçamentos do consultor por status"
              />
            </div>
            <div className="cd-panel" id="p-comparativo">
              <h3>Consultor × média da equipe</h3>
              <ul className="cd-legend">
                <li>
                  <span style={{ background: "#FFA000" }} />
                  Consultor
                </li>
                <li>
                  <span style={{ background: "#2563EB" }} />
                  Média da equipe
                </li>
              </ul>
              <Comparativo status={st} perfil={c && c.perfil} />
              <p className="cd-note">
                Média da equipe: conversão de todos os orçamentos do período;
                produtividade por consultor ativo.
              </p>
            </div>
          </div>
        </section>
      )}

      {tv && (
        <ModoTV
          status={st}
          porConsultor={porConsultor}
          k={k}
          onSair={sairTv}
          logo={LOGO}
        />
      )}

      <details className="cd-defs" id="definicoes">
        <summary>Como os indicadores são calculados</summary>
        <ul>
          <li>
            <b>Taxa de conversão:</b> propostas ganhas ÷ total de orçamentos.
          </li>
          <li>
            <b>Média orçamentos/dia:</b> total ÷ dias úteis do período (segunda
            a sexta), como na planilha IndicesRequeridos.
          </li>
          <li>
            <b>Ticket médio orçado:</b> valor orçado ÷ total.{" "}
            <b>Ticket médio ganho:</b> valor ganho ÷ propostas ganhas.
          </li>
          <li>
            <b>% propostas movimentadas:</b> (ganhas + perdidas) ÷ total.
          </li>
          <li>
            <b>Em aberto:</b> pendente, proposta emitida, em negociação,
            fechamento ou análise de crédito.
          </li>
          <li>
            <b>Consultor:</b> coluna “Responsável pelo Orçamento” (AB) da aba
            Orçamentos. Dados de clientes (nome, telefone, CPF/CNPJ) foram
            removidos.
          </li>
        </ul>
      </details>
      <p className="cd-foot">{rodape(dados)}</p>
    </div>
  );
}

function Card({ label, valor, nota }) {
  return (
    <div className="cd-card">
      <p className="cd-card-label">{label}</p>
      <p className="cd-card-value">{valor}</p>
      {nota && <p className="cd-card-note">{nota}</p>}
    </div>
  );
}
