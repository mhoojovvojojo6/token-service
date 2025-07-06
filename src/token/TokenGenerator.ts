/**
 * Sui 的 coin::create_currency 只能为每种类型 T 创建一次代币。
 * 每个代币类型（如 MY_COIN）都需要一个独立的 struct，且只能创建一次(OTW)。
 * 你不能用同一个 struct 多次调用 create_currency，也不能用“字符串”动态生成类型。
 * Move 语言的类型系统是静态的，不能像 EVM 那样用工厂合约动态生成新类型。
 * 你不能在运行时用字符串参数生成新的 struct 类型。
 * 只能在编译时写好所有 struct，然后用参数初始化。
 */
import * as fs from 'fs-extra';
import * as path from 'path';
import * as Handlebars from 'handlebars';
import { TokenConfig } from '../domain/TokenConfig';

class CodeGenerator {
  constructor() {
    // 注册自定义助手函数
    this.registerHelpers();
  }

  // 注册 Handlebars 助手函数
  private registerHelpers(): void {
    Handlebars.registerHelper('toUpperCase', (str: string) => {
      return str?.toUpperCase() || '';
    });
    Handlebars.registerHelper('toLowerCase', (str: string) => {
      return str?.toLowerCase() || '';
    });
  }

  async generate(templatePath: string, outputFilePath: string, tokenConfig: TokenConfig): Promise<void> {
    try {
      // 读取模板文件
      const templateContent = await fs.readFile(templatePath, 'utf8');

      // 编译模板
      const template = Handlebars.compile(templateContent);

      // 渲染模板
      const result = template(tokenConfig);

      // 确保输出目录存在
      await fs.ensureDir(path.dirname(outputFilePath));

      // 渲染并输出
      await fs.writeFile(outputFilePath, result, 'utf8');
    } catch (error) {
      throw error;
    }
  }
}

export async function generateToken(outputDir: string, tokenConfig: TokenConfig) {
  const generator = new CodeGenerator();
  // 生成token合约代码
  await generator.generate(
    path.join(__dirname, '../../token_template/sources/token.move.hbs'),
    path.join(outputDir, 'sources', tokenConfig.symbol.toLowerCase() + '.move'),
    tokenConfig,
  );
  // 生成Move.toml文件
  await generator.generate(
    path.join(__dirname, '../../token_template/Move.toml.hbs'),
    path.join(outputDir, 'Move.toml'),
    tokenConfig,
  );
}
