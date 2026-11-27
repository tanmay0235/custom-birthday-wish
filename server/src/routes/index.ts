import { Router } from 'express';
import { authRouter } from './auth.routes';
import { progressRouter } from './progress.routes';
import { statusRouter } from './status.routes';
import { wishRouter } from './wish.routes';

export const apiRouter = Router();

apiRouter.use(statusRouter);
apiRouter.use(authRouter);
apiRouter.use(progressRouter);
apiRouter.use(wishRouter);
