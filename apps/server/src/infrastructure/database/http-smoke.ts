import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import app from '../../app';
import { sequelize } from './sequelize';

async function smoke() {
  if (process.env.CI !== 'true') throw new Error('HTTP smoke tests require isolated CI database');
  const server = app.listen(0);
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
    const get = (path: string, access_token?: string) =>
      fetch(base + path, { headers: access_token ? { Authorization: 'Bearer ' + access_token } : {} });
    const post = (path: string, data: object) =>
      fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    assert.equal((await get('/health')).status, 200);
    assert.equal((await get('/api/v1/subscriptions/plans')).status, 200);

    const blocked = await post('/api/v1/auth/register', {
      phone: '9999900099', password: 'Customer@123', first_name: 'Route', last_name: 'Test', role: 'ADMIN',
    });
    assert.equal(blocked.status, 403, 'Public registration must not create administrators');

    const registered = await post('/api/v1/auth/register', {
      phone: '9999900099', password: 'Customer@123', first_name: 'Route', last_name: 'Test',
    });
    assert.equal(registered.status, 201);
    const body = await registered.json() as { data?: { tokens?: { access_token?: string } } };
    const token = body.data?.tokens?.access_token;
    assert.ok(token, 'Registration response must include access token');
    assert.equal((await get('/api/v1/users/me', token)).status, 200);
    assert.equal((await get('/api/v1/admin/dashboard', token)).status, 403);
    assert.equal((await get('/api/v1/admin/dashboard')).status, 401);
    console.log('PASS: health, public plans, restricted registration, profile, and admin RBAC');
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}
smoke().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
