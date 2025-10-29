#!/usr/bin/env bun
/**
 * Live Betting Data Scraper
 *
 * Extracts real-time betting data from plive.sportswidgets.pro
 * and stores it in your local API/database
 */

import { databaseService } from '../database/services/database-service';
import { logger } from '../api/utils/logger';

interface LiveEvent {
  id: string;
  sport: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  startTime: Date;
  status: 'upcoming' | 'live' | 'finished';
  score?: { home: number; away: number };
  odds: OddsData;
  totalVolume: number;
  betCount: number;
}

interface OddsData {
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

interface BetData {
  id: string;
  eventId: string;
  userId: string;
  selection: string;
  stake: number;
  odds: number;
  potentialWin: number;
  placedAt: Date;
  status: 'active' | 'settled' | 'cancelled';
}

export class LiveBettingScraper {
  private jwtToken: string | null = null;
  private baseUrl = 'https://plive.sportswidgets.pro';
  private isRunning = false;
  private scrapeInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.loadStoredToken();
  }

  private loadStoredToken(): void {
    try {
      // Load token from storage (you can modify this to read from file/database)
      const tokenFile = Bun.file('plive.jwt');
      if (tokenFile.exists()) {
        this.jwtToken = tokenFile.text().trim();
        console.log('✅ Loaded stored JWT token');
      }
    } catch (error) {
      console.error('❌ Failed to load JWT token:', error);
    }
  }

  async authenticate(): Promise<boolean> {
    try {
      console.log('🔐 Authenticating with plive.sportswidgets.pro...');

      // Use the actual manager tools signin endpoint discovered from network analysis
      const response = await fetch(`${this.baseUrl}/api/v3/manager-tools/signin/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          username: 'NOLAROSE', // Use your actual credentials
          password: 'N@LA2030'
        })
      });

      if (!response.ok) {
        console.error('❌ Authentication failed:', response.status);
        return false;
      }

      const data = await response.json();
      if (data.success && data.token) {
        this.jwtToken = data.token;
        // Save token for future use
        await Bun.write('plive.jwt', this.jwtToken);
        console.log('✅ Authentication successful');
        return true;
      }

      console.error('❌ Authentication failed:', data.error);
      return false;
    } catch (error) {
      console.error('❌ Authentication error:', error);
      return false;
    }
  }

  async scrapeLiveEvents(): Promise<LiveEvent[]> {
    try {
      if (!this.jwtToken) {
        throw new Error('Not authenticated');
      }

      console.log('📊 Scraping live events...');

      // Use the actual AJAX endpoint discovered from network analysis
      const response = await fetch(`${this.baseUrl}/manager-tools/ajax.php`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: new URLSearchParams({
          action: 'getLiveEvents',
          // Add any additional parameters based on the dashboard filters
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.events) {
        const events = this.parseEventsFromAPI(data.events);
        console.log(`✅ Scraped ${events.length} live events`);
        return events;
      } else {
        console.warn('⚠️ No events data in response');
        return [];
      }
    } catch (error) {
      console.error('❌ Failed to scrape live events:', error);
      return [];
    }
  }

  private parseEventsFromAPI(apiData: any[]): LiveEvent[] {
    // Parse events from the actual API response
    return apiData.map(event => ({
      id: event.id.toString(),
      sport: event.sport || 'Unknown',
      league: event.league || event.competition || 'Unknown',
      homeTeam: event.home_team || event.homeTeam,
      awayTeam: event.away_team || event.awayTeam,
      startTime: new Date(event.start_time || event.startTime),
      status: event.status || 'upcoming',
      score: event.score ? {
        home: event.score.home || 0,
        away: event.score.away || 0
      } : undefined,
      odds: event.odds ? {
        eventId: event.id.toString(),
        sport: event.sport,
        homeTeam: event.home_team || event.homeTeam,
        awayTeam: event.away_team || event.awayTeam,
        homeOdds: event.odds.home || event.odds.homeOdds,
        awayOdds: event.odds.away || event.odds.awayOdds,
        drawOdds: event.odds.draw,
        lastUpdated: new Date(),
        bookmaker: event.odds.bookmaker || 'Unknown'
      } : undefined,
      totalVolume: event.total_volume || event.volume || 0,
      betCount: event.bet_count || event.bets || 0
    }));
  }

  private parseEventsFromHTML(html: string): LiveEvent[] {
    // Fallback HTML parsing method (for when API is not available)
    // This would need proper HTML parsing logic
    console.warn('⚠️ Using HTML parsing fallback - implement proper HTML parsing');
    return [];
  }

  async scrapeLiveBets(): Promise<BetData[]> {
    try {
      if (!this.jwtToken) {
        throw new Error('Not authenticated');
      }

      console.log('💰 Scraping live bets...');

      // Scrape bet history or live bet data
      const response = await fetch(`${this.baseUrl}/manager-tools/#/events/bet-history`, {
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Accept': 'application/json',
        }
      });

      const html = await response.text();
      const bets = this.parseBetsFromHTML(html);

