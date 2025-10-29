import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AuthenticatedRequest } from './auth-middleware';

export const validateRequest = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void | Response => {
    const { error, value } = schema.validate(req[property], { abortEarly: false });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
        data: null
      });
    }

    // Replace the request property with validated value
    (req as any)[property] = value;
    next();
  };
};

