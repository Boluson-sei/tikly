// CKB/USD reference price (mainnet market price from CoinGecko) used to convert USD rates into
// CKB amounts. Testnet CKB has no value; the mainnet price keeps amounts realistic.
export const FALLBACK_CKB_USD = 0.0013;

export async function fetchCkbUsd(): Promise<number | null> {
  try {
    const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=nervos-network&vs_currencies=usd", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const j = await r.json();
    const p = Number(j?.["nervos-network"]?.usd);
    return p > 0 ? p : null;
  } catch {
    return null;
  }
}

export const usdToShannons = (usd: number, ckbUsd: number) => BigInt(Math.round((usd / ckbUsd) * 1e8));
