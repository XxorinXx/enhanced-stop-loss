import Client, {
  CommitmentLevel,
  SubscribeRequest,
  SubscribeRequestAccountsDataSlice,
} from "@triton-one/yellowstone-grpc";
import { RABBIT_STREAM_KEY } from "./env";
import { RabbitStreamEvent } from "./rabbitStream/types";
import { bufArrayToBase58, bufToBase58, txTouchesMintRaw } from "./rabbitStream/parser";
import { connection, JUPITER_PROGRAM_ID, TITAN_PROGRAM_ID } from "./constants";
import bs58 from "bs58";

const client = new Client("https://rabbitstream.fra.shyft.to/", RABBIT_STREAM_KEY, undefined);

const TARGET_MINT_BYTES = bs58.decode("CQ1eU5VLsw2WyaDgVJPDBb1RyroeZoJaMeRaNkwtpump");
const req: SubscribeRequest = {
  accounts: {},
  slots: {},
  transactions: {
    jupiter: {
      vote: false,
      failed: false,
      signature: undefined,
      accountInclude: [TITAN_PROGRAM_ID, JUPITER_PROGRAM_ID],
      accountExclude: [],
      accountRequired: [],
    },
  },
  transactionsStatus: {},
  entry: {},
  blocks: {},
  blocksMeta: {},
  accountsDataSlice: [] as SubscribeRequestAccountsDataSlice[],
  ping: undefined,
  commitment: CommitmentLevel.PROCESSED,
};

async function handleStream(client: Client, args: SubscribeRequest) {
  // Subscribe for events
  console.log(`Subscribing and starting stream...`);
  const stream = await client.subscribe();

  // Create `error` / `end` handler
  const streamClosed = new Promise<void>((resolve, reject) => {
    stream.on("error", (error) => {
      console.log("ERROR", error);
      reject(error);
      stream.end();
    });
    stream.on("end", () => {
      resolve();
    });
    stream.on("close", () => {
      resolve();
    });
  });

  // Handle updates
  stream.on("data", (data) => {
    // console.log("Received data....");
    const stream = data as RabbitStreamEvent;
    if (!stream.transaction) return;
    const { transaction, isVote, signature } = stream.transaction.transaction;
    if (isVote) return;

    console.log("signature", bufToBase58(signature));
    const createdAtMs = Date.parse(stream.createdAt);
    console.log(Date.now() - createdAtMs);
  });

  // Send subscribe request
  await new Promise<void>((resolve, reject) => {
    stream.write(args, (err: any) => {
      if (err === null || err === undefined) {
        resolve();
      } else {
        reject(err);
      }
    });
  }).catch((reason) => {
    console.error(reason);
    throw reason;
  });

  await streamClosed;
}

async function subscribeCommand(client: Client, args: SubscribeRequest) {
  while (true) {
    try {
      await handleStream(client, args);
    } catch (error) {
      console.error("Stream error, restarting in 1 second...", error);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

subscribeCommand(client, req);

async function detectionVsBlockTime(createdAt: string, slot: number) {
  try {
    const detectedAtMs = Date.parse(createdAt);

    const blockTimeSec = await connection.getBlockTime(slot);
    if (blockTimeSec == null) return;

    const blockTimeMs = blockTimeSec * 1000;

    const deltaMs = detectedAtMs - blockTimeMs;

    console.log("Detection vs block time:", deltaMs, "ms");
  } catch (error) {}
}
