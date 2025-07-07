import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from '../config/env';
import { appLogger } from '../logger/logger';

export class Server {
  private app: express.Application;
  private port: number;

  constructor(appInit: { port: number; middlewares: any; controllers: any }) {
    this.app = express();
    this.port = appInit.port;

    this.middlewares(appInit.middlewares);
    this.routes(appInit.controllers);
    this.info();
  }

  private middlewares(middlewares: any[]) {
    this.app.use(cors());
    this.app.use(helmet());
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(morgan('dev'));

    middlewares.forEach((middleware) => {
      this.app.use(middleware);
    });
  }

  private routes(controllers: any[]) {
    controllers.forEach((controller) => {
      this.app.use('/api', controller.router);
    });
  }

  private info() {
    if (config.mode === 'NO_PUBLISH') {
      appLogger.info(`当前工作模式为${config.mode}，生成代币合约并编译，然后返回编译后的合约信息`);
    } else {
      appLogger.info(`当前工作模式为${config.mode}，生成代币合约并编译，最终会发布合约，返回发布到链上的信息`);
    }
  }

  public listen() {
    this.app.listen(this.port, () => {
      appLogger.info(`Server running on port ${this.port} in ${config.env} mode`);
    });
  }
}
