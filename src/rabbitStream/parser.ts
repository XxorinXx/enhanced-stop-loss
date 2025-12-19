import {
  ParsedInstruction,
  ParsedMessage,
  ParsedRabbitEvent,
  ParsedTransaction,
  RabbitInstructionRaw,
  RabbitMessageRaw,
  RabbitStreamEvent,
  RabbitTransactionEnvelope,
} from "./types";
import bs58 from "bs58";
export function bufToBase58(buf?: Buffer | Uint8Array): string | undefined {
  if (!buf) return undefined;
  return bs58.encode(Buffer.from(buf));
}

export function bufArrayToBase58(arr: readonly (Buffer | Uint8Array)[]): string[] {
  return arr.map((b) => bs58.encode(Buffer.from(b)));
}

function parseInstruction(ix: RabbitInstructionRaw, accountKeys: string[]): ParsedInstruction {
  return {
    programId: accountKeys[ix.programIdIndex],
    accounts: Array.from(ix.accounts).map((i) => accountKeys[i]),
    dataBase64: Buffer.from(ix.data).toString("base64"),
  };
}
function parseMessage(message: RabbitMessageRaw): ParsedMessage {
  const accountKeys = bufArrayToBase58(message.accountKeys);

  return {
    header: message.header,
    accountKeys,
    recentBlockhash: bufToBase58(message.recentBlockhash)!,
    instructions: message.instructions.map((ix) => parseInstruction(ix, accountKeys)),
    versioned: message.versioned,
    addressTableLookups: message.addressTableLookups,
  };
}

function parseTransaction(tx: RabbitTransactionEnvelope): ParsedTransaction {
  return {
    signature: bufToBase58(tx.signature)!,
    isVote: tx.isVote,
    index: tx.index,
    transaction: {
      signatures: bufArrayToBase58(tx.transaction.signatures),
      message: parseMessage(tx.transaction.message),
    },
  };
}

export function parseRabbitStreamEvent(event: RabbitStreamEvent): ParsedRabbitEvent | null {
  if (!event.transaction?.transaction) return null;

  return {
    transaction: parseTransaction(event.transaction.transaction),
    slot: Number(event.transaction.slot),
    createdAt: event.createdAt,
  };
}

export function txTouchesMint(tx: ParsedTransaction, mint: string): boolean {
  return tx.transaction.message.accountKeys.includes(mint);
}

export function txTouchesMintRaw(accountKeys: readonly Uint8Array[], target: Uint8Array): boolean {
  for (const key of accountKeys) {
    if (key.length !== target.length) continue;

    // fast byte compare
    let match = true;
    for (let i = 0; i < 32; i++) {
      if (key[i] !== target[i]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}
