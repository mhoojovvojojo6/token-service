# 基础镜像
FROM node:22.17

# 设置工作目录
WORKDIR /app

# 安装生产环境依赖
COPY package*.json ./
RUN npm install --production

# 复制编译后的代码
COPY dist/ ./dist/

# 复制 PM2 配置
COPY ecosystem.config.js ./

# 复制.env文件
COPY .env ./

# 安装 PM2
RUN npm install -g pm2

# 暴露应用端口
EXPOSE 3000

# 使用 PM2 启动应用
CMD ["pm2-runtime", "start", "ecosystem.config.js", "--env", "production"]