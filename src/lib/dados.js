// Leitura dos orçamentos: Google Sheets ao vivo (endpoint gviz em CSV), com o CSV local como reserva.
// Converte o layout bruto do CRM nas colunas que o painel usa, como o scripts/preparar_dados.py.
import { useCallback, useEffect, useRef, useState } from 'react';
import { csvParse } from 'd3';

function urlPlanilha(s) {
  return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(s.id) +
    '/gviz/tq?tqx=out:csv&' +
    (s.gid ? 'gid=' + encodeURIComponent(s.gid) : 'sheet=' + encodeURIComponent(s.aba || 'Orçamentos')) +
    '&_=' + Date.now();
}
function titulo(v) {
  v = (v || '').trim(); if (!v) return null;
  return v.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}
function numero(v) {
  v = (v || '').trim(); if (!v) return null;
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  const n = Number(v); return Number.isFinite(n) ? n : null;
}
function dataISO(v) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec((v || '').trim());
  return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null;
}
async function sha10(texto) {
  if (!(window.crypto && crypto.subtle)) return null;
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
}
const txt = (v) => { v = (v || '').trim(); return v || null; };
const numTxt = (v) => { const n = numero(v); return n == null ? null : String(n); };

// Coluna do consultor: "Responsável pelo Orçamento" (coluna AB da aba Orçamentos).
// Se a planilha não tiver essa coluna, usa a antiga "Usuário Responsável Orçamento".
const normaliza = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const COLUNAS_CONSULTOR = ['Responsável pelo Orçamento', 'Usuário Responsável Orçamento'].map(normaliza);
function consultorDe(r) {
  for (const alvo of COLUNAS_CONSULTOR) {
    const k = Object.keys(r).find((c) => normaliza(c) === alvo);
    if (k) return r[k];
  }
  return null;
}
async function converterCRM(linhas) {
  const saida = [];
  for (const r of linhas) {
    const codigo = (r['Código'] || '').trim();
    const criacao = dataISO(r['Data criação']);
    if (!codigo || !criacao) continue; // linha vazia ou incompleta
    const doc = (r['Cliente CPF/CNPJ'] || '').trim();
    const nome = (r['Cliente'] || '').trim().toUpperCase();
    const chave = doc || nome;
    const valor = numero(r['Valor']);
    saida.push({
      codigo,
      data_criacao: criacao,
      data_modificacao: dataISO(r['Data última modificação']),
      consultor: titulo(consultorDe(r)),
      status: txt(r['Status']),
      valor: valor == null ? null : String(Math.round(valor * 100) / 100),
      potencia_kwp: numTxt(r['Potência']),
      fase: titulo(r['Fase']),
      tipo_dimensionamento: titulo(r['Tipo dimensionamento']),
      frete_tipo: txt(r['Frete tipo']),
      frete_valor: numTxt(r['Frete valor']),
      cidade: titulo(r['Integrador Cidade']),
      cliente_id: chave ? await sha10('cdsolar|' + chave) : null, // nome/CPF nunca ficam no painel
    });
  }
  return saida;
}

async function lerCSV(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const texto = await r.text();
  if (/^\s*<!doctype html|^\s*<html/i.test(texto)) throw new Error('a planilha não está compartilhada por link');
  return csvParse(texto, (row) => { for (const k in row) if (row[k] === '') row[k] = null; return row; });
}

export async function carregarOrcamentos(def) {
  const reserva = import.meta.env.BASE_URL + def.url;
  if (def.sheet) {
    try {
      const brutas = await lerCSV(urlPlanilha(def.sheet));
      const linhas = def.sheet.formato === 'crm' ? await converterCRM(brutas) : brutas;
      return { linhas, origem: 'Google Sheets (aba ' + (def.sheet.aba || 'Orçamentos') + ')' };
    } catch (e) {
      if (!def.url) throw e;
      console.warn('Planilha indisponível, usando ' + def.url, e);
      return { linhas: await lerCSV(reserva), origem: 'cópia local ' + def.url + ' (planilha indisponível)', reserva: true };
    }
  }
  return { linhas: await lerCSV(reserva), origem: 'arquivo ' + def.url };
}

// Hook: carrega ao abrir, de novo a cada refreshMinutes (só com a aba visível) e quando a pessoa
// clica em "Sincronizar". Numa recarga, os dados atuais continuam na tela até os novos chegarem.
// sincronizadoEm: hora da última leitura que deu certo; falhouEm: hora da última tentativa que falhou.
export function useOrcamentos(def) {
  const [estado, setEstado] = useState({ status: 'loading', data: [], message: '' });
  const [sincronizando, setSincronizando] = useState(false);
  const atual = useRef(estado);
  atual.current = estado;
  const emAndamento = useRef(null);
  const montado = useRef(true);

  const sincronizar = useCallback(() => {
    if (emAndamento.current) return emAndamento.current; // evita duas leituras ao mesmo tempo
    setSincronizando(true);
    emAndamento.current = (async () => {
      try {
        const { linhas, origem, reserva } = await carregarOrcamentos(def);
        if (!montado.current) return;
        const agora = new Date();
        setEstado((e) => (reserva && e.status === 'ok' && !e.reserva
          // planilha não respondeu, mas já temos dados dela na tela: mantém e registra a falha
          ? { ...e, falhouEm: agora }
          : { status: 'ok', data: linhas, origem, reserva, sincronizadoEm: agora, falhouEm: reserva ? agora : null }));
      } catch (e) {
        console.error('orcamentos', e);
        if (!montado.current) return;
        setEstado((st) => (st.status === 'ok' ? { ...st, falhouEm: new Date() } : { status: 'error', data: [], message: String(e) }));
      } finally {
        emAndamento.current = null;
        if (montado.current) setSincronizando(false);
      }
    })();
    return emAndamento.current;
  }, [def]);

  useEffect(() => {
    montado.current = true;
    sincronizar();
    const id = def.refreshMinutes > 0
      ? setInterval(() => { if (!document.hidden) sincronizar(); }, def.refreshMinutes * 60000)
      : null;
    return () => { montado.current = false; if (id) clearInterval(id); };
  }, [def, sincronizar]);

  return { ...estado, sincronizando, sincronizar };
}
