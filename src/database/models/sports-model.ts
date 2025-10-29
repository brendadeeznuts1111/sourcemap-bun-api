import { db } from '../connection';
import {
  SportRecord,
  SportQueryOptions,
  SportFilter,
  CreateSportRequest,
  UpdateSportRequest
} from '../types/sports-types';
import { logger } from '../../api/utils/logger';

export class SportsModel {
  // Create a new sport
  async create(sportData: CreateSportRequest): Promise<SportRecord> {
    const now = new Date();

    const sport: Omit<SportRecord, 'created_at' | 'updated_at'> = {
      id: sportData.id,
      name: sportData.name,
      category: sportData.category,
      is_active: true
    };

    const query = `
      INSERT INTO sports (
        id, name, category, is_active, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      sport.id,
      sport.name,
      sport.category,
      sport.is_active,
      now,
      now
    ];

    try {
      const result = await db.query<SportRecord>(query, values);
      logger.info('Sport created', { sportId: sport.id, name: sport.name });

      return this.transformRecord(result.rows[0]);
    } catch (error) {
      logger.error('Failed to create sport', { error, sportData });
      throw error;
    }
  }

  // Find sport by ID
  async findById(id: number): Promise<SportRecord | null> {
    const query = 'SELECT * FROM sports WHERE id = $1';
    const result = await db.query<SportRecord>(query, [id]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.transformRecord(result.rows[0]);
  }

  // Find sport by name
  async findByName(name: string): Promise<SportRecord | null> {
    const query = 'SELECT * FROM sports WHERE name = $1';
    const result = await db.query<SportRecord>(query, [name]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.transformRecord(result.rows[0]);
  }

  // Find sports with filtering and pagination
  async find(options: SportQueryOptions = {}): Promise<{
    items: SportRecord[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 50,
      sortBy = 'name',
      sortOrder = 'asc',
      filters = {}
    } = options;

    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.category) {
      whereConditions.push(`category = $${paramIndex++}`);
      values.push(filters.category);
    }

    if (filters.is_active !== undefined) {
      whereConditions.push(`is_active = $${paramIndex++}`);
      values.push(filters.is_active);
    }

    if (filters.name) {
      whereConditions.push(`name ILIKE $${paramIndex++}`);
      values.push(`%${filters.name}%`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM sports ${whereClause}`;
    const countResult = await db.query<{ total: string }>(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // Get paginated results
    const sortDirection = sortOrder.toUpperCase();
    const dataQuery = `
      SELECT * FROM sports
      ${whereClause}
      ORDER BY ${sortBy} ${sortDirection}
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;

    values.push(limit, offset);

    const dataResult = await db.query<SportRecord>(dataQuery, values);
    const items = dataResult.rows.map(row => this.transformRecord(row));

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  // Get all active sports (for dropdowns, etc.)
  async getActiveSports(): Promise<SportRecord[]> {
    const query = 'SELECT * FROM sports WHERE is_active = true ORDER BY name ASC';
    const result = await db.query<SportRecord>(query);
    return result.rows.map(row => this.transformRecord(row));
  }

  // Update sport
  async update(id: number, updates: UpdateSportRequest): Promise<SportRecord | null> {
    const setFields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    // Build SET clause dynamically
    if (updates.name !== undefined) {
      setFields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }

    if (updates.category !== undefined) {
      setFields.push(`category = $${paramIndex++}`);
      values.push(updates.category);
    }

    if (updates.is_active !== undefined) {
      setFields.push(`is_active = $${paramIndex++}`);
      values.push(updates.is_active);
    }

    if (setFields.length === 0) {
      throw new Error('No fields to update');
    }

    setFields.push(`updated_at = $${paramIndex++}`);
    values.push(new Date());

    const query = `
      UPDATE sports
      SET ${setFields.join(', ')}
      WHERE id = $${paramIndex++}
      RETURNING *
    `;

    values.push(id);

    try {
      const result = await db.query<SportRecord>(query, values);

      if (result.rows.length === 0) {
        return null;
      }

      logger.info('Sport updated', { sportId: id, updates });
      return this.transformRecord(result.rows[0]);
    } catch (error) {
      logger.error('Failed to update sport', { error, sportId: id, updates });
      throw error;
    }
  }

  // Delete sport (soft delete by setting is_active to false)
  async deactivate(id: number): Promise<boolean> {
    const query = 'UPDATE sports SET is_active = false, updated_at = $1 WHERE id = $2 RETURNING id';

    try {
      const result = await db.query(query, [new Date(), id]);
      const deactivated = result.rowCount > 0;

      if (deactivated) {
        logger.info('Sport deactivated', { sportId: id });
      }

      return deactivated;
    } catch (error) {
      logger.error('Failed to deactivate sport', { error, sportId: id });
      throw error;
    }
  }

  // Reactivate sport
  async activate(id: number): Promise<boolean> {
    const query = 'UPDATE sports SET is_active = true, updated_at = $1 WHERE id = $2 RETURNING id';

    try {
      const result = await db.query(query, [new Date(), id]);
      const activated = result.rowCount > 0;

      if (activated) {
        logger.info('Sport activated', { sportId: id });
      }

      return activated;
    } catch (error) {
      logger.error('Failed to activate sport', { error, sportId: id });
      throw error;
    }
  }

  // Bulk operations
  async bulkUpsert(sports: CreateSportRequest[]): Promise<{
    inserted: number;
    updated: number;
    failed: number;
  }> {
    let inserted = 0;
    let updated = 0;
    let failed = 0;

    await db.transaction(async (client) => {
      for (const sport of sports) {
        try {
          // Try to insert first
          const insertQuery = `
            INSERT INTO sports (id, name, category, is_active, created_at, updated_at)
            VALUES ($1, $2, $3, true, $4, $4)
          `;
          const now = new Date();

          await client.query(insertQuery, [sport.id, sport.name, sport.category, now]);
          inserted++;
        } catch (insertError: any) {
          // If insert fails due to unique constraint, try update
          if (insertError.code === '23505') { // unique_violation
            try {
              const updateQuery = `
                UPDATE sports
                SET name = $1, category = $2, updated_at = $3
                WHERE id = $4
              `;
              await client.query(updateQuery, [sport.name, sport.category, new Date(), sport.id]);
              updated++;
            } catch (updateError) {
              logger.error('Failed to update sport in bulk operation', { error: updateError, sport });
              failed++;
            }
          } else {
            logger.error('Failed to insert sport in bulk operation', { error: insertError, sport });
            failed++;
          }
        }
      }
    });

    return { inserted, updated, failed };
  }

  // Get sports statistics
  async getStatistics(): Promise<{
    total: number;
    active: number;
    inactive: number;
    byCategory: Record<string, number>;
  }> {
    // Get counts
    const countQuery = `
      SELECT
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active,
        COUNT(*) FILTER (WHERE is_active = false) as inactive
      FROM sports
    `;
    const countResult = await db.query(countQuery);

    // Get category breakdown
    const categoryQuery = `
      SELECT category, COUNT(*) as count
      FROM sports
      WHERE is_active = true
      GROUP BY category
      ORDER BY count DESC
    `;
    const categoryResult = await db.query<{ category: string; count: string }>(categoryQuery);

    const byCategory: Record<string, number> = {};
    categoryResult.rows.forEach(row => {
      byCategory[row.category || 'uncategorized'] = parseInt(row.count);
    });

    return {
      total: parseInt(countResult.rows[0].total),
      active: parseInt(countResult.rows[0].active),
      inactive: parseInt(countResult.rows[0].inactive),
      byCategory
    };
  }

  // Helper method to transform record
  private transformRecord(record: any): SportRecord {
    return {
      ...record,
      created_at: new Date(record.created_at),
      updated_at: new Date(record.updated_at)
    };
  }
}

