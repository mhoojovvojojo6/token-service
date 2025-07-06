// 代币配置
export interface TokenConfig {
  symbol: string;
  decimals: number;
  name: string;
  description: string;
  icon: string;
  // 初始发行量
  initialSupply: number;
  // 初始所属者
  initialOwner: string;
}
