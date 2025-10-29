import { db } from '../connection';
import { PartnerPreferencesRecord, PartnerPreferencesQueryOptions, PartnerPreferencesStatistics } from '../types/partner-preferences-types';

export class PartnerPreferencesModel {
  static async create(partnerData: Omit<PartnerPreferencesRecord, 'id' | 'created_at' | 'updated_at'>): Promise<PartnerPreferencesRecord> {
    const query = `
      INSERT INTO partner_preferences (
        partner_id, partner_name, jurisdiction, preferred_sports,
        betting_limits, commission_rates, risk_preferences,
        notification_settings, operational_settings, is_active
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      ) RETURNING *
    `;

    const values = [
      partnerData.partner_id,
      partnerData.partner_name,
      partnerData.jurisdiction,
      partnerData.preferred_sports,
      JSON.stringify(partnerData.betting_limits),
      JSON.stringify(partnerData.commission_rates),
      JSON.stringify(partnerData.risk_preferences),
      JSON.stringify(partnerData.notification_settings),
      JSON.stringify(partnerData.operational_settings),
      partnerData.is_active
    ];

    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findById(id: number): Promise<PartnerPreferencesRecord | null> {
    const query = 'SELECT * FROM partner_preferences WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByPartnerId(partnerId: number): Promise<PartnerPreferencesRecord | null> {
    const query = 'SELECT * FROM partner_preferences WHERE partner_id = $1';
    const result = await db.query(query, [partnerId]);
    return result.rows[0] || null;
  }

  static async find(options: PartnerPreferencesQueryOptions = {}): Promise<{ preferences: PartnerPreferencesRecord[], total: number }> {
    let query = 'SELECT * FROM partner_preferences WHERE 1=1';
    const values: any[] = [];
    let paramIndex = 1;

    // Apply filters
    if (options.filters) {
      const { partner_id, jurisdiction, is_active } = options.filters;

      if (partner_id) {
        query += ` AND partner_id = $${paramIndex}`;
        values.push(partner_id);
        paramIndex++;
      }

      if (jurisdiction) {
        query += ` AND jurisdiction = $${paramIndex}`;
        values.push(jurisdiction);
        paramIndex++;
      }

      if (is_active !== undefined) {
        query += ` AND is_active = $${paramIndex}`;
        values.push(is_active);
        paramIndex++;
      }
    }

    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as count_query`;
    const countResult = await db.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // Apply sorting
    const sortBy = options.sortBy || 'created_at';
    const sortOrder = options.sortOrder || 'desc';
    query += ` ORDER BY ${sortBy} ${sortOrder}`;

    // Apply pagination
    if (options.page && options.limit) {
      const offset = (options.page - 1) * options.limit;
      query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      values.push(options.limit, offset);
    }

    const result = await db.query(query, values);
    return { preferences: result.rows, total };
  }

  static async update(id: number, updates: Partial<PartnerPreferencesRecord>): Promise<PartnerPreferencesRecord | null> {
    const fields = Object.keys(updates);
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
    const query = `UPDATE partner_preferences SET ${setClause} WHERE id = $${fields.length + 1} RETURNING *`;

    const values = [...fields.map(field => {
      const value = updates[field as keyof PartnerPreferencesRecord];
      // Handle JSON fields
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return JSON.stringify(value);
      }
      return value;
    }), id];

    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  static async updateByPartnerId(partnerId: number, updates: Partial<PartnerPreferencesRecord>): Promise<PartnerPreferencesRecord | null> {
    const fields = Object.keys(updates);
    if (fields.length === 0) return null;

    const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
    const query = `UPDATE partner_preferences SET ${setClause} WHERE partner_id = $${fields.length + 1} RETURNING *`;

    const values = [...fields.map(field => {
      const value = updates[field as keyof PartnerPreferencesRecord];
      // Handle JSON fields
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        return JSON.stringify(value);
      }
      return value;
    }), partnerId];

    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<boolean> {
    const query = 'DELETE FROM partner_preferences WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rowCount > 0;
  }

  static async getStatistics(): Promise<PartnerPreferencesStatistics> {
    const query = `
      SELECT
        COUNT(*) as total_partners,
        COUNT(CASE WHEN is_active THEN 1 END) as active_partners,
        AVG((commission_rates->>'standard_rate')::float) as average_commission_rate,
        SUM((risk_preferences->>'max_risk_exposure')::float) as total_risk_exposure
      FROM partner_preferences
    `;

    const result = await db.query(query);
    const row = result.rows[0];

    // Get jurisdiction breakdown
    const jurisdictionQuery = `
      SELECT jurisdiction, COUNT(*) as count
      FROM partner_preferences
      GROUP BY jurisdiction
      ORDER BY count DESC
    `;

    const jurisdictionResult = await db.query(jurisdictionQuery);
    const by_jurisdiction: { [jurisdiction: string]: number } = {};
    jurisdictionResult.rows.forEach(row => {
      by_jurisdiction[row.jurisdiction] = parseInt(row.count);
    });

    return {
      total_partners: parseInt(row.total_partners),
      active_partners: parseInt(row.active_partners),
      by_jurisdiction,
      average_commission_rate: parseFloat(row.average_commission_rate) || 0,
      total_risk_exposure: parseFloat(row.total_risk_exposure) || 0
    };
  }

  static async activatePartner(id: number): Promise<PartnerPreferencesRecord | null> {
    const query = 'UPDATE partner_preferences SET is_active = true WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  }

  static async deactivatePartner(id: number): Promise<PartnerPreferencesRecord | null> {
    const query = 'UPDATE partner_preferences SET is_active = false WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  }

  static async findByJurisdiction(jurisdiction: string): Promise<PartnerPreferencesRecord[]> {
    const query = 'SELECT * FROM partner_preferences WHERE jurisdiction = $1 AND is_active = true ORDER BY partner_name';
    const result = await db.query(query, [jurisdiction]);
    return result.rows;
  }

  static async findActivePartners(): Promise<PartnerPreferencesRecord[]> {
    const query = 'SELECT * FROM partner_preferences WHERE is_active = true ORDER BY partner_name';
    const result = await db.query(query);
    return result.rows;
  }
}

