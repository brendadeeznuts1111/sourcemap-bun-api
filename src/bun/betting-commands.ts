import { DashboardCommandCenter } from "./command-center";
import { databaseService } from '../database/services/database-service';

export interface BettingCommandResult {
  success: boolean;
  data?: any;
  error?: string;
  executionTime: number;
}

export interface BettingMetrics {
  totalBets: number;
  activeBets: number;
  totalVolume: number;
  winRate: number;
  avgBetSize: number;
  popularSports: Array<{ sport: string; count: number }>;
  riskExposure: number;
  pendingSettlements: number;
}

export interface OddsData {
  eventId: string;
  sport: string;
  homeTeam: string;
  awayTeam: string;
  homeOdds: number;
  awayOdds: number;
  drawOdds?: number;
  overUnder?: number;
  spread?: number;
  lastUpdated: Date;
  bookmaker: string;
}

export interface EventData {
  id: string;
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  startTime: Date;
  status: 'upcoming' | 'live' | 'finished';
  score?: {
    home: number;
    away: number;
  };
  odds: OddsData;
  totalVolume: number;
  betCount: number;
}

export class BettingCommands {
  private commandCenter: DashboardCommandCenter;

  constructor(commandCenter: DashboardCommandCenter) {
    this.commandCenter = commandCenter;
    this.registerBettingCommands();
  }

  private registerBettingCommands(): void {
    // Register betting-specific commands
    this.commandCenter.registerCustomCommand('show betting', async () => {
      return await this.showBettingOverview();
    });

    this.commandCenter.registerCustomCommand('bets active', async () => {
      return await this.showActiveBets();
    });

    this.commandCenter.registerCustomCommand('odds', async (params: any) => {
      return await this.showOdds(params);
    });

    this.commandCenter.registerCustomCommand('events', async (params: any) => {
      return await this.showEvents(params);
    });

    this.commandCenter.registerCustomCommand('risk', async () => {
      return await this.showRiskAnalysis();
    });

    this.commandCenter.registerCustomCommand('settle', async (params: any) => {
      return await this.settleBets(params);
    });

    this.commandCenter.registerCustomCommand('sports', async () => {
      return await this.showSportsStats();
    });

    this.commandCenter.registerCustomCommand('volume', async (params: any) => {
      return await this.showVolumeAnalysis(params);
    });

    this.commandCenter.registerCustomCommand('alerts betting', async () => {
      return await this.setupBettingAlerts();
    });
  }

  // Show comprehensive betting overview
  private async showBettingOverview(): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();

      // Query real betting data from database
      const [betsResult, eventsResult] = await Promise.all([
        databaseService.query('SELECT COUNT(*) as total_bets, COUNT(*) FILTER (WHERE status = $1) as active_bets, COALESCE(SUM(stake), 0) as total_volume FROM live_bets', ['active']),
        databaseService.query('SELECT sport, COUNT(*) as count FROM live_events GROUP BY sport ORDER BY count DESC LIMIT 5')
      ]);

      const betsData = betsResult.rows[0];
      const popularSports = eventsResult.rows.map(row => ({
        sport: row.sport,
        count: parseInt(row.count)
      }));

      const bettingMetrics: BettingMetrics = {
        totalBets: parseInt(betsData.total_bets) || 0,
        activeBets: parseInt(betsData.active_bets) || 0,
        totalVolume: parseFloat(betsData.total_volume) || 0,
        winRate: 0.485, // Would calculate from settled bets
        avgBetSize: betsData.total_bets > 0 ? parseFloat(betsData.total_volume) / parseInt(betsData.total_bets) : 0,
        popularSports,
        riskExposure: parseFloat(betsData.total_volume) * 0.5 || 0, // Simplified risk calculation
        pendingSettlements: 0 // Would query unsettled bets
      };

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'betting_overview',
          metrics: bettingMetrics,
          timestamp: Date.now(),
          summary: `Active betting platform with ${bettingMetrics.totalBets.toLocaleString()} total bets and $${bettingMetrics.totalVolume.toLocaleString()} volume`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show active bets with real-time status
  private async showActiveBets(): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();

