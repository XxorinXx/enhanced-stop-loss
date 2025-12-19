import "./rabbitStream";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { sendTransactionAndListen } from "./sendTransactionAndListen.js";
import { FRONT_RUNNER_PRIVATE_KEY, SELLER_PRIVATE_KEY } from "./env.js";
import { diffMs } from "./helpers/recordSlots.js";

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

function keypairFromBs58(secret: string): Keypair {
  return Keypair.fromSecretKey(bs58.decode(secret));
}

export async function main() {
  const seller = keypairFromBs58(SELLER_PRIVATE_KEY);
  const frontRunner = keypairFromBs58(FRONT_RUNNER_PRIVATE_KEY);

  console.log("=== TX 1 ===");
  const txListener1 = sendTransactionAndListen({ sender: seller, sendWith: "jito" });

  await sleep(350);

  console.log("=== TX 2 ===");
  const txListener2 = sendTransactionAndListen({ sender: frontRunner, sendWith: "nozomi" });

  // wait for both lifecycles to finish
  const [timings1, timings2] = await Promise.all([txListener1, txListener2]);

  const sentToProcessedSeller = diffMs(timings1.sentAt, timings1.processed);
  const sentToConfirmedSeller = diffMs(timings1.sentAt, timings1.confirmed);
  console.log("==== SELLER ====");
  console.log("sent → processed:", sentToProcessedSeller, "ms");
  console.log("sent → confirmed:", sentToConfirmedSeller, "ms");

  const sentToProcessedFront = diffMs(timings2.sentAt, timings2.processed);
  const sentToConfirmedFront = diffMs(timings2.sentAt, timings2.confirmed);
  console.log("==== FRONT RUNNER ====");
  console.log("sent → processed:", sentToProcessedFront, "ms");
  console.log("sent → confirmed:", sentToConfirmedFront, "ms");

  if (timings1.processed!.slot === timings2.processed!.slot) {
    console.log("Same slot → front-run possible");
  } else {
    console.log("Different slots → no front-run");
  }

  console.log(
    "First to processed: ",
    timings1.processed?.atMs < timings2.processed?.atMs
      ? `SELLER ${timings2.processed?.atMs - timings1.processed?.atMs}`
      : `FRONT RUNNER ${timings1.processed?.atMs - timings2.processed?.atMs}`
  );

  console.log(
    "First to confirmed: ",
    timings1.confirmed?.atMs < timings2.confirmed?.atMs
      ? `SELLER ${timings2.confirmed?.atMs - timings1.confirmed?.atMs}`
      : `FRONT RUNNER ${timings1.confirmed?.atMs - timings2.confirmed?.atMs}`
  );
}

// main().catch((err) => {
//   console.error(err);
//   process.exit(1);
// });
