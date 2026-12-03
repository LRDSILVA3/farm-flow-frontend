export const ORDER_SERVICE_KIND = {
  PRODUTO: "PRODUTO",
  AMOSTRAGEM_SOLO: "AMOSTRAGEM_SOLO",
  CONFERENCIA: "CONFERENCIA",
  DRONE_MAPEAMENTO: "DRONE_MAPEAMENTO",
  DRONE_PULVERIZACAO: "DRONE_PULVERIZACAO",
  COMPACTACAO_SOLO: "COMPACTACAO_SOLO",
  COLETA_FOLIAR: "COLETA_FOLIAR",
  APLICACAO_ATV: "APLICACAO_ATV",
  EQUALIZA: "EQUALIZA",
  OUTRO_SERVICO: "OUTRO_SERVICO",
} as const;

export type OrderServiceKind = (typeof ORDER_SERVICE_KIND)[keyof typeof ORDER_SERVICE_KIND];

const EXACT_SERVICE_KIND_MAP: Record<string, OrderServiceKind> = {
  "produto": ORDER_SERVICE_KIND.PRODUTO,
  "venda de produtos": ORDER_SERVICE_KIND.PRODUTO,
  "venda de produto": ORDER_SERVICE_KIND.PRODUTO,
  "amostragem de solo (ap)": ORDER_SERVICE_KIND.AMOSTRAGEM_SOLO,
  "amostragem de solo": ORDER_SERVICE_KIND.AMOSTRAGEM_SOLO,
  "ap": ORDER_SERVICE_KIND.AMOSTRAGEM_SOLO,
  "conferência": ORDER_SERVICE_KIND.CONFERENCIA,
  "conferencia": ORDER_SERVICE_KIND.CONFERENCIA,
  "voo de drone (mapeamento)": ORDER_SERVICE_KIND.DRONE_MAPEAMENTO,
  "mapeamento com drone": ORDER_SERVICE_KIND.DRONE_MAPEAMENTO,
  "pulverização com drone": ORDER_SERVICE_KIND.DRONE_PULVERIZACAO,
  "pulverizacao com drone": ORDER_SERVICE_KIND.DRONE_PULVERIZACAO,
  "pulverização": ORDER_SERVICE_KIND.DRONE_PULVERIZACAO,
  "pulverizacao": ORDER_SERVICE_KIND.DRONE_PULVERIZACAO,
  "compactação de solo": ORDER_SERVICE_KIND.COMPACTACAO_SOLO,
  "compactacao de solo": ORDER_SERVICE_KIND.COMPACTACAO_SOLO,
  "coleta foliar": ORDER_SERVICE_KIND.COLETA_FOLIAR,
  "análise foliar": ORDER_SERVICE_KIND.COLETA_FOLIAR,
  "analise foliar": ORDER_SERVICE_KIND.COLETA_FOLIAR,
  "aplicação atv": ORDER_SERVICE_KIND.APLICACAO_ATV,
  "aplicacao atv": ORDER_SERVICE_KIND.APLICACAO_ATV,
  "aplicação atv (sistematização)": ORDER_SERVICE_KIND.APLICACAO_ATV,
  "aplicacao atv (sistematizacao)": ORDER_SERVICE_KIND.APLICACAO_ATV,
  "equaliza": ORDER_SERVICE_KIND.EQUALIZA,
  "sistema equaliza": ORDER_SERVICE_KIND.EQUALIZA,
  "serviço": ORDER_SERVICE_KIND.OUTRO_SERVICO,
  "servico": ORDER_SERVICE_KIND.OUTRO_SERVICO,
};

/**
 * Resolve o tipo canônico do pedido a partir de `serviceName` e `type`,
 * evitando colisões de substring (ex.: `"ap"` em `"aplicação"` ou `"mapeamento"`).
 */
export function resolveOrderServiceKind(
  type?: string | null,
  serviceName?: string | null
): OrderServiceKind {
  const sNorm = (serviceName || "").trim().toLowerCase();
  const tNorm = (type || "").trim().toLowerCase();

  if (sNorm && EXACT_SERVICE_KIND_MAP[sNorm]) {
    return EXACT_SERVICE_KIND_MAP[sNorm];
  }
  if (tNorm && EXACT_SERVICE_KIND_MAP[tNorm]) {
    const mapped = EXACT_SERVICE_KIND_MAP[tNorm];
    if (mapped !== ORDER_SERVICE_KIND.OUTRO_SERVICO || !sNorm) {
      return mapped;
    }
  }

  const combined = `${sNorm} ${tNorm}`.trim();
  if (!combined) return ORDER_SERVICE_KIND.OUTRO_SERVICO;

  if (combined.includes("equaliz")) return ORDER_SERVICE_KIND.EQUALIZA;
  if (combined.includes("venda") || tNorm === "produto") return ORDER_SERVICE_KIND.PRODUTO;
  if (combined.includes("confer")) return ORDER_SERVICE_KIND.CONFERENCIA;
  if (combined.includes("compacta")) return ORDER_SERVICE_KIND.COMPACTACAO_SOLO;
  if (combined.includes("folia") || combined.includes("folha")) return ORDER_SERVICE_KIND.COLETA_FOLIAR;
  if (combined.includes("atv") || combined.includes("aplica")) return ORDER_SERVICE_KIND.APLICACAO_ATV;
  if (combined.includes("pulveriz")) return ORDER_SERVICE_KIND.DRONE_PULVERIZACAO;
  if (combined.includes("mapeam") || combined.includes("voo") || combined.includes("drone")) {
    return ORDER_SERVICE_KIND.DRONE_MAPEAMENTO;
  }
  if (combined.includes("amostragem") || /\bap\b/.test(combined)) {
    return ORDER_SERVICE_KIND.AMOSTRAGEM_SOLO;
  }

  return ORDER_SERVICE_KIND.OUTRO_SERVICO;
}

export const SAMPLING_SERVICE_KINDS: ReadonlySet<OrderServiceKind> = new Set([
  ORDER_SERVICE_KIND.AMOSTRAGEM_SOLO,
  ORDER_SERVICE_KIND.CONFERENCIA,
  ORDER_SERVICE_KIND.COLETA_FOLIAR,
  ORDER_SERVICE_KIND.COMPACTACAO_SOLO,
]);
