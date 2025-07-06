import { config } from './config/env';
import { Server } from './app/server';
import { VersionController } from './controllers/VersionController';
import { TokenController } from './controllers/TokenController';
import { errorHandler } from './middlewares/errorHandler';
import { generateTraceId } from './middlewares/generateTraceId';
import { requestLogger, responseLogger } from './logger/logger';

const server = new Server({
  port: config.port,
  middlewares: [generateTraceId, requestLogger, responseLogger, errorHandler],
  controllers: [new VersionController(), new TokenController()],
});

server.listen();
