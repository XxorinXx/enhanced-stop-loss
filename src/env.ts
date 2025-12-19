import "dotenv/config";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { z } from "zod";

/** Define all environment variables your server expects */
const EnvSchema = z.object({
  PORT: z.coerce.number().default(8787),
  HELIUS_API_KEY: z.string(),
  SELLER_PRIVATE_KEY: z.string(),
  FRONT_RUNNER_PRIVATE_KEY: z.string(),
  NOZOMI_API_KEY: z.string(),
  JITO_UUID: z.string(),
  RABBIT_STREAM_KEY: z.string(),
});

/** Parse & validate */
const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.format());
  process.exit(1);
}

export const {
  PORT,
  HELIUS_API_KEY,
  RABBIT_STREAM_KEY,
  FRONT_RUNNER_PRIVATE_KEY,
  SELLER_PRIVATE_KEY,
  NOZOMI_API_KEY,
  JITO_UUID,
} = parsed.data;
