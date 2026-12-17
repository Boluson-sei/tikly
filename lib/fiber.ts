// Minimal JSON-RPC client for Fiber Network nodes (fnn v0.10.x).
// Amounts are u128 hex strings in shannons (1 CKB = 100,000,000 shannons).

export const BRAND_RPC = process.env.FIBER_BRAND_RPC || "http://127.0.0.1:8227";
export const CLIPPER_RPC = process.env.FIBER_CLIPPER_RPC || "http://127.0.0.1:8237";

export const SHANNONS = 100_000_000n;

export async function rpc<T = any>(url: string, method: string, params?: object, timeoutMs = 15000): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params: params === undefined ? [] : [params] }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const json = await res.json();
  if (json.error) throw new Error(`${method}: ${json.error.message || JSON.stringify(json.error)}`);
  return json.result as T;
}

export const toHex = (n: bigint) => "0x" + n.toString(16);
export const fromHex = (h: string | undefined) => (h ? BigInt(h) : 0n);
export const shannonsToCkb = (s: bigint) => Number(s) / 1e8;

export type NodeInfo = { pubkey: string; version: string };

export async function nodeInfo(url: string): Promise<NodeInfo> {
  return rpc<NodeInfo>(url, "node_info");
}

export type Channel = {
  channel_id: string;
  pubkey: string;
  state: { state_name: string };
  local_balance: string;
  remote_balance: string;
  channel_outpoint: string | null;
  created_at: string;
};

export async function listChannels(url: string): Promise<Channel[]> {
  const r = await rpc<{ channels: Channel[] }>(url, "list_channels", { include_closed: false });
  return r.channels;
}

// The funding tx hash is the first 32 bytes of the channel outpoint.
export const outpointTx = (op: string | null) => (op && op.length >= 66 ? op.slice(0, 66) : undefined);

export type Payment = { payment_hash: string; status: "Created" | "Inflight" | "Success" | "Failed"; fee: string; failed_error?: string };

// Pay a clipper's node directly by its public key (keysend): no invoice round trip needed.
export async function keysend(fromUrl: string, targetPubkey: string, shannons: bigint): Promise<Payment> {
  return rpc<Payment>(fromUrl, "send_payment", {
    target_pubkey: targetPubkey,
    amount: toHex(shannons),
    keysend: true,
  });
}

export async function getPayment(url: string, paymentHash: string): Promise<Payment> {
  return rpc<Payment>(url, "get_payment", { payment_hash: paymentHash });
}

export async function waitForPayment(url: string, paymentHash: string, timeoutMs = 30000): Promise<Payment> {
  const start = Date.now();
  for (;;) {
    const p = await getPayment(url, paymentHash);
    if (p.status === "Success" || p.status === "Failed") return p;
    if (Date.now() - start > timeoutMs) return p;
    await new Promise((r) => setTimeout(r, 250));
  }
}

export type NodeSummary = {
  online: boolean;
  pubkey: string;
  version: string;
  channels: number;
  localCkb: number;
  remoteCkb: number;
  fundingTxs: string[];
  error?: string;
};

export async function nodeSummary(url: string): Promise<NodeSummary> {
  try {
    const [info, channels] = await Promise.all([nodeInfo(url), listChannels(url)]);
    const ready = channels.filter((c) => c.state.state_name === "ChannelReady");
    const local = ready.reduce((a, c) => a + fromHex(c.local_balance), 0n);
    const remote = ready.reduce((a, c) => a + fromHex(c.remote_balance), 0n);
    return {
      online: true,
      pubkey: info.pubkey,
      version: info.version,
      channels: ready.length,
      localCkb: shannonsToCkb(local),
      remoteCkb: shannonsToCkb(remote),
      fundingTxs: ready.map((c) => outpointTx(c.channel_outpoint)).filter(Boolean) as string[],
    };
  } catch (e) {
    return { online: false, pubkey: "", version: "", channels: 0, localCkb: 0, remoteCkb: 0, fundingTxs: [], error: String((e as Error).message || e) };
  }
}
