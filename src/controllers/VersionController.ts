import { Request, Response } from 'express';
import { BaseController } from './BaseController';

export class VersionController extends BaseController {
  constructor() {
    super('/version');
  }

  protected initRoutes() {
    this.router.get(`${this.path}`, this.getVersion.bind(this));
  }

  private async getVersion(req: Request, res: Response) {
    try {
      this.sendResponse(res, { version: '1.0', author: 'mufanh' });
    } catch (error) {
      this.sendError(res, error);
    }
  }
}
