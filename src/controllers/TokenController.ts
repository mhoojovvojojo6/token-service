import { Request, Response } from 'express';
import { BaseController } from './BaseController';
import { generateToken } from '../token/TokenGenerator';
import * as path from 'path';
import { getCurrentDateString, generateCompactUUID, asyncRunCommand } from '../util';
import { config } from '../config/env';
import { TokenConfig } from 'src/domain/TokenConfig';
import { SUI_KEY_PAIR, SUI_CLIENT } from '../config/sui';
import { Transaction } from '@mysten/sui/transactions';
import { SuiTransactionBlockResponse, SuiObjectChange } from '@mysten/sui/client';
import { appLogger } from '../logger/logger';
import * as os from 'os';
import process from 'node:process';

// 发行TOKEN响应
interface PublishTokenResponse {
  owner: string;
  packageId: string;
  treasuryCapId: string;
  upgradeCapId: string;
  coinMetadataId: string;
  initialSupplyCoinId: string;
  contractTmpPath: string; // 合约临时生成文件目录，方便追溯使用
}

// 编译TOKEN合约响应
interface CompileTokenResponse {
  contractTmpPath: string; // 合约临时生成文件目录，方便追溯使用
  modules: number[][] | string[]; // 合约模块
  dependencies: string[]; // 合约依赖
}

// 校验sui地址
interface ValidationSuiAddressResult {
  valid: boolean;
  error?: string;
}

export class TokenController extends BaseController {
  constructor() {
    super('/token');
  }

  protected initRoutes() {
    this.router.post(`${this.path}/publish`, this.publishToken.bind(this));
    this.router.post(`${this.path}/compile`, this.compileToken.bind(this));
  }

  /**
   * 编译合约后直接返回编译后的合约信息，支持由前端连接钱包后主动发布合约
   * @param req
   * @param res
   */
  private async compileToken(req: Request, res: Response) {
    try {
      const { contractTmpPath, modules, dependencies } = await this.generateAndCompile(req, 'compile');
      let response: CompileTokenResponse = { contractTmpPath, modules, dependencies };
      this.sendResponse(res, response);
    } catch (error) {
      this.sendError(res, error);
    }
  }

  /**
   * 编译合约并发布
   *
   * @param req
   * @param res
   * @returns
   */
  private async publishToken(req: Request, res: Response) {
    if (config.mode === 'NO_PUBLISH') {
      this.sendError(res, new Error(`当前工作模式为NO_PUBLISH，无法发布代币合约`));
      return;
    }
    if (SUI_KEY_PAIR === 'NO_KEY_PAIR' || SUI_CLIENT === 'NO_CLIENT') {
      this.sendError(res, new Error(`发布合约的账户未初始化完成`));
      return;
    }

    try {
      const { tokenConfig, contractTmpPath, modules, dependencies } = await this.generateAndCompile(req, 'publish');
      // 2. 构建并发布交易
      const tx = new Transaction();
      const upgradeCap = tx.publish({ modules, dependencies });
      tx.transferObjects([upgradeCap], SUI_KEY_PAIR.getPublicKey().toSuiAddress());
      const result = await SUI_CLIENT.signAndExecuteTransaction({
        signer: SUI_KEY_PAIR,
        transaction: tx,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });
      if (config.env === 'development') {
        appLogger.debug(`代币合约发布结果:\n${JSON.stringify(result)}`);
      }

      if (result && result.effects && result.effects.status && result.effects.status.status === 'success') {
        this.sendResponse(res, this.parsePublishTokenResponse(tokenConfig, result, contractTmpPath));
      } else {
        this.sendError(res, new Error(`合约部署失败`));
      }
    } catch (error) {
      this.sendError(res, error);
    }
  }

  /**
   * 生成合约代码/编译
   * @param req
   * @returns
   */
  private async generateAndCompile(
    req: Request,
    opt: 'compile' | 'publish',
  ): Promise<{
    tokenConfig: TokenConfig;
    contractTmpPath: string;
    modules: number[][] | string[];
    dependencies: string[];
  }> {
    // 转为请求对象
    const tokenConfig: TokenConfig = this.buildTokenConfig(req.body, opt);
    // 随机生成一个目录，用于生成token项目
    const packagePath = path.join(config.TOKEN_CONTRACT_TMP_PATH, getCurrentDateString(), generateCompactUUID());
    generateToken(packagePath, tokenConfig);
    appLogger.info(`生成临时token合约工程，目录为:${packagePath}`);

    let proxyConfig: any = {};
    if (config.HTTPS_PROXY && config.HTTP_PROXY) {
      proxyConfig.HTTP_PROXY = config.HTTP_PROXY;
      proxyConfig.HTTPS_PROXY = config.HTTPS_PROXY;
    }

    try {
      const user = os.userInfo({ encoding: 'utf8' });
      if (process.setgid) {
        process.setgid(user.gid);
      }
      if (process.seteuid) {
        process.seteuid(user.uid);
      }
    } catch (error) {
      appLogger.warn(`切换用户异常,详细错误信息:${error}`);
    }

    // 编译发布合约
    // 1. 构建 Move 包
    const buildJson = await asyncRunCommand(
      'sui',
      ['move', 'build', '--dump-bytecode-as-base64', '--path', packagePath],
      {
        env: { ...process.env, ...proxyConfig },
        shell: '/bin/bash',
        timeout: 60000,
        killSignal: 'SIGKILL', // 强制终止
      },
    );
    const { modules, dependencies } = JSON.parse(buildJson);
    return { tokenConfig, contractTmpPath: packagePath, modules, dependencies };
  }

