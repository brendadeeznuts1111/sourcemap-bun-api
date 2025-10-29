import { Router } from 'express';
import { PartnerPreferencesController } from '../controllers/partner-preferences-controller';
import { validateRequest } from '../middleware/validation-middleware';
import { authMiddleware } from '../middleware/auth-middleware';
import {
  createPartnerPreferencesSchema,
  updatePartnerPreferencesSchema,
  partnerPreferencesQuerySchema,
  partnerPreferencesIdSchema,
  partnerIdSchema,
  jurisdictionSchema,
  betValidationSchema
} from '../validation/partner-preferences-validation';

const router = Router();
const partnerPreferencesController = new PartnerPreferencesController();

// Apply authentication to all partner preferences routes
router.use(authMiddleware);

// Partner preferences CRUD routes
router.post('/',
  validateRequest(createPartnerPreferencesSchema),
  partnerPreferencesController.createPartnerPreferences.bind(partnerPreferencesController)
);

router.get('/',
  validateRequest(partnerPreferencesQuerySchema, 'query'),
  partnerPreferencesController.getPartnerPreferences.bind(partnerPreferencesController)
);

router.get('/:id',
  validateRequest(partnerPreferencesIdSchema, 'params'),
  partnerPreferencesController.getPartnerPreferencesById.bind(partnerPreferencesController)
);

router.put('/:id',
  validateRequest(partnerPreferencesIdSchema, 'params'),
  validateRequest(updatePartnerPreferencesSchema),
  partnerPreferencesController.updatePartnerPreferences.bind(partnerPreferencesController)
);

router.delete('/:id',
  validateRequest(partnerPreferencesIdSchema, 'params'),
  partnerPreferencesController.deletePartnerPreferences.bind(partnerPreferencesController)
);

// Partner-specific routes
router.get('/partner/:partnerId',
  validateRequest(partnerIdSchema, 'params'),
  partnerPreferencesController.getPartnerPreferencesByPartnerId.bind(partnerPreferencesController)
);

router.put('/partner/:partnerId',
  validateRequest(partnerIdSchema, 'params'),
  validateRequest(updatePartnerPreferencesSchema),
  partnerPreferencesController.updatePartnerPreferencesByPartnerId.bind(partnerPreferencesController)
);

// Jurisdiction-based routes
router.get('/jurisdiction/:jurisdiction',
  validateRequest(jurisdictionSchema, 'params'),
  partnerPreferencesController.getPartnerPreferencesByJurisdiction.bind(partnerPreferencesController)
);

// Active partners routes
router.get('/active/all',
  partnerPreferencesController.getActivePartnerPreferences.bind(partnerPreferencesController)
);

// Activation/Deactivation routes
router.patch('/:id/activate',
  validateRequest(partnerPreferencesIdSchema, 'params'),
  partnerPreferencesController.activatePartner.bind(partnerPreferencesController)
);

router.patch('/:id/deactivate',
  validateRequest(partnerPreferencesIdSchema, 'params'),
  partnerPreferencesController.deactivatePartner.bind(partnerPreferencesController)
);

// Statistics and analytics
router.get('/stats/overview',
  partnerPreferencesController.getPartnerPreferencesStatistics.bind(partnerPreferencesController)
);

// Business logic routes
router.post('/validate-bet-limits',
  validateRequest(betValidationSchema),
  partnerPreferencesController.validatePartnerBetLimits.bind(partnerPreferencesController)
);

router.post('/check-auto-approval',
  validateRequest(betValidationSchema),
  partnerPreferencesController.checkAutoApprovalEligibility.bind(partnerPreferencesController)
);

// Preferred sports for partner
router.get('/partner/:partnerId/preferred-sports',
  validateRequest(partnerIdSchema, 'params'),
  partnerPreferencesController.getPreferredSportsForPartner.bind(partnerPreferencesController)
);

export default router;
