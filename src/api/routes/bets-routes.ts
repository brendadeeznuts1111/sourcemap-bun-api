import { Router } from 'express';
import { BetsController } from '../controllers/bets-controller';
import { validateRequest } from '../middleware/validation-middleware';
import { authMiddleware } from '../middleware/auth-middleware';
import {
  createBetSchema,
  updateBetSchema,
  betQuerySchema,
  betIdSchema,
  betIdParamSchema,
  updateBetStateSchema,
  searchBetsSchema,
  createBetGroupSchema,
  updateBetGroupSchema,
  betGroupIdSchema,
  playerIdSchema
} from '../validation/bets-validation';

const router = Router();
const betsController = new BetsController();

// Apply authentication to all bet routes
router.use(authMiddleware);

// Individual bet routes
router.post('/',
  validateRequest(createBetSchema),
  betsController.createBet.bind(betsController)
);

router.get('/',
  validateRequest(betQuerySchema, 'query'),
  betsController.getBets.bind(betsController)
);

router.get('/:id',
  validateRequest(betIdSchema, 'params'),
  betsController.getBetById.bind(betsController)
);

router.put('/:id',
  validateRequest(betIdSchema, 'params'),
  validateRequest(updateBetSchema),
  betsController.updateBet.bind(betsController)
);

router.delete('/:id',
  validateRequest(betIdSchema, 'params'),
  betsController.deleteBet.bind(betsController)
);

// Bet by bet_id (string identifier)
router.get('/by-bet-id/:betId',
  validateRequest(betIdParamSchema, 'params'),
  betsController.getBetByBetId.bind(betsController)
);

// Update bet state
router.patch('/:id/state',
  validateRequest(betIdSchema, 'params'),
  validateRequest(updateBetStateSchema),
  betsController.updateBetState.bind(betsController)
);

// Search bets
router.get('/search',
  validateRequest(searchBetsSchema, 'query'),
  betsController.searchBets.bind(betsController)
);

// Statistics
router.get('/stats',
  validateRequest(betQuerySchema, 'query'),
  betsController.getBetsStatistics.bind(betsController)
);

// Bet Groups routes
router.post('/groups',
  validateRequest(createBetGroupSchema),
  betsController.createBetGroup.bind(betsController)
);

router.get('/groups/player/:playerId',
  validateRequest(playerIdSchema, 'params'),
  betsController.getBetGroupsByPlayer.bind(betsController)
);

router.get('/groups/:id',
  validateRequest(betGroupIdSchema, 'params'),
  betsController.getBetGroupById.bind(betsController)
);

router.put('/groups/:id',
  validateRequest(betGroupIdSchema, 'params'),
  validateRequest(updateBetGroupSchema),
  betsController.updateBetGroup.bind(betsController)
);

router.delete('/groups/:id',
  validateRequest(betGroupIdSchema, 'params'),
  betsController.deleteBetGroup.bind(betsController)
);

export default router;
