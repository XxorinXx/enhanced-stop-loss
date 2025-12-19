import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { connection } from "./constants";
import { subscribeTxLifecycle } from "./helpers/recordSlots";
import { getRandomNozomiTipPubkey, sendNozomiTransaction } from "./helpers/nozomi";
import { getCuInstructions } from "./utils/solana";
import { getRandomJitoTipAccount, sendJitoBundle } from "./helpers/jito";

export async function sendTransactionAndListen({
  sender,
  sendWith = "rpc",
}: {
  sender: Keypair;
  sendWith?: "rpc" | "nozomi" | "jito";
}) {
  const { blockhash } = await connection.getLatestBlockhash();

  const instructions = getCuInstructions();
  const transferIx = SystemProgram.transfer({
    fromPubkey: sender.publicKey,
    toPubkey: new PublicKey("ELPSuvvkKDGSXSVoY79akTAJpnyNvS2Yzmmwb4itucxz"),
    lamports: 1_000,
  });
  instructions.push(transferIx);

  if (sendWith === "nozomi") {
    const tipIxn = SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: new PublicKey(getRandomNozomiTipPubkey()),
      lamports: 1_050_000,
    });
    instructions.push(tipIxn);
  } else if ((sendWith = "jito")) {
    const tipAccount = new PublicKey(getRandomJitoTipAccount());
    const tipIxn = SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: tipAccount,
      lamports: 50_000,
    });
    instructions.push(tipIxn);
  }

  const messageV0 = new TransactionMessage({
    payerKey: sender.publicKey,
    recentBlockhash: blockhash,
    instructions,
  }).compileToV0Message();
  const tx = new VersionedTransaction(messageV0);
  tx.sign([sender]);

  const t0 = Date.now();
  let signature = "";
  if (sendWith === "nozomi") {
    signature = await sendNozomiTransaction({ txnBase64: Buffer.from(tx.serialize()).toString("base64") });
  } else if (sendWith === "jito") {
    signature = (await sendJitoBundle({ bundleBase64Txs: [Buffer.from(tx.serialize()).toString("base64")] })).txIds[0];
  } else {
    signature = await connection.sendRawTransaction(tx.serialize());
  }
  console.log("Signature", signature);
  return subscribeTxLifecycle({ signature, t0 });
}
