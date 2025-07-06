import { Response, Router } from 'express';

export abstract class BaseController {
  public router: Router;
  public path: string;

  constructor(path: string) {
    this.path = path;
    this.router = Router();
    this.initRoutes();
  }

  protected abstract initRoutes(): void;

  protected sendResponse(res: Response, data: any, statusCode = 200) {
    res.status(statusCode).json({
      success: true,
      data,
    });
  }

  protected sendError(res: Response, error: any, statusCode = 500) {
    res.status(statusCode).json({
      success: false,
      error: error.message || 'Internal Server Error',
    });
  }
}
