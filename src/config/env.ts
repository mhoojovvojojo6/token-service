import * as dotenv from 'dotenv';

dotenv.config();

const mode = process.env.MODE;
if (mode !== 'NO_PUBLISH' && mode !== 'PUBLISH') {
  throw new Error(`非法的工作模式${mode}`);
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  mode,
  port: toNumberOrDefault(process.env.PORT, 3000),
  TOKEN_CONTRACT_TMP_PATH: process.env.TOKEN_CONTRACT_TMP_PATH || '/tmp',
  rpc: mode === 'PUBLISH' ? process.env.RPC! : 'NO_RPC',
  PRIVATE_KEY: mode === 'PUBLISH' ? process.env.PRIVATE_KEY! : 'NO_PRIVATE_KEY',
  HTTP_PROXY: process.env.HTTP_PROXY,
  HTTPS_PROXY: process.env.HTTPS_PROXY
};

function toNumberOrDefault(str: string | undefined, defaultValue: number): number {
  if (str == undefined) {
    return defaultValue;
  }
  const num = Number(str);
  return isNaN(num) ? defaultValue : num;
}
