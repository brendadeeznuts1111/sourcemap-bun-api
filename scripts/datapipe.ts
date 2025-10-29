#!/usr/bin/env bun
/**
 * DATAPIPE - Unified Data Pipeline for Betting Platform
 *
 * Handles data fetching, transformation, and analytics export
 * Supports multiple formats: JSON, YAML, CSV, Dataview
 *
 * Usage:
 *   bun scripts/datapipe.ts <command> [options]
 *
 * Commands:
 *   yaml    - Export bets data to YAML for Dataview
 *   json    - Export data to JSON format
 *   csv     - Export data to CSV format
 *   stats   - Generate platform statistics
 *   live    - Stream live betting data
 */

import { unifiedAPI } from '../src/bun/unified/api';

// Constants
const VAULT = process.env.OBSIDIAN_VAULT || './obsidian-vault';
const DATA_DIR = `${VAULT}/data`;
const DASHBOARDS_DIR = `${VAULT}/dashboards`;

// Ensure directories exist
async function ensureDirs() {
  await Bun.write(DATA_DIR + '/.gitkeep', '');
  await Bun.write(DASHBOARDS_DIR + '/.gitkeep', '');
}

// Mock data fetcher - replace with actual API calls
async function fetchData(endpoint: string): Promise<any[]> {
  // Simulate API response - replace with actual unifiedAPI calls
  console.log(`📡 Fetching data from: ${endpoint}`);

  // Mock betting data
  return [
    {
      agent: 'ADAM',
      result: 150.50,
      bet: 100,
      player: 'Player_001',
      odds: '2.1',
      state: 2, // 0=pending, 1=lost, 2=won
      delay: 3.2,
      sID: 'soccer',
      wins: 1,
      marketTypeCategory: 'Match Winner',
      timestamp: new Date().toISOString()
    },
    {
      agent: 'BOB',
      result: -75.00,
      bet: 200,
      player: 'Player_002',
      odds: '1.8',
      state: 0, // pending
      delay: 12.5,
      sID: 'basketball',
      wins: 0,
      marketTypeCategory: 'Player Props',
      timestamp: new Date().toISOString()
    },
    // Add more mock data as needed
  ];
}

// Parse all betting fields for comprehensive analytics
function parseAllFields(data: any[]): any[] {
  return data.map(bet => ({
    ...bet,
    // Normalize field names for Dataview
    profit: bet.result,
    volume: bet.bet,
    player: bet.player,
    odds: bet.odds,
    state: bet.state,
    delay: bet.delay,
    sport: bet.sID,
    wins: bet.state === 2 ? 1 : 0,
    losses: bet.state === 1 ? 1 : 0,
    pending: bet.state === 0 ? 1 : 0,
    marketTypeCategory: bet.marketTypeCategory,
    timestamp: bet.timestamp,
    // Additional computed fields
    profitPerVolume: bet.result / bet.bet,
    isWin: bet.state === 2,
    isLoss: bet.state === 1,
    isPending: bet.state === 0,
    delayRisk: bet.delay > 10 ? 'HIGH' : bet.delay > 5 ? 'MEDIUM' : 'LOW'
  }));
}

// Main command handler
async function main() {
  const [command] = process.argv.slice(2);

  if (!command) {
    console.log(`
🚀 DATAPIPE - Unified Data Pipeline

Usage: bun scripts/datapipe.ts <command>

Commands:
  yaml    Export bets to YAML (Dataview-ready)
  json    Export data to JSON format
  csv     Export data to CSV format
  stats   Generate platform statistics
  live    Stream live betting data
  validate Validate data integrity

Examples:
  bun scripts/datapipe.ts yaml
  bun scripts/datapipe.ts stats
  bun scripts/datapipe.ts live
`);
    return;
  }

  await ensureDirs();

  switch (command) {
    case 'yaml':
      await handleYamlExport();
      break;

    case 'json':
      await handleJsonExport();
      break;

    case 'csv':
      await handleCsvExport();
      break;

    case 'stats':
      await handleStats();
      break;

    case 'live':
      await handleLiveStream();
      break;

    case 'validate':
      await handleValidate();
      break;

    default:
      console.error(`❌ Unknown command: ${command}`);
      process.exit(1);
  }
}

