// Fonte de dados e filtros padrão do painel.
export const CONFIG = {
  params: { ano: '', mes: '', ini: '', fim: '', consultor: '' },
  orcamentos: {
    // Planilha "CdSolar" no Google Sheets, aba Orçamentos (layout da exportação do CRM).
    // Precisa estar compartilhada como "Qualquer pessoa com o link pode ver".
    // Para trocar de planilha ou aba, altere id e gid (o número depois de #gid= na URL da aba).
    sheet: { id: '1eBtzIo2cEaIXLazKyyRkxfW6RDoyqJ6ShC0ajQ4MqtU', gid: '2065008880', aba: 'Orçamentos', formato: 'crm' },
    url: 'dados/orcamentos.csv', // reserva (pasta public/), usada só se a planilha não responder
    refreshMinutes: 5,           // recarrega a planilha a cada 5 minutos
  },
};

// Modo TV: mínimo de orçamentos no período para entrar nos rankings de taxa.
export const TV_MIN = 20;
