import { Commitment, Connection } from "@solana/web3.js";
import { connection } from "../constants";

const commitments: Array<{ c: Commitment; label: string }> = [
  { c: "processed", label: "processed" },
  { c: "confirmed", label: "confirmed" },
  // { c: "finalized", label: "finalized" },
];

export async function subscribeTxLifecycle({
  signature,
  t0,
}: {
  signature: string;
  t0: number;
}): Promise<Record<string, { atMs: number; slot?: number; blockTime?: number | null }>> {
  const timings: Record<string, { atMs: number; slot?: number; blockTime?: number | null }> = {};

  timings["sentAt"] = { atMs: t0, slot: 0, blockTime: 0 };
  await new Promise<void>((resolve) => {
    for (const { c, label } of commitments) {
      connection.onSignature(
        signature,
        async (notif, ctx) => {
          if (notif.err) {
            console.log(`[${label}] ERROR`, notif.err);
          }

          await recordSlot(timings, t0, label, ctx.slot);

          // Optional status cache
          try {
            const st = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
            const s0 = st.value[0];
            if (s0) {
              console.log(`[${label}] status=${s0.confirmationStatus} confirmations=${s0.confirmations}`);
            }
          } catch {}

          if (c === "confirmed") {
            resolve();
          }
        },
        c
      );
    }
  });

  return timings;
}

export async function recordSlot(
  timings: Record<string, { atMs: number; slot?: number; blockTime?: number | null }>,
  t0: number,
  label: string,
  slot?: number
) {
  const atMs = Date.now();
  let blockTime: number | null | undefined;

  if (slot !== undefined) {
    try {
      blockTime = await connection.getBlockTime(slot);
    } catch {}
  }

  timings[label] = { atMs, slot, blockTime };

  console.log(
    `[${label}] +${atMs - t0}ms` +
      (slot !== undefined ? ` | slot=${slot}` : "") +
      (blockTime !== undefined ? ` | blockTime=${blockTime}` : "")
  );
}

export function diffMs(from?: { atMs: number }, to?: { atMs: number }): number | null {
  if (!from || !to) return null;
  return to.atMs - from.atMs;
}
