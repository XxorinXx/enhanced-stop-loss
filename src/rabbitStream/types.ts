export interface RabbitInstructionRaw {
  programIdIndex: number;
  accounts: Uint8Array;
  data: Uint8Array;
}

export interface RabbitMessageRaw {
  header: {
    numRequiredSignatures: number;
    numReadonlySignedAccounts: number;
    numReadonlyUnsignedAccounts: number;
  };
  accountKeys: readonly Uint8Array[];
  recentBlockhash: Uint8Array;
  instructions: readonly RabbitInstructionRaw[];
  versioned: boolean;
  addressTableLookups: Uint8Array[];
}

export interface RabbitTransactionRaw {
  signatures: readonly Uint8Array[];
  message: RabbitMessageRaw;
}

export interface RabbitTransactionEnvelope {
  signature: Uint8Array;
  isVote: boolean;
  transaction: RabbitTransactionRaw;
  index: string;
}

export interface RabbitStreamEvent {
  transaction?: {
    transaction: RabbitTransactionEnvelope;
    slot: string;
  };
  createdAt: string;
}

/// PARSED

export interface ParsedInstruction {
  programId: string;
  accounts: string[];
  dataBase64: string;
}

export interface ParsedMessage {
  header: RabbitMessageRaw["header"];
  accountKeys: string[];
  recentBlockhash: string;
  instructions: ParsedInstruction[];
  versioned: boolean;
  addressTableLookups: unknown[];
}

export interface ParsedTransaction {
  signature: string;
  isVote: boolean;
  transaction: {
    signatures: string[];
    message: ParsedMessage;
  };
  index: string;
}

export interface ParsedRabbitEvent {
  transaction: ParsedTransaction;
  slot: number;
  createdAt: string;
}
