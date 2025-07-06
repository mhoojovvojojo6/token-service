import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: toNumberOrDefault(process.env.PORT, 3000),
  TOKEN_CONTRACT_TMP_PATH: process.env.TOKEN_CONTRACT_TMP_PATH || '/tmp',
  rpc: process.env.RPC!,
  PRIVATE_KEY: process.env.PRIVATE_KEY!,
};

function toNumberOrDefault(str: string | undefined, defaultValue: number): number {
  if (str == undefined) {
    return defaultValue;
  }
  const num = Number(str);
  return isNaN(num) ? defaultValue : num;
}
