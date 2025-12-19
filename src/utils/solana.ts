import { ComputeBudgetProgram } from "@solana/web3.js";
import bs58 from "bs58";
import z from "zod";

export const Base58Z = ({
  regex_error = "The string is not a Base58",
}: {
  regex_error?: string | undefined;
} = {}) =>
  z
    .string()
    .regex(/^[1-9A-HJ-NP-Za-km-z]+$/, regex_error)
    .brand<"Base58">();

export type Base58 = z.infer<ReturnType<typeof Base58Z>>;

export const zAddress = Base58Z({
  regex_error: "Invalid Solana address",
}).refine(
  (value) => {
    try {
      return bs58.decode(value).length === 32;
    } catch {
      return false;
    }
  },
  { message: "Invalid Solana address" }
);
export type Address = z.infer<typeof zAddress>;

export function getCuInstructions({ limit = 1_200_000, price = 1_200_000 } = {}) {
  return [
    ComputeBudgetProgram.setComputeUnitLimit({ units: limit }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: price }),
  ];
}
