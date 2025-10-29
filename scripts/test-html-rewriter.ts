#!/usr/bin/env tsx

import { HTMLRewriterService } from '../src/api/services/html-rewriter-service';

// Test HTML content similar to what we saw earlier
const testHTML = `
<html>
<body>
  <select class="form-control flush-bottom" id="live-events-sport-filter">
    <option value="">Filter by sport</option>
    <option value="94">Australian Rules</option>
    <option value="95">Badminton</option>
    <option value="90">Bandy</option>
    <option value="1">Baseball</option>
    <option value="37">Baseball Futures</option>
    <option value="2">Basketball</option>
  </select>

  <div data-event-id="144706751" data-sport-id="5" data-team1="Vaalerenga Oslo W" data-team2="Lyn W">
    <span>Vaalerenga Oslo W vs Lyn W</span>
  </div>

  <div data-event-id="144706761" data-sport-id="5" data-team1="Brann W">
    <span>Brann W vs Opponent</span>
  </div>

  <table class="odds-table">
    <thead>
      <tr>
        <th>Event</th>
        <th>Home</th>
        <th>Draw</th>
        <th>Away</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Vaalerenga vs Lyn</td>
        <td>2.10</td>
        <td>3.20</td>
        <td>3.50</td>
      </tr>
      <tr>
        <td>Brann vs Opponent</td>
        <td>1.85</td>
        <td>3.40</td>
        <td>4.20</td>
      </tr>
    </tbody>
  </table>

  <form action="/place-bet" method="POST">
    <input type="hidden" name="eventId" value="144706751">
    <input type="number" name="amount" placeholder="Enter bet amount" required>
    <select name="betType">
      <option value="home">Home Win</option>
      <option value="draw">Draw</option>
      <option value="away">Away Win</option>
    </select>
    <button type="submit">Place Bet</button>
  </form>
</body>
</html>
`;

async function testHTMLRewriter() {
  console.log('🧪 Testing HTMLRewriter Service\n');

  // Test 1: Extract sports data
  console.log('1. 📊 Extracting Sports Data:');
  const sports = HTMLRewriterService.extractSportsData(testHTML);
  console.log('Found sports:', sports);
  console.log();

  // Test 2: Extract live events
  console.log('2. 📅 Extracting Live Events:');
  const events = HTMLRewriterService.extractLiveEvents(testHTML);
  console.log('Found events:', events.length);
  events.forEach((event, i) => {
    console.log(`  Event ${i + 1}: ${event.team1} vs ${event.team2 || 'TBD'}`);
  });
  console.log();

  // Test 3: Extract table data (odds)
  console.log('3. 📋 Extracting Table Data (Odds):');
  const tables = HTMLRewriterService.extractTableData(testHTML, 'table.odds-table');
  console.log('Found tables:', tables.length);
  if (tables.length > 0) {
    console.log('Headers:', tables[0].headers);
    console.log('Rows:', tables[0].rows);
  }
  console.log();

  // Test 4: Extract form data
  console.log('4. 📝 Extracting Form Data:');
  const forms = HTMLRewriterService.extractFormData(testHTML);
  console.log('Found forms:', forms.length);
  if (forms.length > 0) {
    console.log('Form action:', forms[0].action);
    console.log('Form method:', forms[0].method);
    console.log('Form inputs:', forms[0].inputs.length);
    forms[0].inputs.forEach((input: any, i: number) => {
      console.log(`  Input ${i + 1}: ${input.name} (${input.type})`);
    });
  }
  console.log();

  // Test 5: Sanitize HTML
  console.log('5. 🧹 Sanitizing HTML:');
  const sanitized = HTMLRewriterService.sanitizeHTML(testHTML + '<script>alert("xss")</script>');
  console.log('Sanitized HTML length:', sanitized.length);
  console.log('Contains script tag:', sanitized.includes('<script>'));
  console.log();

  // Test 6: Transform URLs
  console.log('6. 🔗 Transforming URLs:');
  const transformed = HTMLRewriterService.transformBettingURLs(
    '<img src="/images/logo.png"><a href="/about">About</a>',
    'https://sports.example.com',
    'https://cdn.example.com'
  );
  console.log('Transformed URLs:', transformed);
  console.log();

  // Test 7: Add tracking attributes
  console.log('7. 📈 Adding Tracking Attributes:');
  const tracked = HTMLRewriterService.addTrackingAttributes(
    '<div data-event-id="123"><a href="/bet/123">Bet Now</a></div>',
    'test-platform'
  );
  console.log('Tracked HTML:', tracked);
  console.log();

  console.log('✅ All HTMLRewriter tests completed!');
}

// Run the test
testHTMLRewriter().catch(console.error);

