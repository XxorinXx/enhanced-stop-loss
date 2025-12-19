import { PublicKey, SystemProgram, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import bs58 from "bs58";
import { JITO_UUID } from "../env";
import z from "zod";

const JITO_URL = "https://mainnet.block-engine.jito.wtf";
const CU_LIMIT = 1_400_000;
const JITO_TIP_ACCOUNTS = [
  "96gYZGLnJYVFmbjzopPSU6QiEV5fGqZNyN9nmNhvrZU5",
  "HFqU5x63VTqvQss8hp11i4wVV8bD44PvwucfZ2bU7gRe",
  "Cw8CFyM9FkoMi7K7Crf6HNQqf4uEMzpKw6QNghXLvLkY",
  "ADaUMid9yfUytqMBgopwjb2DTLSokTSzL1zt6iGPaS49",
  "DfXygSm4jCyNCybVYYK6DwvWqjKee8pbDmJGcLWNDXjh",
  "ADuUkR4vqLUMWXxW9gh6D6L8pMSawimctcNZ5pGwDcEt",
  "DttWaMuVvTiduZRnguLF7jNxTgiMBZ1hyAumKUiL2KRL",
  "3AVi9Tg9Uo68tJfuvoKvqKNWKkC5wPdSSdeBnizKZ6jT",
];

const JitoBundleResponseZ = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.number(),
  result: z.string(), // bundle_id
});

export async function sendJitoBundle({ bundleBase64Txs }: { bundleBase64Txs: string[] }) {
  const txIds = bundleBase64Txs.map((txnBase64) => {
    const signedTx = VersionedTransaction.deserialize(Buffer.from(txnBase64, "base64"));
    const signature = bs58.encode(signedTx.signatures[0]);

    return signature;
  });

  const { bundleId } = await sendJito(bundleBase64Txs);

  return { bundleId, txIds };
}

export async function sendJito(txs: string[]) {
  if (txs.length > 5) {
    throw new Error("Bundle cannot contain more than 5 transactions");
  }

  // --- Send request ---
  const res = await fetch(`${JITO_URL}/api/v1/bundles`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-jito-auth": JITO_UUID },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "sendBundle",
      params: [txs, { encoding: "base64" }],
    }),
  });

  if (!res.ok) {
    throw new Error(`sendBundle failed: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  // --- Validate response ---
  const parsed = JitoBundleResponseZ.safeParse(json);
  if (!parsed.success) {
    console.error("Invalid Jito sendBundle response:", parsed.error.format());
    throw new Error("Jito sendBundle returned invalid schema");
  }

  return { bundleId: parsed.data.result };
}

export async function buildTipTx({
  payerAddress,
  recentBlockhash,
  tipInLamp = 10_000,
}: {
  payerAddress: string;
  recentBlockhash: string;
  tipInLamp: number;
}) {
  const tipAccount = new PublicKey(getRandomJitoTipAccount());
  const payer = new PublicKey(payerAddress);
  const ix = SystemProgram.transfer({
    fromPubkey: payer,
    toPubkey: tipAccount,
    lamports: tipInLamp,
  });

  const msg = new TransactionMessage({
    payerKey: payer,
    recentBlockhash,
    instructions: [ix],
  }).compileToV0Message();

  const { cuLimit, cuPriceMicroLamports } = cuPriceFromTip(tipInLamp);
  return {
    tipInLamp,
    cuLimit,
    cuPriceMicroLamports,
    tipTx: new VersionedTransaction(msg),
  };
}

function cuPriceFromTip(tipLamports: number, cuUnits = CU_LIMIT) {
  const cuRatio = 0.3;
  const cuFeeLamports = (cuRatio / (1 - cuRatio)) * tipLamports;
  return {
    cuLimit: cuUnits,
    cuPriceMicroLamports: Math.max(1, Math.round((cuFeeLamports * 1_000_000) / cuUnits)),
  };
}
export function getRandomJitoTipAccount(): string {
  return JITO_TIP_ACCOUNTS[Math.floor(Math.random() * JITO_TIP_ACCOUNTS.length)];
}