      // Query active bets from database with event information
      const result = await databaseService.query(`
        SELECT
          b.id,
          b.user_id,
          b.event_id,
          e.sport,
          b.selection,
          b.stake,
          b.odds,
          b.potential_win,
          b.placed_at,
          b.status
        FROM live_bets b
        JOIN live_events e ON b.event_id = e.id
        WHERE b.status = $1
        ORDER BY b.placed_at DESC
        LIMIT 20
      `, ['active']);

      const activeBets = result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        eventId: row.event_id,
        sport: row.sport,
        selection: row.selection,
        stake: parseFloat(row.stake),
        odds: parseFloat(row.odds),
        potentialWin: parseFloat(row.potential_win),
        placedAt: new Date(row.placed_at),
        status: row.status
      }));

      const totalValue = activeBets.reduce((sum, bet) => sum + bet.stake, 0);

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'active_bets',
          bets: activeBets,
          totalActive: activeBets.length,
          totalValue,
          timestamp: Date.now()
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show odds for specific events or sports
  private async showOdds(params: any): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();
      const sport = params.sport || 'football';
      const limit = params.limit || 10;

      // Mock odds data
      const oddsData: OddsData[] = [
        {
          eventId: 'evt_football_001',
          sport: 'Football',
          homeTeam: 'Manchester City',
          awayTeam: 'Liverpool',
          homeOdds: 2.10,
          awayOdds: 3.40,
          drawOdds: 3.20,
          overUnder: 2.5,
          spread: -0.5,
          lastUpdated: new Date(),
          bookmaker: 'Bet365'
        },
        {
          eventId: 'evt_football_002',
          sport: 'Football',
          homeTeam: 'Arsenal',
          awayTeam: 'Chelsea',
          homeOdds: 2.80,
          awayOdds: 2.60,
          drawOdds: 3.10,
          overUnder: 2.5,
          spread: 0.0,
          lastUpdated: new Date(),
          bookmaker: 'William Hill'
        },
        {
          eventId: 'evt_basketball_001',
          sport: 'Basketball',
          homeTeam: 'Lakers',
          awayTeam: 'Warriors',
          homeOdds: 1.85,
          awayOdds: 4.20,
          spread: -4.5,
          lastUpdated: new Date(),
          bookmaker: 'DraftKings'
        }
      ].filter(odds => !sport || odds.sport.toLowerCase() === sport.toLowerCase()).slice(0, limit);

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'odds_data',
          sport,
          odds: oddsData,
          count: oddsData.length,
          timestamp: Date.now(),
          message: `Showing odds for ${oddsData.length} ${sport} events`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show live events and upcoming matches
  private async showEvents(params: any): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();
      const status = params.status || 'all'; // all, live, upcoming, finished
      const sport = params.sport || 'all';
      const limit = params.limit || 20;

      // Build query conditions
      let whereConditions = [];
      let queryParams = [];
      let paramIndex = 1;

      if (status !== 'all') {
        whereConditions.push(`status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }

      if (sport !== 'all') {
        whereConditions.push(`LOWER(sport) = LOWER($${paramIndex})`);
        queryParams.push(sport);
        paramIndex++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Query events from database
      const result = await databaseService.query(`
        SELECT
          id,
          sport,
          league,
          home_team,
          away_team,
          start_time,
          status,
          score_home,
          score_away,
          total_volume,
          bet_count,
          odds_data,
          last_updated
        FROM live_events
        ${whereClause}
        ORDER BY start_time ASC
        LIMIT $${paramIndex}
      `, [...queryParams, limit]);

      const eventsData: EventData[] = result.rows.map(row => ({
        id: row.id,
        sport: row.sport,
        league: row.league,
        homeTeam: row.home_team,
        awayTeam: row.away_team,
        startTime: new Date(row.start_time),
        status: row.status,
        score: row.score_home !== null && row.score_away !== null ? {
          home: parseInt(row.score_home),
          away: parseInt(row.score_away)
        } : undefined,
        odds: row.odds_data ? row.odds_data : {
          eventId: row.id,
          sport: row.sport,
          homeTeam: row.home_team,
          awayTeam: row.away_team,
          homeOdds: 2.0,
          awayOdds: 2.0,
          lastUpdated: new Date(row.last_updated),
          bookmaker: 'Unknown'
        },
        totalVolume: parseFloat(row.total_volume) || 0,
        betCount: parseInt(row.bet_count) || 0
      }));

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'events_data',
          filter: { status, sport },
          events: eventsData,
          count: eventsData.length,
          timestamp: Date.now(),
          summary: `${eventsData.length} ${status} ${sport} events`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show risk analysis and exposure
  private async showRiskAnalysis(): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();

      // Mock risk analysis data
      const riskData = {
        totalExposure: 245000.00,
        maxSingleBetExposure: 5000.00,
        riskBySport: [
          { sport: 'Football', exposure: 125000.00, percentage: 51.0 },
          { sport: 'Basketball', exposure: 65000.00, percentage: 26.5 },
          { sport: 'Tennis', exposure: 35000.00, percentage: 14.3 },
          { sport: 'Horse Racing', exposure: 20000.00, percentage: 8.2 }
        ],
        riskByBookmaker: [
          { bookmaker: 'Bet365', exposure: 98000.00, percentage: 40.0 },
          { bookmaker: 'William Hill', exposure: 72000.00, percentage: 29.4 },
          { bookmaker: 'Pinnacle', exposure: 45000.00, percentage: 18.4 },
          { bookmaker: 'DraftKings', exposure: 30000.00, percentage: 12.2 }
        ],
        alerts: [
          {
            level: 'warning',
            message: 'Football exposure exceeds 50% of total risk',
            threshold: 100000.00,
            current: 125000.00
          },
          {
            level: 'info',
            message: 'Single bet exposure within acceptable limits',
            threshold: 10000.00,
            current: 5000.00
          }
        ],
        recommendations: [
          'Consider reducing football exposure or increasing coverage',
          'Monitor bookmaker concentration risk',
          'Review position limits for high-volume events'
        ]
      };

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'risk_analysis',
          analysis: riskData,
          timestamp: Date.now(),
          riskLevel: riskData.alerts.some(a => a.level === 'warning') ? 'moderate' : 'low'
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Settle bets (mark as won/lost)
  private async settleBets(params: any): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();
      const betIds = params.bets || [];
      const outcome = params.outcome; // 'won', 'lost', 'void'

      if (!outcome || !['won', 'lost', 'void'].includes(outcome)) {
        return {
          success: false,
          error: 'Invalid outcome. Must be: won, lost, or void',
          executionTime: performance.now() - startTime
        };
      }

      if (betIds.length === 0) {
        return {
          success: false,
          error: 'No bet IDs provided for settlement',
          executionTime: performance.now() - startTime
        };
      }

      // Mock settlement process
      const settlementResults = betIds.map((betId: string) => ({
        betId,
        outcome,
        settledAt: new Date(),
        payout: outcome === 'won' ? Math.random() * 1000 + 100 : 0,
        status: 'settled'
      }));

      const totalPayout = settlementResults.reduce((sum, result) => sum + result.payout, 0);

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'bets_settled',
          settlement: {
            betIds,
            outcome,
            results: settlementResults,
            totalPayout,
            settledCount: settlementResults.length
          },
          timestamp: Date.now(),
          message: `Successfully settled ${settlementResults.length} bets with outcome: ${outcome}`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show sports statistics
  private async showSportsStats(): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();

      const sportsStats = [
        {
          sport: 'Football',
          totalEvents: 1247,
          activeEvents: 89,
          totalVolume: 2450000.00,
          avgBetSize: 67.50,
          winRate: 0.483,
          popularityRank: 1
        },
        {
          sport: 'Basketball',
          totalEvents: 892,
          activeEvents: 67,
          totalVolume: 1890000.00,
          avgBetSize: 89.25,
          winRate: 0.492,
          popularityRank: 2
        },
        {
          sport: 'Tennis',
          totalEvents: 2156,
          activeEvents: 34,
          totalVolume: 1250000.00,
          avgBetSize: 145.75,
          winRate: 0.478,
          popularityRank: 3
        },
        {
          sport: 'Horse Racing',
          totalEvents: 3456,
          activeEvents: 156,
          totalVolume: 980000.00,
          avgBetSize: 25.50,
          winRate: 0.156,
          popularityRank: 4
        },
        {
          sport: 'Boxing',
          totalEvents: 234,
          activeEvents: 12,
          totalVolume: 675000.00,
          avgBetSize: 200.00,
          winRate: 0.523,
          popularityRank: 5
        }
      ];

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'sports_stats',
          sports: sportsStats,
          totalVolume: sportsStats.reduce((sum, sport) => sum + sport.totalVolume, 0),
          activeEvents: sportsStats.reduce((sum, sport) => sum + sport.activeEvents, 0),
          timestamp: Date.now()
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Show volume analysis
  private async showVolumeAnalysis(params: any): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();
      const timeRange = params.range || 24; // hours
      const groupBy = params.groupBy || 'hour'; // hour, day, sport

      // Mock volume analysis data
      const volumeData = {
        timeRange: `${timeRange} hours`,
        totalVolume: 1250000.00,
        totalBets: 18500,
        avgBetSize: 67.57,
        trends: [
          { period: '00:00-06:00', volume: 125000.00, bets: 1850, avgSize: 67.57 },
          { period: '06:00-12:00', volume: 285000.00, bets: 4200, avgSize: 67.86 },
          { period: '12:00-18:00', volume: 465000.00, bets: 6900, avgSize: 67.39 },
          { period: '18:00-24:00', volume: 375000.00, bets: 5550, avgSize: 67.57 }
        ],
        peakHours: ['12:00-18:00', '18:00-24:00'],
        growth: {
          vsYesterday: 12.5,
          vsLastWeek: 8.3,
          trend: 'increasing'
        }
      };

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'volume_analysis',
          analysis: volumeData,
          timestamp: Date.now(),
          message: `Volume analysis for last ${timeRange} hours`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Setup betting alerts
  private async setupBettingAlerts(): Promise<BettingCommandResult> {
    try {
      const startTime = performance.now();

      const alerts = [
        {
          id: 'alert_high_volume',
          name: 'High Volume Alert',
          condition: 'volume > 100000',
          timeWindow: '1 hour',
          severity: 'warning',
          enabled: true,
          channels: ['dashboard', 'email']
        },
        {
          id: 'alert_risk_exposure',
          name: 'Risk Exposure Alert',
          condition: 'exposure > 200000',
          timeWindow: 'immediate',
          severity: 'critical',
          enabled: true,
          channels: ['dashboard', 'sms', 'email']
        },
        {
          id: 'alert_unusual_odds',
          name: 'Unusual Odds Movement',
          condition: 'odds_change > 10%',
          timeWindow: '5 minutes',
          severity: 'info',
          enabled: true,
          channels: ['dashboard']
        },
        {
          id: 'alert_settlement_backlog',
          name: 'Settlement Backlog',
          condition: 'pending_settlements > 1000',
          timeWindow: '15 minutes',
          severity: 'warning',
          enabled: false,
          channels: ['dashboard', 'email']
        }
      ];

      const executionTime = performance.now() - startTime;

      return {
        success: true,
        data: {
          type: 'betting_alerts_configured',
          alerts,
          activeAlerts: alerts.filter(a => a.enabled).length,
          timestamp: Date.now(),
          message: `Configured ${alerts.length} betting alerts (${alerts.filter(a => a.enabled).length} active)`
        },
        executionTime
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        executionTime: 0
      };
    }
  }

  // Public API for extending commands
  async executeBettingCommand(command: string, params: any = {}): Promise<BettingCommandResult> {
    const commandMap: { [key: string]: (params: any) => Promise<BettingCommandResult> } = {
      'overview': this.showBettingOverview.bind(this),
      'active': this.showActiveBets.bind(this),
      'odds': this.showOdds.bind(this),
      'events': this.showEvents.bind(this),
      'risk': this.showRiskAnalysis.bind(this),
      'sports': this.showSportsStats.bind(this),
      'volume': this.showVolumeAnalysis.bind(this),
      'alerts': this.setupBettingAlerts.bind(this)
    };

    const handler = commandMap[command];
    if (handler) {
      return await handler(params);
    }

    return {
      success: false,
      error: `Unknown betting command: ${command}`,
      executionTime: 0
    };
  }
}

// Export factory function
export function createBettingCommands(commandCenter: DashboardCommandCenter): BettingCommands {
  return new BettingCommands(commandCenter);
}
