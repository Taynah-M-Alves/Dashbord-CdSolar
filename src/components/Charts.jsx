// Gráficos em SVG desenhados pelo React; o D3 entra só com escalas e formas (linhas).
import { useLayoutEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { MESES, corStatus, dBR, fBRL, fBRLc, fDec, fInt, mesNome, pct } from '../lib/format.js';

// Largura do contêiner, acompanhando mudanças de tamanho da janela.
function useLargura(fallback) {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const medir = () => setW(el.clientWidth);
    medir();
    const ro = new ResizeObserver(medir); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w || fallback];
}

// Dica flutuante (tooltip) que vira para a esquerda quando passaria da borda.
function useDica(ref) {
  const [dica, setDica] = useState(null);
  const show = (ev, linhas) => {
    const b = ref.current.getBoundingClientRect();
    setDica({ x: ev.clientX - b.left + 12, y: ev.clientY - b.top + 12, larg: b.width, linhas });
  };
  return [dica, show, () => setDica(null)];
}
function Dica({ dica }) {
  const ref = useRef(null);
  const [left, setLeft] = useState(dica.x);
  useLayoutEffect(() => {
    const w = ref.current.offsetWidth;
    setLeft(dica.x + w > dica.larg ? Math.max(0, dica.x - w - 24) : dica.x);
  }, [dica]);
  return (
    <div className="cd-tip" ref={ref} style={{ left, top: dica.y }}>
      {dica.linhas.map((l, i) => (i ? <div key={i}>{l}</div> : <b key={i}>{l}</b>))}
    </div>
  );
}

// Mensagem quando não há o que desenhar.
export function Vazio({ status, texto = 'Sem orçamentos para os filtros escolhidos.' }) {
  if (status === 'error') return <p className="cd-err">Não foi possível carregar os dados.</p>;
  return <p className="cd-note">{status === 'ok' ? texto : '—'}</p>;
}

function Grafico({ status, vazio, fallback = 600, style, children }) {
  const [ref, W] = useLargura(fallback);
  const [dica, show, hide] = useDica(ref);
  return (
    <div className="cd-chart" ref={ref} style={style}>
      {status !== 'ok' || vazio ? <Vazio status={status} /> : children(W, show, hide)}
      {dica && <Dica dica={dica} />}
    </div>
  );
}

// ---------- Eixos (equivalentes a d3.axisLeft/Bottom/Right) ----------
function EixoX({ scale, y, ticks, fmt, band }) {
  const vals = band ? scale.domain() : scale.ticks(ticks);
  const pos = (v) => (band ? scale(v) + scale.bandwidth() / 2 : scale(v));
  const [a, b] = scale.range();
  return (
    <g className="cd-axis" transform={`translate(0,${y})`} textAnchor="middle">
      <path d={`M${a},6V0H${b}V6`} fill="none" />
      {vals.map((v, i) => (
        <g key={i} transform={`translate(${pos(v)},0)`}>
          <line y2={6} />
          <text y={9} dy="0.71em">{fmt(v)}</text>
        </g>
      ))}
    </g>
  );
}
function EixoY({ scale, x, ticks, fmt, direita }) {
  const k = direita ? 1 : -1;
  const [a, b] = scale.range();
  return (
    <g className="cd-axis" transform={`translate(${x},0)`} textAnchor={direita ? 'start' : 'end'}>
      <path d={`M${6 * k},${a}H0V${b}H${6 * k}`} fill="none" />
      {scale.ticks(ticks).map((v, i) => (
        <g key={i} transform={`translate(0,${scale(v)})`}>
          <line x2={6 * k} />
          <text x={9 * k} dy="0.32em">{fmt(v)}</text>
        </g>
      ))}
    </g>
  );
}
function Grade({ scale, x1, x2, ticks }) {
  return (
    <g className="cd-grid">
      {scale.ticks(ticks).map((v, i) => <line key={i} x1={x1} x2={x2} y1={scale(v)} y2={scale(v)} />)}
    </g>
  );
}

// ---------- Barras horizontais ----------
let canvas;
function larguraTexto(t) {
  canvas = canvas || document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = '12px "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';
  return ctx.measureText(String(t)).width;
}
export function BarrasH({ status, data, label, value, fmt, color, aria }) {
  return (
    <Grafico status={status} vazio={!data || !data.length}>
      {(W, show, hide) => {
        const rows = data.slice().sort((a, b) => b[value] - a[value]);
        const rowH = 30;
        const labW = Math.min(Math.max(...rows.map((r) => larguraTexto(r[label]))) + 10, W * 0.45);
        const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[value]) || 1]).range([0, Math.max(10, W - labW - 80)]);
        return (
          <svg width={W} height={rows.length * rowH + 8} role="img" aria-label={aria}>
            {rows.map((r, i) => (
              <g key={r[label] ?? i} transform={`translate(0,${i * rowH + 4})`}>
                <text x={labW - 8} y={rowH / 2} dy="0.35em" textAnchor="end">{r[label]}</text>
                <rect x={labW} y={5} height={rowH - 10} rx={3} width={Math.max(1, x(r[value]))} style={{ fill: color(r) }}
                  onMouseMove={(ev) => show(ev, [r[label], fmt(r[value])])} onMouseLeave={hide} />
                <text x={labW + x(r[value]) + 6} y={rowH / 2} dy="0.35em" style={{ fill: '#F8FAFC' }}>{fmt(r[value])}</text>
              </g>
            ))}
          </svg>
        );
      }}
    </Grafico>
  );
}
export const BarrasStatus = ({ status, data, aria }) => (
  <BarrasH status={status} data={data} label="status" value="qtd" fmt={fInt} color={(r) => corStatus(r.status)} aria={aria} />
);

