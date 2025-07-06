import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';

// 日志级别配置
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// 根据环境设置日志级别
const level = () => {
  const isDevelopment = config.env === 'development';
  return isDevelopment ? 'debug' : 'info';
};

// 自定义日志格式
const format = winston.format.combine(
  // 添加时间戳
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  // 添加错误信息
  winston.format.errors({ stack: true }),
  // 转换为 JSON 格式
  winston.format.json(),
);

// 定义日志输出目标
const transports = [
  // 输出到控制台
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.errors({ stack: true }),
      winston.format.printf(
        (info) =>
          `[${info.timestamp}][${info.traceId === undefined ? '' : info.traceId}] ${info.level}: ${info.message}`,
      ),
    ),
  }),
  // 输出到每日滚动文件
  new DailyRotateFile({
    filename: 'logs/%DATE%-app.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d',
  }),
];

// 创建基础 logger 实例
const logger = winston.createLogger({
  level: level(),
  levels,
  format,
  transports,
});

// 扩展 logger 接口，添加自定义方法
interface AppLogger extends winston.Logger {
  withContext(context: Record<string, any>): AppLogger;
}

// 创建带有上下文的子 logger
const createContextLogger = (parent: winston.Logger, context: Record<string, any> = {}): AppLogger => {
  const childLogger = parent.child({ ...context });

  // 添加 withContext 方法
  (childLogger as AppLogger).withContext = (newContext) => {
    return createContextLogger(parent, { ...context, ...newContext });
  };

  return childLogger as AppLogger;
};

// 创建默认 logger
const appLogger = createContextLogger(logger);

const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const traceId = res.locals.traceId;
  // 将请求 ID 添加到响应头
  res.setHeader('X-TRACE-ID', traceId);

  // 创建带有请求上下文的 logger
  const requestLogger = appLogger.withContext({
    traceId,
    method: req.method,
    url: req.originalUrl,
  });

  // 将 logger 附加到请求对象
  (req as any).logger = requestLogger;

  // 记录请求开始
  if (req.method !== 'POST') {
    if (req.query) {
      requestLogger.info(`→ [${req.method} ${req.path}] ${JSON.stringify(req.query)}`);
    } else {
      requestLogger.info(`→ [${req.method} ${req.path}]`);
    }
  } else {
    if (req.body) {
      requestLogger.info(`→ [${req.method} ${req.path}] ${JSON.stringify(req.body)!}`);
    } else {
      requestLogger.info(`→ [${req.method} ${req.path}]`);
    }
  }

  // 记录请求结束
  res.on('finish', () => {
    requestLogger.info('Request completed', {
      statusCode: res.statusCode,
      responseTime: `${Date.now() - (req as any)._startTime}ms`,
      traceId,
    });
  });

  next();
};

const responseLogger = (req: Request, res: Response, next: NextFunction) => {
  const traceId = res.locals.traceId;
  const responseLogger = appLogger.withContext({
    traceId,
    method: req.method,
    url: req.originalUrl,
  });

  const send = res.send;
  res.send = function (...args: any) {
    if (args.length > 0) {
      // 此处判断是否为string，是调试时候发现的，可能这个中间件处理器在流程中多次执行，最后流转会转为string
      if (typeof args[0] === 'string') {
        if (res.statusCode === 200) {
          responseLogger.info(`  ↪ [${res.statusCode}]: ${args[0]}`);
        } else {
          responseLogger.warn(`  ↪ [${res.statusCode}]: ${args[0]}`);
        }
      }
    }
    send.call(res, ...args);
  } as any;
  next();
};

export { appLogger, requestLogger, responseLogger };
