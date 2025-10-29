import { Router } from 'express';
import workflowRoutes from './workflow-routes';
import sportsRoutes from './sports-routes';
import betsRoutes from './bets-routes';
import partnerPreferencesRoutes from './partner-preferences-routes';

const router = Router();

// Mount workflow routes
router.use('/', workflowRoutes);

// Mount sports routes
router.use('/', sportsRoutes);

// Mount bets routes
router.use('/bets', betsRoutes);

// Mount partner preferences routes
router.use('/partnerPreferences', partnerPreferencesRoutes);

export { router as apiRouter };
