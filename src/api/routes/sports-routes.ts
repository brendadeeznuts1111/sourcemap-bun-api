import { Router } from 'express';
import { AuthenticatedRequest, requireRole, requirePermission } from '../middleware/auth-middleware';
import { SportsController } from '../controllers/sports-controller';
import {
  validateSportCreation,
  validateSportUpdate,
  validateSportsQuery,
  validateSportsSearch
} from '../validation/sports-validation';
import { asyncHandler } from '../utils/async-handler';

const router = Router();
const sportsController = new SportsController();

// Sports listing and search routes (read-only)
router.get(
  '/sports',
  requirePermission(['sports:read']),
  validateSportsQuery,
  asyncHandler(sportsController.getSports)
);

router.get(
  '/sports/active',
  requirePermission(['sports:read']),
  asyncHandler(sportsController.getActiveSports)
);

router.get(
  '/sports/search',
  requirePermission(['sports:read']),
  validateSportsSearch,
  asyncHandler(sportsController.searchSports)
);

router.get(
  '/sports/category/:category',
  requirePermission(['sports:read']),
  asyncHandler(sportsController.getSportsByCategory)
);

// Individual sport routes
router.get(
  '/sports/:id',
  requirePermission(['sports:read']),
  asyncHandler(sportsController.getSportById)
);

// Sports management routes (require higher permissions)
router.post(
  '/sports',
  requireRole(['admin', 'manager']),
  requirePermission(['sports:create']),
  validateSportCreation,
  asyncHandler(sportsController.createSport)
);

router.put(
  '/sports/:id',
  requireRole(['admin', 'manager']),
  requirePermission(['sports:update']),
  validateSportUpdate,
  asyncHandler(sportsController.updateSport)
);

// Sports activation/deactivation routes
router.patch(
  '/sports/:id/deactivate',
  requireRole(['admin', 'manager']),
  requirePermission(['sports:update']),
  asyncHandler(sportsController.deactivateSport)
);

router.patch(
  '/sports/:id/activate',
  requireRole(['admin', 'manager']),
  requirePermission(['sports:update']),
  asyncHandler(sportsController.activateSport)
);

// Sports statistics route
router.get(
  '/sports-stats',
  requirePermission(['sports:read']),
  asyncHandler(sportsController.getSportsStatistics)
);

export default router;

