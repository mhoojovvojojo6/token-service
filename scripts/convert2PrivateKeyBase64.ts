import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { decodeSuiPrivateKey } from '@mysten/sui/cryptography';

import {question} from "readline-sync";

/**
 * 将助记词转换为本地存储在sui.keystore中的私钥Base64格式
 * @param mnemonic
 * @returns 
 */
async function convert2PrivateKeyBase64(mnemonic: string): Promise<{ address: string, privateKey: string, privateKeyBase64: string}> {
    try {
        const keypair = Ed25519Keypair.deriveKeypair(mnemonic);
        const parsedKeypair = decodeSuiPrivateKey(keypair.getSecretKey());
        const privateKeyBase64 = Buffer.concat([Buffer.from([0x00]), Buffer.from(parsedKeypair.secretKey)]).toString('base64');
        return { address: keypair.getPublicKey().toSuiAddress(), privateKey: keypair.getSecretKey(), privateKeyBase64 };
    } catch (error) {
        throw new Error(`助记词格式有问题，解析失败`);
    }
}

(async function () {
    const mnemonic = question("Please input your mnemonic:");
    try {
        const result = await convert2PrivateKeyBase64(mnemonic);
        console.log(`Sui address=${result.address}, privateKey=${result.privateKey}, privateKeyBase64=${result.privateKeyBase64}`);
    } catch (error) {
        console.log(`解析助记词异常，错误信息:${error instanceof Error ? error.message : error}`);
    }
})();
