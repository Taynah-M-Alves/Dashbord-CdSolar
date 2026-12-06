// Fonte de dados e filtros padrão do painel.
const env = import.meta.env;

export const CONFIG = {
  params: { ano: '', mes: '', ini: '', fim: '', consultor: '' },
  orcamentos: {
    // Sheet de LEITURA (o Airflow sincroniza), no layout da exportação do CRM.
    // Os dados da planilha vêm do arquivo .env (veja .env.example). Sem VITE_SHEET_ID,
    // o painel usa só o CSV de reserva. A planilha precisa estar compartilhada como
    // "Qualquer pessoa com o link pode ver".
    sheet: env.VITE_SHEET_ID ? {
      id: env.VITE_SHEET_ID,
      gid: env.VITE_SHEET_GID || '',              // vazio = escolhe a aba pelo nome
      aba: env.VITE_SHEET_ABA || 'Orçamentos',
      formato: env.VITE_SHEET_FORMATO || 'crm',   // 'crm' (export do CRM) ou 'painel'
    } : null,
    url: 'dados/orcamentos.csv', // reserva (pasta public/), usada só se a planilha não responder
    refreshMinutes: Number(env.VITE_REFRESH_MINUTES) || 5, // recarrega a planilha a cada N minutos
  },
};

// Modo TV: mínimo de orçamentos no período para entrar nos rankings de taxa.
export const TV_MIN = 20;