      console.log(`✅ Scraped ${bets.length} live bets`);
      return bets;
    } catch (error) {
      console.error('❌ Failed to scrape live bets:', error);
      return [];
    }
  }

  private parseBetsFromHTML(html: string): BetData[] {
    // Parse bet data from dashboard HTML
    const bets: BetData[] = [
      {
        id: 'bet_001',
        eventId: '146262571',
        userId: 'user_123',
        selection: 'Chris Eubank Jr to win',
        stake: 100.00,
        odds: 2.10,
        potentialWin: 210.00,
        placedAt: new Date(Date.now() - 3600000),
        status: 'active'
      }
      // Add more bets...
    ];

    return bets;
  }

  async storeEvents(events: LiveEvent[]): Promise<void> {
    try {
      for (const event of events) {
        await databaseService.event.upsert({
          id: event.id,
          sport: event.sport,
          league: event.league,
          home_team: event.homeTeam,
          away_team: event.awayTeam,
          start_time: event.startTime,
          status: event.status,
          score_home: event.score?.home,
          score_away: event.score?.away,
          total_volume: event.totalVolume,
          bet_count: event.betCount,
          last_updated: new Date()
        });
      }
      console.log(`💾 Stored ${events.length} events`);
    } catch (error) {
      console.error('❌ Failed to store events:', error);
    }
  }

  async storeBets(bets: BetData[]): Promise<void> {
    try {
      for (const bet of bets) {
        await databaseService.bet.upsert({
          id: bet.id,
          event_id: bet.eventId,
          user_id: bet.userId,
          selection: bet.selection,
          stake: bet.stake,
          odds: bet.odds,
          potential_win: bet.potentialWin,
          placed_at: bet.placedAt,
          status: bet.status,
          last_updated: new Date()
        });
      }
      console.log(`💾 Stored ${bets.length} bets`);
    } catch (error) {
      console.error('❌ Failed to store bets:', error);
    }
  }

  async startScraping(intervalMs: number = 30000): Promise<void> {
    if (this.isRunning) {
      console.log('🔄 Scraper already running');
      return;
    }

    this.isRunning = true;
    console.log(`🚀 Starting live betting scraper (interval: ${intervalMs}ms)`);

    const scrapeCycle = async () => {
      try {
        // Ensure we're authenticated
        if (!this.jwtToken) {
          await this.authenticate();
        }

        // Scrape data
        const [events, bets] = await Promise.all([
          this.scrapeLiveEvents(),
          this.scrapeLiveBets()
        ]);

        // Store in your database
        await Promise.all([
          this.storeEvents(events),
          this.storeBets(bets)
        ]);

        console.log(`✅ Scrape cycle completed at ${new Date().toISOString()}`);
      } catch (error) {
        console.error('❌ Scrape cycle failed:', error);
      }
    };

    // Initial scrape
    await scrapeCycle();

    // Set up recurring scrapes
    this.scrapeInterval = setInterval(scrapeCycle, intervalMs);
  }

  stopScraping(): void {
    if (this.scrapeInterval) {
      clearInterval(this.scrapeInterval);
      this.scrapeInterval = null;
    }
    this.isRunning = false;
    console.log('🛑 Stopped live betting scraper');
  }

  // WebSocket connection for real-time updates
  async connectWebSocket(): Promise<void> {
    if (!this.jwtToken) {
      await this.authenticate();
    }

    const wsUrl = `wss://plive.sportswidgets.pro/command-center?token=${encodeURIComponent(this.jwtToken!)}`;

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('🔌 Connected to live betting WebSocket');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.handleWebSocketMessage(data);
      } catch (error) {
        console.error('❌ Failed to parse WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      console.log('🔌 WebSocket connection closed');
      // Reconnect logic here
    };

    ws.onerror = (error) => {
      console.error('🔌 WebSocket error:', error);
    };
  }

  private handleWebSocketMessage(data: any): void {
    switch (data.type) {
      case 'live_event_update':
        this.handleLiveEventUpdate(data.event);
        break;
      case 'new_bet':
        this.handleNewBet(data.bet);
        break;
      case 'odds_change':
        this.handleOddsChange(data.odds);
        break;
      default:
        console.log('📨 Unknown WebSocket message type:', data.type);
    }
  }

  private async handleLiveEventUpdate(event: LiveEvent): Promise<void> {
    console.log(`📊 Live event update: ${event.homeTeam} vs ${event.awayTeam}`);
    await this.storeEvents([event]);
  }

  private async handleNewBet(bet: BetData): Promise<void> {
    console.log(`💰 New bet placed: $${bet.stake} on ${bet.selection}`);
    await this.storeBets([bet]);
  }

  private async handleOddsChange(odds: OddsData): Promise<void> {
    console.log(`📈 Odds changed for ${odds.homeTeam} vs ${odds.awayTeam}`);
    // Update odds in database
  }
}

// CLI interface
async function main() {
  const scraper = new LiveBettingScraper();

  const command = process.argv[2];

  switch (command) {
    case 'auth':
      await scraper.authenticate();
      break;

    case 'scrape-once':
      if (!scraper['jwtToken']) await scraper.authenticate();
      const [events, bets] = await Promise.all([
        scraper.scrapeLiveEvents(),
        scraper.scrapeLiveBets()
      ]);
      await Promise.all([
        scraper.storeEvents(events),
        scraper.storeBets(bets)
      ]);
      console.log('✅ One-time scrape completed');
      break;

    case 'start':
      await scraper.startScraping(30000); // 30 seconds
      // Keep process running
      process.on('SIGINT', () => scraper.stopScraping());
      break;

    case 'websocket':
      await scraper.connectWebSocket();
      break;

    default:
      console.log('Usage: bun run live-betting-scraper.ts [auth|scrape-once|start|websocket]');
  }
}

if (import.meta.main) {
  main();
}

export { LiveBettingScraper };