  /**
   * 解析发布合约的结果，获取重要对象地址和合约地址
   * @param tokenConfig
   * @param result
   * @returns
   */
  private parsePublishTokenResponse(
    tokenConfig: TokenConfig,
    result: SuiTransactionBlockResponse,
    contractTmpPath: string,
  ): PublishTokenResponse {
    // 代币合约
    let packageId;
    // Coin管理对象
    let treasuryCapId;
    // 合约升级对象
    let upgradeCapId;
    // Coin元数据
    let coinMetadataId;
    // 初始发行量Coin
    let initialSupplyCoinId;
    if (result.objectChanges) {
      for (const objectChange of result.objectChanges) {
        if (this.hasObjectId(objectChange) && objectChange.type == 'created') {
          if (objectChange.objectType === '0x2::package::UpgradeCap') {
            upgradeCapId = objectChange.objectId;
          }
          if (objectChange.objectType.startsWith('0x2::coin::TreasuryCap<')) {
            treasuryCapId = objectChange.objectId;
          }
          if (objectChange.objectType.startsWith('0x2::coin::CoinMetadata<')) {
            coinMetadataId = objectChange.objectId;
          }
          if (objectChange.objectType.startsWith('0x2::coin::Coin<')) {
            initialSupplyCoinId = objectChange.objectId;
          }
        }
        if (objectChange.type == 'published' && objectChange.packageId) {
          packageId = objectChange.packageId;
        }
      }
    }
    if (!packageId || !packageId.startsWith('0x')) {
      throw new Error(`代币合约packgeId非法，packageId:${packageId}`);
    }
    if (!treasuryCapId || !treasuryCapId.startsWith('0x')) {
      throw new Error(`代币管理对象TreasuryCap非法，treasuryCapId:${treasuryCapId}`);
    }
    if (!upgradeCapId || !upgradeCapId.startsWith('0x')) {
      throw new Error(`代币升级管理对象UpgradeCap非法，upgradeCapId:${upgradeCapId}`);
    }
    if (!coinMetadataId || !coinMetadataId.startsWith('0x')) {
      throw new Error(`代币元数据CoinMetadata非法，coinMetadataId:${coinMetadataId}`);
    }
    if (!initialSupplyCoinId || !initialSupplyCoinId.startsWith('0x')) {
      throw new Error(`代币发行量对象Coin非法，initialSupplyCoinId:${initialSupplyCoinId}`);
    }
    const response: PublishTokenResponse = {
      owner: tokenConfig.initialOwner,
      packageId,
      treasuryCapId,
      upgradeCapId,
      coinMetadataId,
      initialSupplyCoinId,
      contractTmpPath,
    };
    return response;
  }

  /**
   * 判断是否是合法的对象
   * @param change
   * @returns
   */
  private hasObjectId(change: SuiObjectChange): change is Extract<SuiObjectChange, { objectId: string }> {
    return change.type !== 'published';
  }

  /**
   *
   * @param requestBody 解析请求对象
   */
  private buildTokenConfig(requestBody: any, opt: 'compile' | 'publish'): TokenConfig {
    if (
      requestBody == undefined ||
      typeof requestBody.symbol !== 'string' ||
      typeof requestBody.decimals !== 'number' ||
      typeof requestBody.name !== 'string' ||
      typeof requestBody.description !== 'string' ||
      typeof requestBody.icon !== 'string' ||
      typeof requestBody.initialSupply !== 'number'
    ) {
      throw new Error('非法的Token发布请求报文');
    }

    if (config.mode === 'PUBLISH' && typeof requestBody.initialOwner !== 'string' && opt === 'publish') {
      throw new Error('工作模式为PUBLISH，则initialOwner必填');
    }

    const request = requestBody as TokenConfig;
    // 校验各个参数
    if (!/^[A-Z]+$/.test(request.symbol)) {
      throw new Error(`Token符号symbol必须全为大写字母`);
    }
    if (request.decimals < 0) {
      throw new Error(`Token精度decimals必须为非负数`);
    }
    if (request.name.trim().length == 0 || request.description.trim().length == 0) {
      throw new Error(`Token的名称name和描述description必须为非空字符串`);
    }
    if (!/^https:\/\/.+\/.+(\.(png|jpg|jpeg|gif|svg|webp|ico))$/i.test(request.icon)) {
      throw new Error(`Token的图标地址必须https的图标文件地址，仅支持png/jpg/jpeg/gif/svg/webp/ico`);
    }
    if (request.initialSupply < 0) {
      throw new Error(`Token发行量initialSupply必须为非负数`);
    }

    // 校验initialOwner地址格式
    if (typeof request.initialOwner === 'string') {
      const validateResult = this.validateSuiAddress(request.initialOwner);
      if (!validateResult.valid) {
        throw new Error(`Token所属Owner地址格式，${validateResult.error}`);
      }
    }
    return request;
  }

  private validateSuiAddress(address: string): ValidationSuiAddressResult {
    if (typeof address !== 'string') {
      return { valid: false, error: '输入不是字符串类型' };
    }

    if (!address.startsWith('0x')) {
      return { valid: false, error: "Sui地址必须以'0x'开头" };
    }

    const hexChars = address.slice(2);
    if (hexChars.length === 0) {
      return { valid: false, error: '地址缺少十六进制字符' };
    }

    if (hexChars.length > 64) {
      return { valid: false, error: '地址的十六进制部分超出最大长度 (64 字符)' };
    }

    if (!/^[0-9a-fA-F]+$/.test(hexChars)) {
      return { valid: false, error: '地址包含非法字符（必须是十六进制字符）' };
    }
    return { valid: true };
  }
}