// YAML export for Dataview
async function handleYamlExport() {
  console.log('📊 Exporting bets data to YAML...');

  const raw = await fetchData('bets');
  const graded = parseAllFields(raw);

  const yaml = `---
# Generated: ${new Date().toISOString()}
# Source: Unified Betting Platform API
# Format: Dataview-compatible YAML

bets:
${graded.map(b => `  - agent: "${b.agent}"
    profit: ${b.result}
    volume: ${b.volume}
    player: "${b.player}"
    odds: "${b.odds}"
    state: ${b.state}
    delay: ${b.delay}
    sport: "${b.sport}"
    wins: ${b.wins}
    losses: ${b.losses}
    pending: ${b.pending}
    marketTypeCategory: "${b.marketTypeCategory}"
    timestamp: "${b.timestamp}"
    profitPerVolume: ${b.profitPerVolume?.toFixed(4) || 0}
    isWin: ${b.isWin}
    isLoss: ${b.isLoss}
    isPending: ${b.isPending}
    delayRisk: "${b.delayRisk}"
`).join('\n')}

---
`;

  await Bun.write(`${DATA_DIR}/bets.yaml`, yaml);
  console.log(`✅ ${graded.length} bets → ${DATA_DIR}/bets.yaml (Dataview-ready)`);
}

// JSON export
async function handleJsonExport() {
  console.log('📄 Exporting data to JSON...');

  const data = await fetchData('all');
  const processed = parseAllFields(data);

  await Bun.write(`${DATA_DIR}/bets.json`, JSON.stringify({
    metadata: {
      generated: new Date().toISOString(),
      total: processed.length,
      version: '2.6'
    },
    data: processed
  }, null, 2));

  console.log(`✅ ${processed.length} records → ${DATA_DIR}/bets.json`);
}

// CSV export
async function handleCsvExport() {
  console.log('📊 Exporting data to CSV...');

  const data = await fetchData('all');
  const processed = parseAllFields(data);

  if (processed.length === 0) {
    console.log('⚠️ No data to export');
    return;
  }

  // Get all unique keys
  const headers = Object.keys(processed[0]);
  const csv = [
    headers.join(','),
    ...processed.map(row =>
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  await Bun.write(`${DATA_DIR}/bets.csv`, csv);
  console.log(`✅ ${processed.length} records → ${DATA_DIR}/bets.csv`);
}

// Generate statistics
async function handleStats() {
  console.log('📈 Generating platform statistics...');

  const data = await fetchData('all');
  const processed = parseAllFields(data);

  const stats = {
    total: processed.length,
    totalVolume: processed.reduce((sum, b) => sum + b.volume, 0),
    totalProfit: processed.reduce((sum, b) => sum + b.profit, 0),
    winRate: processed.filter(b => b.isWin).length / processed.length,
    avgDelay: processed.reduce((sum, b) => sum + b.delay, 0) / processed.length,
    pendingCount: processed.filter(b => b.isPending).length,
    agents: [...new Set(processed.map(b => b.agent))].length,
    sports: [...new Set(processed.map(b => b.sport))].length,
    generated: new Date().toISOString()
  };

  await Bun.write(`${DATA_DIR}/stats.json`, JSON.stringify(stats, null, 2));
  console.log(`✅ Statistics → ${DATA_DIR}/stats.json`);
  console.log(`📊 Total Bets: ${stats.total} | Volume: $${stats.totalVolume} | Profit: $${stats.totalProfit}`);
}

// Live streaming (placeholder)
async function handleLiveStream() {
  console.log('🔴 Starting live data stream...');
  console.log('📡 Connecting to WebSocket...');

  // This would connect to the unified platform WebSocket
  // For now, just show it's working
  setInterval(() => {
    console.log(`📊 Live update: ${new Date().toLocaleTimeString()}`);
  }, 5000);

  // Keep process alive
  process.on('SIGINT', () => {
    console.log('🔴 Stopping live stream...');
    process.exit(0);
  });
}

// Validate data integrity
async function handleValidate() {
  console.log('🔍 Validating data integrity...');

  const data = await fetchData('all');
  const processed = parseAllFields(data);

  let errors = 0;
  const issues: string[] = [];

  processed.forEach((bet, index) => {
    // Check required fields
    if (!bet.agent) {
      issues.push(`Row ${index}: Missing agent`);
      errors++;
    }
    if (typeof bet.profit !== 'number') {
      issues.push(`Row ${index}: Invalid profit (${bet.profit})`);
      errors++;
    }
    if (typeof bet.volume !== 'number') {
      issues.push(`Row ${index}: Invalid volume (${bet.volume})`);
      errors++;
    }
    if (![0, 1, 2].includes(bet.state)) {
      issues.push(`Row ${index}: Invalid state (${bet.state})`);
      errors++;
    }
  });

  if (errors === 0) {
    console.log('✅ Data validation passed');
  } else {
    console.log(`❌ Found ${errors} validation errors:`);
    issues.slice(0, 10).forEach(issue => console.log(`  - ${issue}`));
    if (issues.length > 10) {
      console.log(`  ... and ${issues.length - 10} more`);
    }
  }
}

// Run main function
if (import.meta.main) {
  main().catch(console.error);
}
