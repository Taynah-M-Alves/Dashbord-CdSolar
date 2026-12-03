// Modo TV: rankings em rotação para as reuniões da equipe comercial.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TV_MIN } from '../config.js';
import { dBR, fDec, fInt, pct } from '../lib/format.js';

const SLIDES = [
  { chave: 'total', field: 'total', fmt: fInt, unit: 'orçamentos', min: 0,
    contador: 'Ranking 1 de 5', titulo: 'Quem mais orçou', opcao: '1. Quem mais orçou',
    desc: <>Total de orçamentos criados no período.</> },
  { chave: 'media', field: 'media_dia', fmt: fDec, unit: 'orç. por dia útil', min: 0,
    contador: 'Ranking 2 de 5', titulo: 'Orçamentos por dia útil', opcao: '2. Orçamentos por dia útil',
    desc: <>Ritmo de trabalho: total de orçamentos ÷ dias úteis do período.</> },
  { chave: 'taxa', field: 'taxa_conversao', fmt: pct, unit: 'de conversão', min: TV_MIN,
    detalhe: (r) => `${fInt(r.ganhas)} ganhas de ${fInt(r.total)}`,
    contador: 'Ranking 3 de 5', titulo: 'Taxa de conversão', opcao: '3. Taxa de conversão',
    desc: <>Propostas ganhas ÷ total. Só entra quem tem pelo menos <b>{fInt(TV_MIN)}</b> orçamentos no período.</> },
  { chave: 'mov', field: 'pct_movimentadas', fmt: pct, unit: 'com desfecho no CRM', min: TV_MIN,
    detalhe: (r) => `${fInt(r.ganhas + r.perdidas)} de ${fInt(r.total)} orçamentos`,
    contador: 'Ranking 4 de 5', titulo: 'Movimentação no CRM', opcao: '4. Movimentação no CRM',
    desc: <>% de orçamentos com desfecho registrado (ganha ou perdida). Só entra quem tem pelo menos <b>{fInt(TV_MIN)}</b> orçamentos no período.</> },
  { chave: 'aberto', field: 'abertas', fmt: fInt, unit: 'em aberto', min: 0, alerta: true,
    detalhe: (r) => `${fInt(r.pendentes)} pendentes · ${fInt(r.emitidas)} emitidas`,
    contador: 'Ranking 5 de 5 · Ponto de atenção', titulo: 'Quem precisa atualizar o CRM', opcao: '5. Atenção: em aberto',
    desc: <>Orçamentos ainda sem desfecho: pendente, emitida, em negociação ou fechamento.</> },
];

function ranking(rows, cfg) {
  const lista = rows.filter((r) => r.total >= cfg.min && r[cfg.field] > 0)
    .sort((a, b) => b[cfg.field] - a[cfg.field] || b.total - a.total || d3.ascending(a.consultor, b.consultor));
  let pos = 0, ant = null;
  return lista.map((r, i) => {
    if (r[cfg.field] !== ant) { pos = i + 1; ant = r[cfg.field]; }
    const empate = lista.some((o) => o !== r && o[cfg.field] === r[cfg.field]);
    return { r, pos, empate };
  });
}
function nomeCurto(nome, max = 22) {
  const p = String(nome).trim().split(/\s+/);
  const liga = /^(de|da|do|das|dos|e)$/i;
  while (p.join(' ').length > max && p.length > 2) { p.pop(); while (p.length > 2 && liga.test(p[p.length - 1])) p.pop(); }
  return p.join(' ');
}
const msgEstado = (status) => (status === 'error' ? 'Não foi possível carregar os dados.' : status === 'ok' ? 'Sem consultores para os filtros escolhidos.' : 'Carregando…');

