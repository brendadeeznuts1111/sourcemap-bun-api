import Joi from 'joi';

export const createBetSchema = Joi.object({
  bet_group_id: Joi.number().integer().positive().allow(null),
  player_id: Joi.number().integer().positive().required(),
  agent_id: Joi.number().integer().positive().allow(null),
  event_id: Joi.number().integer().positive().required(),
  bet_id: Joi.string().max(255).required(),
  free_bet_id: Joi.string().max(255).allow(null),
  group_kind: Joi.string().max(100).allow(null),
  group_name: Joi.string().max(255).allow(null),
  state: Joi.string().valid('pending', 'won', 'lost', 'cancelled', 'settled').default('pending'),
  sport_id: Joi.number().integer().positive().required(),
  market: Joi.string().max(255).required(),
  wager_amount: Joi.number().positive().precision(2).required(),
  odds: Joi.number().positive().precision(3).required(),
  potential_payout: Joi.number().positive().precision(2).allow(null),
  grade_time: Joi.date().required(),
  bet_time: Joi.date().required(),
  time_until_score: Joi.number().integer().min(0).default(0)
});

export const updateBetSchema = Joi.object({
  bet_group_id: Joi.number().integer().positive().allow(null),
  player_id: Joi.number().integer().positive(),
  agent_id: Joi.number().integer().positive().allow(null),
  event_id: Joi.number().integer().positive(),
  bet_id: Joi.string().max(255),
  free_bet_id: Joi.string().max(255).allow(null),
  group_kind: Joi.string().max(100).allow(null),
  group_name: Joi.string().max(255).allow(null),
  state: Joi.string().valid('pending', 'won', 'lost', 'cancelled', 'settled'),
  sport_id: Joi.number().integer().positive(),
  market: Joi.string().max(255),
  wager_amount: Joi.number().positive().precision(2),
  odds: Joi.number().positive().precision(3),
  potential_payout: Joi.number().positive().precision(2),
  grade_time: Joi.date(),
  bet_time: Joi.date(),
  time_until_score: Joi.number().integer().min(0)
}).min(1); // At least one field must be provided for update

export const betFiltersSchema = Joi.object({
  date_from: Joi.date().allow(null),
  date_to: Joi.date().allow(null).when('date_from', {
    is: Joi.exist(),
    then: Joi.date().min(Joi.ref('date_from')).messages({
      'date.min': 'date_to must be after or equal to date_from'
    })
  }),
  date_type: Joi.string().valid('grade_time', 'bet_time').default('grade_time'),
  player_id: Joi.number().integer().positive().allow(null),
  agent_id: Joi.number().integer().positive().allow(null),
  event_id: Joi.number().integer().positive().allow(null),
  bet_id: Joi.string().max(255).allow(null),
  bet_group_id: Joi.number().integer().positive().allow(null),
  free_bet_id: Joi.string().max(255).allow(null),
  group_kind: Joi.string().max(100).allow(null),
  group_name: Joi.string().max(255).allow(null),
  state: Joi.string().valid('all', 'pending', 'won', 'lost', 'cancelled', 'settled').default('all'),
  sport_id: Joi.number().integer().positive().allow(null),
  market: Joi.string().valid('all').allow(null).default('all'),
  min_wager: Joi.number().positive().precision(2).default(0),
  max_time_until_score: Joi.number().integer().min(0).default(0)
});

export const betQuerySchema = Joi.object({
  page: Joi.number().integer().positive().default(1),
  limit: Joi.number().integer().positive().max(1000).default(50),
  sortBy: Joi.string().valid('id', 'bet_id', 'player_id', 'wager_amount', 'odds', 'potential_payout', 'grade_time', 'bet_time', 'created_at').default('created_at'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  filters: betFiltersSchema
});

export const betIdSchema = Joi.object({
  id: Joi.number().integer().positive().required()
});

export const betIdParamSchema = Joi.object({
  betId: Joi.string().max(255).required()
});

export const updateBetStateSchema = Joi.object({
  state: Joi.string().valid('pending', 'won', 'lost', 'cancelled', 'settled').required()
});

export const searchBetsSchema = Joi.object({
  query: Joi.string().min(1).max(255).required(),
  limit: Joi.number().integer().positive().max(100).default(20)
});

// Bet Groups validation schemas
export const createBetGroupSchema = Joi.object({
  name: Joi.string().max(255).allow(null),
  kind: Joi.string().max(100).required(),
  player_id: Joi.number().integer().positive().required(),
  total_wager: Joi.number().positive().precision(2).default(0),
  total_potential_payout: Joi.number().positive().precision(2).default(0),
  state: Joi.string().valid('pending', 'won', 'lost', 'cancelled', 'settled').default('pending')
});

export const updateBetGroupSchema = Joi.object({
  name: Joi.string().max(255).allow(null),
  kind: Joi.string().max(100),
  player_id: Joi.number().integer().positive(),
  total_wager: Joi.number().positive().precision(2),
  total_potential_payout: Joi.number().positive().precision(2),
  state: Joi.string().valid('pending', 'won', 'lost', 'cancelled', 'settled')
}).min(1);

export const betGroupIdSchema = Joi.object({
  id: Joi.number().integer().positive().required()
});

export const playerIdSchema = Joi.object({
  playerId: Joi.number().integer().positive().required()
});

