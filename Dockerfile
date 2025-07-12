# 基础镜像
FROM node:22

# 设置工作目录
WORKDIR /app

# 下载sui可执行文件（下载压缩包，解压，复制所需文件，清理临时文件）
#RUN apk add --no-cache wget tar && \
#    wget -O sui.tgz https://github.com/MystenLabs/sui/releases/download/mainnet-v1.51.5/sui-mainnet-v1.51.5-ubuntu-x86_64.tgz && \
#    tar -xzf sui.tgz && \
#    cp /app/sui/sui /usr/local/bin/ && \
#    chmod +x /usr/local/bin/sui && \
#    rm -rf sui.tgz /app/*

# 按照上述下载太慢，本地直接下载并解压好了，存放路径为docker/download/sui，其中sui为可执行文件
COPY docker/download/sui /usr/local/bin/
RUN chmod +x /usr/local/bin/sui

# 安装生产环境依赖
COPY package*.json ./
RUN npm install --production

# 复制编译后的代码
COPY dist/ ./dist/

# 复制 PM2 配置
COPY ecosystem.config.js ./

# 安装 PM2
RUN npm install -g pm2

# 暴露应用端口
EXPOSE 3000

# 使用 PM2 启动应用
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]