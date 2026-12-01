import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataType, newDb } from 'pg-mem';
import { setPoolForTesting } from '../src/config/db.js';
import { createApp } from '../src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let server;
let baseUrl;

function createInMemoryPgPool() {
  const db = newDb({ autoCreateForeignKeyIndices: true });

  db.registerExtension('pgcrypto', () => {});

  db.public.registerFunction({
    name: 'gen_random_uuid',
    returns: DataType.uuid,
    impure: true,
    implementation: () => crypto.randomUUID(),
  });

  db.public.registerFunction({
    name: 'to_char',
    args: [DataType.date, DataType.text],
    returns: DataType.text,
    implementation: (val, _fmt) => {
      if (!val) return null;
      if (val instanceof Date) {
        const y = val.getUTCFullYear();
        const m = String(val.getUTCMonth() + 1).padStart(2, '0');
        const d = String(val.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      return String(val).slice(0, 10);
    },
  });

  const { Pool } = db.adapters.createPg();
  return new Pool();
}

async function request(endpoint, options = {}) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('JobTrack API Integration Tests', () => {
  let userAToken;
  let userBToken;
  let createdAppId;

  before(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_jobtrack_integration_12345';
    process.env.JWT_EXPIRES_IN = '1h';
    process.env.FRONTEND_URL =
      'http://localhost:5173,https://jobtrack-frontend-9l24.vercel.app';

    const pool = createInMemoryPgPool();
    setPoolForTesting(pool);

    const schemaPath = path.join(__dirname, '../src/db/schema.sql');
    const schemaSql = await fs.readFile(schemaPath, 'utf-8');
    // pg-mem does not support expression indexes like (LOWER(email))
    const compatibleSql = schemaSql.replace(
      /CREATE INDEX IF NOT EXISTS idx_users_email.*;/i,
      ''
    );
    await pool.query(compatibleSql);

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('GET /api/health returns service status', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('CORS allows configured frontend origins and rejects unknown origins', async () => {
    const vercelOrigin = 'https://jobtrack-frontend-9l24.vercel.app';
    const allowed = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: vercelOrigin },
    });
    assert.equal(allowed.headers.get('access-control-allow-origin'), vercelOrigin);

    const localhost = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(
      localhost.headers.get('access-control-allow-origin'),
      'http://localhost:5173'
    );

    const rejected = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted.example' },
    });
    assert.equal(rejected.headers.get('access-control-allow-origin'), null);
  });

  it('POST /api/auth/register validates input and creates User A', async () => {
    const invalid = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'A', email: 'bad-email', password: '123' }),
    });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.errors.name);
    assert.ok(invalid.body.errors.email);
    assert.ok(invalid.body.errors.password);

    const valid = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice Johnson',
        email: 'Alice@Example.com',
        password: 'SecurePassword123',
      }),
    });
    assert.equal(valid.status, 201);
    assert.ok(valid.body.token);
    assert.equal(valid.body.user.email, 'alice@example.com');
    assert.equal(valid.body.user.password_hash, undefined);
    userAToken = valid.body.token;
  });

  it('POST /api/auth/register rejects duplicate emails', async () => {
    const dup = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'SecurePassword123',
      }),
    });
    assert.equal(dup.status, 409);
  });

  it('POST /api/auth/login authenticates valid credentials and rejects invalid ones', async () => {
    const wrong = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'WrongPassword',
      }),
    });
    assert.equal(wrong.status, 401);

    const ok = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'SecurePassword123',
      }),
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);
    userAToken = ok.body.token;
  });

  it('GET /api/auth/me requires valid JWT', async () => {
    const unauth = await request('/api/auth/me');
    assert.equal(unauth.status, 401);

    const badToken = await request('/api/auth/me', {
      headers: { Authorization: 'Bearer invalid.token.here' },
    });
    assert.equal(badToken.status, 401);

    const valid = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(valid.status, 200);
    assert.equal(valid.body.user.email, 'alice@example.com');
  });

  it('Protected application routes reject unauthenticated requests', async () => {
    const res = await request('/api/applications');
    assert.equal(res.status, 401);
    const stats = await request('/api/applications/stats');
    assert.equal(stats.status, 401);
  });

  it('POST /api/applications validates fields and creates records', async () => {
    const bad = await request('/api/applications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        company_name: '',
        job_role: '',
        location: '',
        application_date: '2026-02-30',
        job_status: 'Unknown',
      }),
    });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.company_name);
    assert.ok(bad.body.errors.application_date);
    assert.ok(bad.body.errors.job_status);

    const appsToCreate = [
      {
        company_name: 'Stripe',
        job_role: 'Backend Engineer',
        location: 'Remote',
        salary: '$160,000',
        application_date: '2026-11-10',
        job_status: 'Interview',
      },
      {
        company_name: 'Vercel',
        job_role: 'Frontend Engineer',
        location: 'San Francisco, CA',
        salary: '$150,000',
        application_date: '2026-11-12',
        job_status: 'Applied',
      },
      {
        company_name: 'Linear',
        job_role: 'Product Engineer',
        location: 'Remote',
        salary: '$170,000',
        application_date: '2026-11-15',
        job_status: 'Offer',
      },
      {
        company_name: 'Acme Corp',
        job_role: 'Full Stack Developer',
        location: 'New York, NY',
        salary: '$130,000',
        application_date: '2026-11-05',
        job_status: 'Rejected',
      },
    ];

    for (const payload of appsToCreate) {
      const res = await request('/api/applications', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userAToken}` },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.application.company_name, payload.company_name);
      assert.equal(res.body.application.application_date, payload.application_date);
      if (payload.company_name === 'Stripe') {
        createdAppId = res.body.application.id;
      }
    }
  });

  it('GET /api/applications/stats returns accurate per-status counts', async () => {
    const res = await request('/api/applications/stats', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.stats, {
      total: 4,
      applied: 1,
      interviews: 1,
      offers: 1,
      rejections: 1,
    });
  });

  it('GET /api/applications supports search, status filter, and sorting', async () => {
    const bySearch = await request('/api/applications?search=stripe', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.body.applications.length, 1);
    assert.equal(bySearch.body.applications[0].company_name, 'Stripe');

    const byStatus = await request('/api/applications?status=Offer', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(byStatus.status, 200);
    assert.equal(byStatus.body.applications.length, 1);
    assert.equal(byStatus.body.applications[0].company_name, 'Linear');

    const byLocation = await request('/api/applications?search=remote&sortBy=company_name&sortOrder=ASC', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(byLocation.status, 200);
    assert.equal(byLocation.body.applications.length, 2);
    assert.equal(byLocation.body.applications[0].company_name, 'Linear');
    assert.equal(byLocation.body.applications[1].company_name, 'Stripe');
  });

  it('PUT /api/applications/:id updates an existing record and stats', async () => {
    const res = await request(`/api/applications/${createdAppId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userAToken}` },
      body: JSON.stringify({
        company_name: 'Stripe',
        job_role: 'Staff Backend Engineer',
        location: 'Remote (US)',
        salary: '$185,000',
        application_date: '2026-11-10',
        job_status: 'Offer',
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.application.job_role, 'Staff Backend Engineer');
    assert.equal(res.body.application.job_status, 'Offer');

    const stats = await request('/api/applications/stats', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(stats.body.stats.offers, 2);
    assert.equal(stats.body.stats.interviews, 0);
  });

  it('Enforces strict user isolation across accounts', async () => {
    const regB = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'BobPassword123',
      }),
    });
    assert.equal(regB.status, 201);
    userBToken = regB.body.token;

    const listB = await request('/api/applications', {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(listB.status, 200);
    assert.equal(listB.body.applications.length, 0);

    const statsB = await request('/api/applications/stats', {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(statsB.body.stats.total, 0);

    const getAFromB = await request(`/api/applications/${createdAppId}`, {
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(getAFromB.status, 404);

    const putAFromB = await request(`/api/applications/${createdAppId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${userBToken}` },
      body: JSON.stringify({
        company_name: 'Hacked',
        job_role: 'Hacked',
        location: 'Hacked',
        salary: '',
        application_date: '2026-11-10',
        job_status: 'Rejected',
      }),
    });
    assert.equal(putAFromB.status, 404);

    const delAFromB = await request(`/api/applications/${createdAppId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userBToken}` },
    });
    assert.equal(delAFromB.status, 404);

    // Verify User A's record was not modified
    const getA = await request(`/api/applications/${createdAppId}`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(getA.status, 200);
    assert.equal(getA.body.application.company_name, 'Stripe');
  });

  it('Rejects invalid UUIDs with 400 and deletes User A application', async () => {
    const badId = await request('/api/applications/not-a-uuid', {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(badId.status, 400);

    const del = await request(`/api/applications/${createdAppId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(del.status, 200);

    const afterDel = await request(`/api/applications/${createdAppId}`, {
      headers: { Authorization: `Bearer ${userAToken}` },
    });
    assert.equal(afterDel.status, 404);
  });

  it('POST /api/auth/logout returns 200', async () => {
    const res = await request('/api/auth/logout', { method: 'POST' });
    assert.equal(res.status, 200);
  });
});
