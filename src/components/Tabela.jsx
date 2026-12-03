import * as d3 from 'd3';

// Tabela de indicadores. cols: [{ f, titulo, n, fmt }]. opts: { rank, sort, bar, key }.
export default function Tabela({ status, data, cols, rank, sort, bar, rowKey }) {
  const span = cols.length + (rank ? 1 : 0);
  let corpo;
  if (status !== 'ok' || !data || !data.length) {
    const msg = status === 'error' ? 'Não foi possível carregar os dados.' : status === 'ok' ? 'Sem dados para os filtros escolhidos.' : '—';
    corpo = <tr><td colSpan={span}>{msg}</td></tr>;
  } else {
    const rows = data.slice();
    if (sort) rows.sort((a, b) => b[sort] - a[sort] || d3.ascending(a.consultor, b.consultor));
    const max = bar ? d3.max(rows, (r) => r[bar]) || 1 : 1;
    corpo = rows.map((r, i) => (
      <tr key={r[rowKey]} data-key={r[rowKey]}>
        {rank && <td className="cd-rank">{i + 1}</td>}
        {cols.map((c) => (
          <td key={c.f} className={c.n ? 'n' : undefined}>
            {c.fmt ? c.fmt(r[c.f]) : r[c.f]}
            {bar === c.f && <span className="cd-bar" style={{ width: Math.round((60 * r[c.f]) / max) + 'px' }} />}
          </td>
        ))}
      </tr>
    ));
  }
  return (
    <div className="cd-tablewrap">
      <table className="cd-table">
        <thead>
          <tr>
            {rank && <th>#</th>}
            {cols.map((c) => <th key={c.f} className={c.n ? 'n' : undefined}>{c.titulo}</th>)}
          </tr>
        </thead>
        <tbody>{corpo}</tbody>
      </table>
    </div>
  );
}
