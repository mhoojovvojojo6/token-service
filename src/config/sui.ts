import { config } from './env';
import { SuiClient } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { fromBase64 } from '@mysten/sui/utils';
import { appLogger } from '../logger/logger';

function loadKeyPairByPrivateKey(privateKey: string): Ed25519Keypair | undefined {
    try {
        return Ed25519Keypair.fromSecretKey(privateKey);
    } catch(error) {
        return undefined;
    }
}

function loadKeyPairByBase64PrivateKey(privateKey: string): Ed25519Keypair | undefined {
    try {
        return Ed25519Keypair.fromSecretKey(fromBase64(privateKey).slice(1));
    } catch(error) {
        return undefined;
    }
}

const loadKeyPair = loadKeyPairByPrivateKey(config.PRIVATE_KEY) || loadKeyPairByBase64PrivateKey(config.PRIVATE_KEY);
if (loadKeyPair == undefined) {
    throw new Error(`私钥格式不正确，加载失败`);
}
const keypair = loadKeyPair as Ed25519Keypair;
if (config.env === 'development') {
    appLogger.debug(`加载账户私钥，地址:${keypair.getPublicKey().toSuiAddress()}`);
}

const client = new SuiClient({ url: config.rpc });

export { keypair as SUI_KEY_PAIR, client as SUI_CLIENT };