function Podio({ cfg, rk, status }) {
  if (status !== 'ok' || !rk.length) return <div className="tv-podium"><p className="tv-msg">{msgEstado(status)}</p></div>;
  const lider = rk[0].r[cfg.field];
  return (
    <div className="tv-podium">
      {[1, 0, 2].map((i) => {
        const item = rk[i];
        if (!item) {
          return (
            <div key={i} className={`tv-col p${i + 1}`}>
              <div className={`tv-pos p${i + 1} vazio`}>
                <div className="tv-medal">{i + 1}</div><p className="tv-label">{i + 1}º lugar</p><p className="tv-name">Sem consultor</p>
              </div>
            </div>
          );
        }
        const { r, pos, empate } = item;
        const extra = cfg.detalhe ? cfg.detalhe(r) : i > 0 && r[cfg.field] < lider ? `a ${cfg.fmt(lider - r[cfg.field])} do líder` : '';
        return (
          <div key={i} className={`tv-col p${i + 1}`}>
            <div className={`tv-pos p${i + 1}`}>
              {i === 0 && <p className="tv-crown">{cfg.alerta ? 'Prioridade de atualização' : 'Campeão da rodada'}</p>}
              <div className="tv-medal">{cfg.alerta ? '!' : pos}</div>
              <p className="tv-label">{(cfg.alerta ? `${pos}º com mais em aberto` : `${pos}º lugar`) + (empate ? ' · empate' : '')}</p>
              <p className="tv-name" title={r.consultor}>{nomeCurto(r.consultor)}</p>
              <p className="tv-val">{cfg.fmt(r[cfg.field])}</p>
              <p className="tv-unit">{cfg.unit}</p>
              {extra && <p className="tv-gap">{extra}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Lista({ cfg, rk, rows, status }) {
  if (status !== 'ok') return <ol className="tv-list" />;
  const resto = rk.slice(3, 10);
  const max = (rk[0] && rk[0].r[cfg.field]) || 1;
  const fora = rows.filter((r) => r.total < cfg.min).length;
  return (
    <ol className="tv-list">
      {!resto.length && <li className="tv-li vazio">Sem outras posições neste ranking.</li>}
      {resto.map(({ r, pos }) => (
        <li key={r.consultor} className="tv-li">
          <span className="tv-li-pos">{pos}º</span>
          <span className="tv-li-name">{r.consultor}</span>
          <span className="tv-li-val">{cfg.fmt(r[cfg.field])}</span>
          <span className="tv-li-bar"><span className={cfg.alerta ? 'tv-li-fill alerta' : 'tv-li-fill'}
            style={{ width: Math.max(3, Math.round((100 * r[cfg.field]) / max)) + '%' }} /></span>
        </li>
      ))}
      {resto.length > 0 && cfg.min > 0 && fora > 0 && (
        <li className="tv-li vazio">{fInt(fora)} consultor(es) com menos de {TV_MIN} orçamentos ficam fora deste ranking.</li>
      )}
    </ol>
  );
}

export default function ModoTV({ status, porConsultor, k, onSair, logo }) {
  const [idx, setIdx] = useState(0);
  const [dur, setDur] = useState(15000);
  const [pausado, setPausado] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const t0 = useRef(performance.now());
  const pausadoEm = useRef(t0.current);

  const ir = useCallback((i) => {
    setIdx(((i % SLIDES.length) + SLIDES.length) % SLIDES.length);
    t0.current = performance.now(); pausadoEm.current = t0.current;
  }, []);
  const pausadoRef = useRef(false);
  const pausar = useCallback((p) => {
    const agora = performance.now();
    if (!p && pausadoRef.current) t0.current += agora - pausadoEm.current;
    if (p) pausadoEm.current = agora;
    pausadoRef.current = p;
    setPausado(p);
  }, []);

  // Barra de progresso e troca automática.
  useEffect(() => {
    const id = setInterval(() => {
      const agora = pausado ? pausadoEm.current : performance.now();
      const p = (agora - t0.current) / dur;
      if (!pausado && p >= 1) setIdx((i) => { t0.current = performance.now(); pausadoEm.current = t0.current; return (i + 1) % SLIDES.length; });
      setProgresso(Math.min(100, Math.max(0, p * 100)));
    }, 100);
    return () => clearInterval(id);
  }, [pausado, dur]);

  // Atalhos: ← → trocam, espaço pausa, Esc sai.
  useEffect(() => {
    const tecla = (ev) => {
      if (ev.target && /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return;
      if (ev.key === 'ArrowRight') ir(idx + 1);
      else if (ev.key === 'ArrowLeft') ir(idx - 1);
      else if (ev.key === ' ') { ev.preventDefault(); pausar(!pausado); }
      else if (ev.key === 'Escape') onSair();
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [idx, pausado, ir, pausar, onSair]);

  const cfg = SLIDES[idx];
  const rows = porConsultor || [];
  const rk = ranking(rows, cfg);

  return (
    <section className="cd-tv" id="tv" aria-label="Modo TV">
      <header className="tv-top">
        <div className="tv-brand">
          <img className="tv-logo" src={logo} alt="CD Solar Distribuidora" />
          <div><p className="tv-kicker">Ranking Show · Equipe comercial</p>
            <p className="tv-period">Período: {k('periodo_ini', dBR)} a {k('periodo_fim', dBR)}</p></div>
        </div>
        <div className="tv-controls" id="tv-controles">
          <label className="tv-pick">Ranking
            <select className="dash-select" aria-label="Escolher ranking" value={idx} onChange={(ev) => ir(+ev.target.value)}>
              {SLIDES.map((s, i) => <option key={s.chave} value={i}>{s.opcao}</option>)}
            </select></label>
          <label className="tv-pick">Troca a cada
            <select className="dash-select" aria-label="Tempo de cada ranking" value={dur / 1000}
              onChange={(ev) => { setDur((+ev.target.value || 15) * 1000); t0.current = performance.now(); pausadoEm.current = t0.current; }}>
              <option value="10">10 s</option><option value="15">15 s</option><option value="30">30 s</option><option value="60">1 min</option>
            </select></label>
          <button className="tv-btn" type="button" aria-label="Ranking anterior" onClick={() => ir(idx - 1)}>‹</button>
          <button className="tv-btn tv-play" type="button" aria-pressed={pausado} onClick={() => pausar(!pausado)}>
            {pausado ? '▶ Continuar' : '❚❚ Pausar'}</button>
          <button className="tv-btn" type="button" aria-label="Próximo ranking" onClick={() => ir(idx + 1)}>›</button>
          <button className="tv-exit" type="button" onClick={onSair}>✕ Sair do Modo TV</button>
        </div>
      </header>
      <div className="tv-progress" aria-hidden="true"><div className="tv-bar" style={{ width: progresso.toFixed(1) + '%' }} /></div>

      <article className={'tv-slide' + (cfg.alerta ? ' tv-alerta' : '')} key={cfg.chave}>
        <div><p className="tv-count">{cfg.contador}</p><h2 className="tv-title">{cfg.titulo}</h2><p className="tv-desc">{cfg.desc}</p></div>
        <Podio cfg={cfg} rk={rk} status={status} />
        <Lista cfg={cfg} rk={rk} rows={rows} status={status} />
      </article>

      <div className="tv-team" id="tv-equipe">
        <div><p className="k">Orçamentos da equipe</p><p className="v">{k('total', fInt)}</p></div>
        <div><p className="k">Ganhas</p><p className="v">{k('ganhas', fInt)}</p></div>
        <div><p className="k">Conversão</p><p className="v">{k('taxa_conversao', pct)}</p></div>
        <div><p className="k">Movimentadas</p><p className="v">{k('pct_movimentadas', pct)}</p></div>
        <div><p className="k">Em aberto</p><p className="v">{k('abertas', fInt)}</p></div>
      </div>
      <p className="tv-hint">Atalhos: ← → trocam o ranking · espaço pausa · Esc sai do Modo TV</p>
    </section>
  );
}
