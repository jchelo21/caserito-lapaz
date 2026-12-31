// El dinero se guarda en bolivianos, redondeado a centavos.
// Las sumas se hacen en centavos para evitar errores de coma flotante.
// Es compatible con las partidas guardadas de 0.2.0.
export const COIN_VALUE = 0.10;

function cents(val) {
  const n = Number(val) || 0;
  return Math.sign(n) * Math.round(Math.abs(n) * 100 + Number.EPSILON);
}

export function moneySum(...vals) {
  let total = 0;
  for (const v of vals) total += cents(v);
  return total === 0 ? 0 : total / 100;
}

export function roundMoney(val) {
  return moneySum(val);
}

export function coinsToMoney(coins) {
  return Math.max(0, Math.round(Number(coins) || 0)) * 10 / 100;
}

export function normalizeMoney(state) {
  if (!state || typeof state !== "object") return state;
  if (typeof state.money === "number") state.money = roundMoney(state.money);
  for (const stats of [state.dayStats, state.totalStats]) {
    if (!stats) continue;
    for (const k of ["sales", "tips", "fares", "restock", "fixed"]) {
      if (typeof stats[k] === "number") stats[k] = roundMoney(stats[k]);
    }
  }
  if (state.daySnapshot) normalizeMoney(state.daySnapshot);
  return state;
}
