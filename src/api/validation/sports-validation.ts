import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AuthenticatedRequest } from '../middleware/auth-middleware';

// Sport creation validation
export const validateSportCreation = (req: AuthenticatedRequest, res: Response, next: NextFunction): void | Response => {
  const schema = Joi.object({
    id: Joi.number().integer().positive().required(),
    name: Joi.string().trim().min(1).max(100).required(),
    category: Joi.string().trim().max(50).optional()
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid sport data',
        details: error.details.map(detail => detail.message),
        timestamp: new Date().toISOString()
      }
    });
  }

  req.body = value;
  next();
};

// Sport update validation
export const validateSportUpdate = (req: AuthenticatedRequest, res: Response, next: NextFunction): void | Response => {
  const schema = Joi.object({
    name: Joi.string().trim().min(1).max(100).optional(),
    category: Joi.string().trim().max(50).optional(),
    is_active: Joi.boolean().optional()
  }).min(1); // At least one field must be provided

  const { error, value } = schema.validate(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid sport update data',
        details: error.details.map(detail => detail.message),
        timestamp: new Date().toISOString()
      }
    });
  }

  req.body = value;
  next();
};

// Query parameters validation
export const validateSportsQuery = (req: AuthenticatedRequest, res: Response, next: NextFunction): void | Response => {
  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(50),
    sortBy: Joi.string().valid('id', 'name', 'category', 'created_at', 'updated_at').default('name'),
    sortOrder: Joi.string().valid('asc', 'desc').default('asc'),
    category: Joi.string().trim().max(50).optional(),
    is_active: Joi.boolean().optional(),
    name: Joi.string().trim().min(1).max(100).optional()
  });

  const { error, value } = schema.validate(req.query);

  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid query parameters',
        details: error.details.map(detail => detail.message),
        timestamp: new Date().toISOString()
      }
    });
  }

  req.query = value;
  next();
};

// Search validation
export const validateSportsSearch = (req: AuthenticatedRequest, res: Response, next: NextFunction): void | Response => {
  const schema = Joi.object({
    q: Joi.string().trim().min(2).max(100).required(),
    limit: Joi.number().integer().min(1).max(50).default(10)
  });

  const { error, value } = schema.validate(req.query);

  if (error) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid search parameters',
        details: error.details.map(detail => detail.message),
        timestamp: new Date().toISOString()
      }
    });
  }

  req.query = value;
  next();
};
