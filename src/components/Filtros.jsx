// Filtros: listas suspensas de Ano e Mês, campos de data e o botão "Limpar filtros".
import { useEffect, useMemo, useRef, useState } from 'react';
import { limites } from '../lib/calc.js';
import { MESES_LONGOS } from '../lib/format.js';

const Icone = ({ pontos, className }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className}><polyline points={pontos} /></svg>
);

function ListaSuspensa({ aria, todos, opcoes, valor, onChange }) {
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const raiz = useRef(null), btn = useRef(null), lista = useRef(null);
  const opts = useMemo(() => [{ value: '', label: todos }, ...opcoes].map((o) => ({ ...o, sel: o.value === String(valor || '') })), [opcoes, todos, valor]);
  const escolhida = opts.find((o) => o.sel) || opts[0];

  const abrir = (v) => {
    setAberto(v);
    if (v) setAtivo(Math.max(0, opts.findIndex((o) => o.sel)));
  };
  const escolher = (i) => {
    const o = opts[i]; if (!o) return;
    setAberto(false); btn.current.focus();
    onChange(o.value);
  };

  useEffect(() => { if (aberto) lista.current.focus(); }, [aberto]);
  useEffect(() => {
    if (aberto) lista.current.querySelectorAll('li')[ativo]?.scrollIntoView({ block: 'nearest' });
  }, [aberto, ativo]);
  useEffect(() => {
    const fora = (ev) => { if (!raiz.current.contains(ev.target)) setAberto(false); };
    document.addEventListener('click', fora);
    return () => document.removeEventListener('click', fora);
  }, []);

  const tecla = (ev) => {
    const k = ev.key;
    if (k === 'ArrowDown') { ev.preventDefault(); setAtivo((a) => Math.min(opts.length - 1, a + 1)); }
    else if (k === 'ArrowUp') { ev.preventDefault(); setAtivo((a) => Math.max(0, a - 1)); }
    else if (k === 'Home') { ev.preventDefault(); setAtivo(0); }
    else if (k === 'End') { ev.preventDefault(); setAtivo(opts.length - 1); }
    else if (k === 'Enter' || k === ' ') { ev.preventDefault(); escolher(ativo); }
    else if (k === 'Escape') { ev.preventDefault(); setAberto(false); btn.current.focus(); }
    else if (k === 'Tab') setAberto(false);
  };

  return (
    <div className={'cd-dd' + (aberto ? ' aberto' : '')} ref={raiz}>
      <button type="button" className="cd-dd-btn" ref={btn} aria-haspopup="listbox" aria-expanded={aberto} aria-label={aria}
        onClick={() => abrir(!aberto)}
        onKeyDown={(ev) => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); abrir(true); } }}>
        <span className="cd-dd-txt">{escolhida.label}</span>
        <Icone pontos="6 9 12 15 18 9" className="cd-dd-chev" />
      </button>
      <ul className="cd-dd-list" role="listbox" aria-label={aria} tabIndex={-1} hidden={!aberto} ref={lista} onKeyDown={tecla}>
        {opts.map((o, i) => (
          <li key={o.value || 'todos'} role="option" aria-selected={o.sel}
            className={[o.sel && 'sel', aberto && i === ativo && 'ativo'].filter(Boolean).join(' ') || undefined}
            onClick={() => escolher(i)}>
            <span className="cd-dd-check">{o.sel && <Icone pontos="5 12.5 10 17.5 19 7" />}</span>
            <span>{o.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Campo de data: enquanto a pessoa digita, só aplica quando a data é válida.
function CampoData({ label, valor, min, max, onChange }) {
  const [texto, setTexto] = useState(valor || '');
  const foco = useRef(false);
  useEffect(() => { if (!foco.current) setTexto(valor || ''); }, [valor]);
  return (
    <label>{label}
      <input type="date" aria-label={label === 'De' ? 'Data inicial' : 'Data final'} value={texto} min={min} max={max}
        onFocus={() => { foco.current = true; }}
        onBlur={() => { foco.current = false; setTexto(valor || ''); }}
        onChange={(ev) => {
          const inp = ev.target; setTexto(inp.value);
          if (!inp.value) onChange(''); else if (inp.validity.valid) onChange(inp.value);
        }} />
    </label>
  );
}

export default function Filtros({ dados, params, setParams, limpar }) {
  const rows = dados.status === 'ok' ? dados.data : [];
  const anos = useMemo(() => Array.from(new Set(rows.map((r) => (r.data_criacao || '').slice(0, 4)).filter(Boolean))).sort()
    .map((a) => ({ value: a, label: a })), [rows]);
  const meses = useMemo(() => Array.from(new Set(rows.map((r) => (r.data_criacao || '').slice(5, 7)).filter(Boolean))).sort()
    .map((m) => ({ value: m, label: MESES_LONGOS[+m - 1] })), [rows]);
  const lim = dados.status === 'ok' ? limites(rows) : {};
  return (
    <div className="cd-filters" id="filtros">
      <div className="cd-field"><span>Ano</span>
        <ListaSuspensa aria="Ano" todos="Todos os anos" opcoes={anos} valor={params.ano} onChange={(v) => setParams({ ano: v })} /></div>
      <div className="cd-field"><span>Mês</span>
        <ListaSuspensa aria="Mês" todos="Todos os meses" opcoes={meses} valor={params.mes} onChange={(v) => setParams({ mes: v })} /></div>
      <CampoData label="De" valor={params.ini} min={lim.min} max={lim.max} onChange={(v) => setParams({ ini: v })} />
      <CampoData label="Até" valor={params.fim} min={lim.min} max={lim.max} onChange={(v) => setParams({ fim: v })} />
      <button className="cd-clear" id="limpar" type="button" onClick={limpar}>Limpar filtros</button>
    </div>
  );
}
