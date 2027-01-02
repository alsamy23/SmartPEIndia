import assert from 'node:assert';
import { buildErrorReport, normalizeReportPage, parseSentryDsn, shouldSendReport } from '../utils/errorReport.ts';

// Parent token / academy slug never in page or message
assert.equal(normalizeReportPage('/parent-report/abc123token'), '/parent-report');
assert.equal(normalizeReportPage('/academy/my-academy'), '/academy');
const r = buildErrorReport({ type: 'error', error: new Error('Failed https://smartpeindia.app/assets/FitnessReports-Ab1.js for student@example.com 9876543210'), page: '/parent-report/secretToken123', userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile', signedIn: true });
assert.equal(r.page, '/parent-report');
assert.ok(!r.message.includes('example.com') && !r.message.includes('9876543210'));
assert.equal(r.chunk, 'FitnessReports-Ab1.js');
assert.equal(r.browser, 'Chrome'); assert.equal(r.device, 'Android');
// Manual note redacted + capped
const m = buildErrorReport({ type: 'manual', message: 'Teacher reported a problem', userNote: 'call 9876543210 '.repeat(50), page: '/events' });
assert.ok(m.userNote.length <= 300 && !m.userNote.includes('9876543210'));
// Dedupe + rate limit
const seen = new Map(); const sent: number[] = [];
assert.ok(shouldSendReport('k', 1000, seen, sent));
assert.ok(!shouldSendReport('k', 2000, seen, sent));
assert.ok(shouldSendReport('k', 1000 + 300001, seen, sent));
// Sentry DSN parse
assert.equal(parseSentryDsn(''), null);
assert.equal(parseSentryDsn('https://abc123@o1.ingest.sentry.io/456')?.envelopeUrl, 'https://o1.ingest.sentry.io/api/456/envelope/');
const tdz = new Error("Cannot access 'f' before initialization");
tdz.stack = 'Error: x at https://smartpeindia.app/assets/UnifiedPhysicalDevelopmentHub-BNTz1lLl.js:1:1';
assert.equal(buildErrorReport({ type: 'chunk_load', error: tdz, page: '/physical-development' }).chunk, 'UnifiedPhysicalDevelopmentHub-BNTz1lLl.js');
console.log('error-report tests passed');
