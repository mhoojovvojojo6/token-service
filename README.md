# RESTful API Node Server For Sui Token Publish

专为 Sui 区块链生态打造的开源项目，本 Node.js 服务器基于 RESTful API 架构，旨在为开发者和项目方提供**一站式、自动化的 Sui Token 发行解决方案**。无需深入掌握复杂的合约开发细节，通过简洁的 API 调用或直观的前端交互，即可快速完成 Token 发行全流程。

## 🌟 项目亮点

*   **零门槛发行**：无需精通 Sui 合约开发，简单几步即可完成 Token 创建。

*   **全自动化流程**：从合约生成到部署发布，后台一站式处理。

*   **绝对资产安全**：Token 所有权直接归属指定地址，杜绝权限风险。

*   **开源可扩展**：开放源代码，支持开发者自由定制、扩展功能。

## 🛠️ 核心功能

1.  **参数化 Token 配置**：用户可灵活提交 Token 关键信息，包括：

*   **标识属性**：Token 符号、名称、精度、图标

*   **描述与说明**：详细的 Token 功能及应用场景描述

*   **发行要素**：初始发行量设定

*   **权限核心**：指定 Token 合约所有者（owner）地址

2.  **智能合约自动化生成**：服务后台基于输入参数，**动态生成定制化 Sui 合约工程**，涵盖 Token 核心逻辑与功能。

3.  **全流程合约管理**：自动完成合约编译、部署发布，且合约生成的所有 Token 及对象**所有权即时归属用户指定的 owner**，从技术架构层面确保资产控制权安全，杜绝权限滥用风险。

## 🚀 技术优势

*   **便捷高效**：RESTful API 设计降低使用门槛，支持快速集成至各类应用场景。

*   **安全可靠**：区块链去中心化特性结合严谨的权限分配机制，保障 Token 发行全程透明、可追溯。

*   **开源生态**：开放源代码，便于开发者二次开发、扩展功能，共同推动 Sui 生态繁荣发展。

##  📖 快速入门


### 1. 环境准备与配置&#xA;

在启动项目前，请完成环境变量配置。`.env`文件需手动创建（该文件未纳入 Git 版本控制，以保障私钥安全）。以下为核心配置项说明：

| 配置项&#xA;                  | 描述&#xA;                                    | 默认值&#xA;     |
| ------------------------- | ------------------------------------------ | ------------ |
| `MODE`                    | 工作模式，包含2种：`PUBLISH`/`NO_PUBLISH`，工作模式`NO_PUBLISH`支持:生成并编译合约，返回给前端，让前端连接钱包发布合约（推荐）；工作模式`PUBLISH`支持：生成并编译合约，然后发布合约上链，同时也支持`NO_PUBLISH`的编译合约并返回编译后的信息。&#xA; | 无（必填）&#xA;      |
| `PORT`                    | 服务启动端口号&#xA;                               | `3000`       |
| `SUI_RPC_URL`             | Sui 网络的 RPC 节点地址，用于与区块链网络交互&#xA;           | 无（工作模式为`PUBLISH`时必填，工作模式为`NO_PUBLISH`则参数无效）&#xA;   |
| `PRIVATE_KEY`             | 拥有 SUI 代币的账户私钥，用于签署合约部署及 Token 发行交易&#xA;   | 无（工作模式为`PUBLISH`时必填，工作模式为`NO_PUBLISH`则参数无效）&#xA;   |
| `TOKEN_CONTRACT_TMP_PATH` | 动态生成的 Token 合约工程临时存储目录，用于保存编译前的合约代码文件&#xA; | `/tmp` |

**示例 **`.env`** 文件内容**：

- 工作模式`PUBLISH`举例

```
PORT=3000
MODE=PUBLISH
SUI_RPC_URL=https://fullnode.testnet.sui.io:443
PRIVATE_KEY=XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TOKEN_CONTRACT_TMP_PATH=/tmp
```

- 工作模式`NO_PUBLISH`举例

```
PORT=3000
MODE=NO_PUBLISH
TOKEN_CONTRACT_TMP_PATH=/tmp
```

### 2. 安装依赖&#xA;

通过 `npm` 安装项目所需依赖：

```
npm install
```
### 3. 启动开发环境&#xA;

在开发模式下启动服务，支持实时调试与热重载：

```
npm run dev
```

### 4. 验证服务启动状态&#xA;

通过以下命令检查服务是否正常运行，若成功响应版本信息，则说明服务已启动：

```
curl http://127.0.0.1:3000/api/version
```

### 5. 测试核心 Token 发行功能&#xA;

- 工作模式`PUBLISH`发行

使用 `curl` 模拟 HTTP 请求，测试 Token 发行 API：

```
curl -X POST http://127.0.0.1:3000/api/token/publish -H "Content-Type: application/json" -d '{"symbol":"USDX","decimals":0,"name":"USDX","description":"USDX","icon":"https://img.bgstatic.com/multiLang/coinPriceLogo/ae0e28b6052889bc2a46c4acd0ab44f51711213630630.png", "initialSupply":1000,"initialOwner":"0xbb0015a63dd23a3b4f9de7e350baa6124330c8a214ad7932e29d88379b618bc7"}'
```

响应将包含 Token 合约地址及发行状态等信息，可据此验证服务核心功能是否正常。

- 工作模式`NO_PUBLISH`返回编译后信息

注意：如果使用`NO_PUBLISH`工作模式，则`initialOwner`参数可以不填，这样合约部署后，所属权在发布合约的账户下面。

```
curl -X POST http://127.0.0.1:3000/api/token/compile -H "Content-Type: application/json" -d '{"symbol":"USDX","decimals":0,"name":"USDX","description":"USDX","icon":"https://img.bgstatic.com/multiLang/coinPriceLogo/ae0e28b6052889bc2a46c4acd0ab44f51711213630630.png", "initialSupply":1000}'
```

### 6. 使用Docker部署

- 编译工程
```
npm run build
```

- 打包docker镜像

```
docker build -t token-service_suiv1.51.5 .
```

- 使用docker启动应用

其中nodejs服务启动后，部署合约时候，会下载合约依赖，因此支持代理，你可以根据情况是否添加代理配置。

```
docker run -d --name token-service \
    -p 3000:3000 \
    -v .env:/app/.env \
    token-service_suiv1.51.5
```

- 进入docker容器查看运行情况

```
docker exec -it token-service bash 
```