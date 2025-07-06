import { config } from './env';
import { SuiClient } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { fromBase64 } from '@mysten/sui/utils';

const keypair = Ed25519Keypair.fromSecretKey(fromBase64(config.PRIVATE_KEY).slice(1));
const client = new SuiClient({ url: config.rpc });

export { keypair as SUI_KEY_PAIR, client as SUI_CLIENT };
