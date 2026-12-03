// Indicadores do painel. Todos respeitam os filtros (params).
import * as d3 from 'd3';

export const ABERTO = ['Pendente', 'Proposta emitida', 'Em negociação', 'Fechamento', 'Análise de crédito'];
const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const r2 = (v) => Math.round(v * 100) / 100;

export function filtrar(rows, p) {
  return rows.filter((r) => {
    const d = r.data_criacao || '';
    if (p.ano && d.slice(0, 4) !== String(p.ano)) return false;
    if (p.mes && d.slice(5, 7) !== String(p.mes)) return false;
    if (p.ini && d < p.ini) return false;
    if (p.fim && d > p.fim) return false;
    return true;
  });
}
export function limites(rows) {
  let min = '9999', max = '0000';
  rows.forEach((r) => { const d = r.data_criacao; if (d) { if (d < min) min = d; if (d > max) max = d; } });
  return { min, max };
}
export function diasUteis(ini, fim) {
  let n = 0;
  const a = new Date(ini + 'T00:00:00Z'), b = new Date(fim + 'T00:00:00Z');
  for (let d = a; d <= b; d = new Date(d.getTime() + 86400000)) { const w = d.getUTCDay(); if (w !== 0 && w !== 6) n++; }
  return n;
}
export function periodo(rows, p) {
  const { min, max } = limites(rows);
  const ano = p.ano || min.slice(0, 4);
  let ini = `${ano}-01-01`, fim = p.ano ? `${ano}-12-31` : max;
  if (p.mes) {
    ini = `${ano}-${p.mes}-01`;
    const last = new Date(Date.UTC(+ano, +p.mes, 0)).getUTCDate();
    fim = `${ano}-${p.mes}-${String(last).padStart(2, '0')}`;
  }
  if (p.ini && p.ini > ini) ini = p.ini;
  if (p.fim && p.fim < fim) fim = p.fim;
  if (fim > max) fim = max;
  return { ini, fim, dias: diasUteis(ini, fim) };
}
export function resumo(rows, dias) {
  let ganhas = 0, perdidas = 0, emitidas = 0, pendentes = 0, abertas = 0, vo = 0, vg = 0;
  const cli = new Set();
  rows.forEach((r) => {
    const v = num(r.valor); vo += v;
    if (r.status === 'Proposta ganha') { ganhas++; vg += v; }
    if (r.status === 'Proposta perdida') perdidas++;
    if (r.status === 'Proposta emitida') emitidas++;
    if (r.status === 'Pendente') pendentes++;
    if (ABERTO.includes(r.status)) abertas++;
    if (r.cliente_id) cli.add(r.cliente_id);
  });
  const total = rows.length;
  return {
    total, ganhas, perdidas, emitidas, pendentes, abertas,
    valor_orcado: r2(vo), valor_ganho: r2(vg),
    taxa_conversao: total ? r2(ganhas / total * 100) : 0,
    ticket_medio: total ? r2(vo / total) : 0,
    ticket_medio_ganho: ganhas ? r2(vg / ganhas) : 0,
    media_dia: dias ? r2(total / dias) : 0,
    pct_movimentadas: total ? r2((ganhas + perdidas) / total * 100) : 0,
    clientes: cli.size,
  };
}

const porStatus = (rows) => Array.from(d3.rollup(rows, (v) => v.length, (r) => r.status), ([status, qtd]) => ({ status, qtd }))
  .sort((a, b) => b.qtd - a.qtd);

// Calcula de uma vez todos os conjuntos que o painel desenha.
export function calcular(orcamentos, p) {
  const per = periodo(orcamentos, p);
  const f = filtrar(orcamentos, p);

  const kpis = { periodo_ini: per.ini, periodo_fim: per.fim, dias_uteis: per.dias, ...resumo(f, per.dias) };

  // Orçamentos por dia do mês: o dia 1 soma 01/01, 01/02, 01/03...; o dia 2 soma 02/01, 02/02... (só os meses do filtro).
  const contDia = d3.rollup(f, (v) => v.length, (r) => Number(r.data_criacao.slice(8, 10)));
  const mesesFiltro = Array.from(new Set(f.map((r) => r.data_criacao.slice(0, 7))));
  const diasNoMes = (am) => new Date(Date.UTC(Number(am.slice(0, 4)), Number(am.slice(5, 7)), 0)).getUTCDate();
  const por_dia = f.length
    ? d3.range(1, 32).map((dia) => ({ dia, qtd: contDia.get(dia) || 0, meses: mesesFiltro.filter((am) => diasNoMes(am) >= dia).length }))
    : [];

  const por_mes = Array.from(d3.group(f, (r) => r.data_criacao.slice(0, 7)), ([mes, rows]) => {
    const s = resumo(rows, 0);
    return { mes, total: s.total, ganhas: s.ganhas, valor_orcado: s.valor_orcado, valor_ganho: s.valor_ganho, taxa_conversao: s.taxa_conversao };
  }).sort((a, b) => d3.ascending(a.mes, b.mes));

  const g = d3.group(f, (r) => r.consultor);
  const por_consultor = Array.from(g, ([consultor, rows]) => ({ consultor, ...resumo(rows, per.dias) }))
    .sort((a, b) => d3.ascending(a.consultor, b.consultor));

  let perfil = null, perfil_status = [];
  if (g.size) {
    const top = Array.from(g).sort((a, b) => b[1].length - a[1].length)[0][0];
    const consultor = p.consultor && g.has(p.consultor) ? p.consultor : top;
    const eq = resumo(f, per.dias);
    perfil = {
      consultor, ...resumo(g.get(consultor), per.dias),
      taxa_equipe: eq.taxa_conversao,
      media_dia_equipe: Math.round(eq.media_dia / g.size * 100) / 100,
      pct_mov_equipe: eq.pct_movimentadas,
      consultores_ativos: g.size,
    };
    perfil_status = porStatus(g.get(consultor));
  }

  return { kpis, por_status: porStatus(f), por_dia, por_mes, por_consultor, perfil, perfil_status };
}