// ---------- Linha: orçamentos por dia do mês, somando os meses do filtro (curva suave, média, rolagem lateral) ----------
export function LinhaDia({ status, data }) {
  return (
    <Grafico status={status} vazio={!data || !data.length}>
      {(W, show, hide) => <LinhaDiaRolavel W={W} data={data} show={show} hide={hide} />}
    </Grafico>
  );
}
function LinhaDiaRolavel({ W, data, show, hide }) {
  const rolagem = useRef(null);
  const rows = data;
  const H = 260, m = { t: 14, b: 30 }, EIXO = 38, PASSO = 32, BORDA = 18;
  const larg = Math.max(W - EIXO, (rows.length - 1) * PASSO + 2 * BORDA);
  const x = d3.scaleLinear().domain([0, Math.max(1, rows.length - 1)]).range([BORDA, larg - BORDA]);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.qtd) || 1]).nice().range([H - m.b, m.t]);
  const media = d3.mean(rows, (r) => r.qtd) || 0;
  const curva = d3.curveMonotoneX;
  const linha = d3.line().curve(curva).x((r, i) => x(i)).y((r) => y(r.qtd));
  const area = d3.area().curve(curva).x((r, i) => x(i)).y0(y(0)).y1((r) => y(r.qtd));
  // Abre no dia 1; o resto fica arrastando para o lado quando não couber.
  useLayoutEffect(() => { const el = rolagem.current; if (el) el.scrollLeft = 0; }, [rows.length, larg]);
  // Arrastar com o mouse (além da barra de rolagem e do touch).
  const arrasto = useRef(null);
  const down = (ev) => { arrasto.current = { x: ev.clientX, s: rolagem.current.scrollLeft }; };
  const move = (ev) => { if (arrasto.current) rolagem.current.scrollLeft = arrasto.current.s - (ev.clientX - arrasto.current.x); };
  const up = () => { arrasto.current = null; };
  return (
    <div className="cd-dia">
      <svg width={EIXO} height={H} className="cd-dia-eixo" aria-hidden="true">
        {y.ticks(5).map((v) => <text key={v} x={EIXO - 8} y={y(v)} dy="0.32em" textAnchor="end">{fInt(v)}</text>)}
      </svg>
      <div className="cd-dia-scroll" ref={rolagem} onMouseDown={down} onMouseMove={move} onMouseUp={up} onMouseLeave={up}>
        <svg width={larg} height={H} role="img" aria-label={'Curva com os orçamentos de cada dia do mês somando os meses do período; média de ' + fDec(media) + ' por dia'}>
          <defs>
            <linearGradient id="cd-dia-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFA000" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FFA000" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <g className="cd-dia-grade">
            {y.ticks(5).map((v) => <line key={v} x1={0} x2={larg} y1={y(v)} y2={y(v)} />)}
          </g>
          <path d={area(rows)} fill="url(#cd-dia-grad)" />
          <line className="cd-dia-media" x1={0} x2={larg} y1={y(media)} y2={y(media)} />
          <path d={linha(rows)} fill="none" style={{ stroke: '#FFA000' }} strokeWidth={2.5} strokeLinejoin="round" />
          {rows.map((r, i) => {
            return (
              <g key={r.dia}>
                <text className="cd-dia-num" x={x(i)} y={H - m.b + 18} textAnchor="middle">{r.dia}</text>
                <circle cx={x(i)} cy={y(r.qtd)} r={3} style={{ fill: '#FFA000' }} />
                <rect x={x(i) - PASSO / 2} y={m.t} width={PASSO} height={H - m.t - m.b} fill="transparent"
                  onMouseMove={(ev) => show(ev, ['Dia ' + String(r.dia).padStart(2, '0') + ' (soma de ' + r.meses + (r.meses === 1 ? ' mês)' : ' meses)'), fInt(r.qtd) + ' orçamentos', 'Média dos dias: ' + fDec(media)])}
                  onMouseLeave={hide} />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ---------- Colunas por mês + linha de conversão ----------
const CORES_MES = { valor_orcado: '#2563EB', valor_ganho: '#10B981' };
const NOMES_MES = { valor_orcado: 'Valor orçado', valor_ganho: 'Valor ganho' };
export function ColunasMensal({ status, data }) {
  return (
    <Grafico status={status} vazio={!data || !data.length} fallback={700} style={{ minHeight: 320 }}>
      {(W, show, hide) => {
        const rows = data;
        const H = 320, m = { t: 14, r: 52, b: 30, l: 70 };
        const x0 = d3.scaleBand().domain(rows.map((r) => r.mes)).range([m.l, W - m.r]).padding(0.25);
        const x1 = d3.scaleBand().domain(['valor_orcado', 'valor_ganho']).range([0, x0.bandwidth()]).padding(0.1);
        const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.valor_orcado) || 1]).nice().range([H - m.b, m.t]);
        const y2 = d3.scaleLinear().domain([0, Math.max(5, d3.max(rows, (r) => r.taxa_conversao) || 0)]).nice().range([H - m.b, m.t]);
        const cx = (r) => x0(r.mes) + x0.bandwidth() / 2;
        const linha = d3.line().x(cx).y((r) => y2(r.taxa_conversao));
        return (
          <svg width={W} height={H} role="img" aria-label="Colunas de valor orçado e valor ganho por mês, com linha da taxa de conversão">
            <Grade scale={y} x1={m.l} x2={W - m.r} ticks={5} />
            <EixoX scale={x0} band y={H - m.b} fmt={mesNome} />
            <EixoY scale={y} x={m.l} ticks={5} fmt={fBRLc} />
            <EixoY scale={y2} x={W - m.r} ticks={5} fmt={(v) => fInt(v) + '%'} direita />
            {rows.map((r) => (
              <g key={r.mes} transform={`translate(${x0(r.mes)},0)`}>
                {['valor_orcado', 'valor_ganho'].map((k) => (
                  <rect key={k} x={x1(k)} width={x1.bandwidth()} y={y(r[k])} height={Math.max(1, y(0) - y(r[k]))} rx={2}
                    style={{ fill: CORES_MES[k] }}
                    onMouseMove={(ev) => show(ev, [mesNome(r.mes), NOMES_MES[k] + ': ' + fBRL(r[k])])} onMouseLeave={hide} />
                ))}
              </g>
            ))}
            <path d={linha(rows)} fill="none" style={{ stroke: '#FFA000' }} strokeWidth={2.5} />
            {rows.map((r) => (
              <circle key={r.mes} cx={cx(r)} cy={y2(r.taxa_conversao)} r={4} style={{ fill: '#FFA000' }}
                onMouseMove={(ev) => show(ev, [mesNome(r.mes), 'Conversão: ' + pct(r.taxa_conversao), fInt(r.ganhas) + ' ganhas de ' + fInt(r.total)])}
                onMouseLeave={hide} />
            ))}
            {rows.map((r) => (
              <text key={r.mes} x={cx(r)} y={y2(r.taxa_conversao) - 9} textAnchor="middle" style={{ fill: '#FFA000' }}>{pct(r.taxa_conversao)}</text>
            ))}
          </svg>
        );
      }}
    </Grafico>
  );
}

// ---------- Consultor × média da equipe ----------
export function Comparativo({ status, perfil }) {
  return (
    <Grafico status={status} vazio={!perfil} fallback={500} style={{ minHeight: 300 }}>
      {(W, show, hide) => {
        const p = perfil;
        const grupos = [
          { nome: 'Taxa de conversão', a: p.taxa_conversao, b: p.taxa_equipe, fmt: pct },
          { nome: 'Orçamentos por dia útil', a: p.media_dia, b: p.media_dia_equipe, fmt: fDec },
          { nome: '% propostas movimentadas', a: p.pct_movimentadas, b: p.pct_mov_equipe, fmt: pct },
        ];
        const blockH = 86;
        return (
          <svg width={W} height={grupos.length * blockH} role="img"
            aria-label="Comparação do consultor com a média da equipe em conversão, produtividade e propostas movimentadas">
            {grupos.map((gr, i) => {
              const x = d3.scaleLinear().domain([0, Math.max(gr.a, gr.b) || 1]).range([0, Math.max(10, W - 190)]);
              return (
                <g key={gr.nome} transform={`translate(0,${i * blockH})`}>
                  <text x={0} y={14} style={{ fill: '#F8FAFC', fontWeight: 600 }}>{gr.nome}</text>
                  {[['Consultor', gr.a, '#FFA000'], ['Equipe', gr.b, '#2563EB']].map(([lab, v, c], j) => {
                    const yy = 24 + j * 28;
                    return (
                      <g key={lab}>
                        <text x={0} y={yy + 11} dy="0.35em">{lab}</text>
                        <rect x={80} y={yy} height={22} rx={3} width={Math.max(1, x(v))} style={{ fill: c }}
                          onMouseMove={(ev) => show(ev, [gr.nome, lab + ': ' + gr.fmt(v)])} onMouseLeave={hide} />
                        <text x={86 + x(v)} y={yy + 11} dy="0.35em" style={{ fill: '#F8FAFC' }}>{gr.fmt(v)}</text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        );
      }}
    </Grafico>
  );
}
