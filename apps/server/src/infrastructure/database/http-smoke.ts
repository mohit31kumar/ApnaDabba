import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import app from '../../app';
import { sequelize } from './sequelize';
import { database as db } from './repositories';
import { userService } from '../../features/users/user.service';
import { authService } from '../../features/auth/auth.service';
import { tokenUtils } from '../../shared/utils/token.utils';
import { env } from '../../config/env';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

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
    assert.equal((await get('/ready')).status, 200);
    assert.equal((await get('/health')).headers.get('x-powered-by'), null);
    assert.equal((await fetch(base + '/health', { headers: { Origin: 'https://untrusted.example' } })).headers.get('access-control-allow-origin'), null);
    assert.equal((await fetch(base + '/health', { headers: { Origin: 'http://localhost:3000' } })).headers.get('access-control-allow-origin'), 'http://localhost:3000');
    assert.equal((await get('/api/v1/subscriptions/plans')).status, 200);

    const blocked = await post('/api/v1/auth/register', {
      phone: '9999900099', password: 'Customer@123', first_name: 'Route', last_name: 'Test', role: 'ADMIN',
    });
    assert.equal(blocked.status, 403, 'Public registration must not create administrators');

    const registered = await post('/api/v1/auth/register', {
      phone: '9999900099', password: 'Customer@123', first_name: 'Route', last_name: 'Test',
    });
    assert.equal(registered.status, 201);
    const body = await registered.json() as { data?: { user?: { id: string }, tokens?: { access_token?: string; refresh_token?: string } } };
    const token = body.data?.tokens?.access_token;
    assert.ok(token, 'Registration response must include access token');
    assert.equal((await get('/api/v1/users/me', token)).status, 200);
    assert.equal((await get('/api/v1/admin/dashboard', token)).status, 403);
    assert.equal((await get('/api/v1/admin/dashboard')).status, 401);

    const admin = await db.users.findUnique({ where: { phone: '9999900002' } });
    assert.ok(admin);
    const adminRaw = tokenUtils.generateRawRefreshToken();
    const adminSession = await db.refresh_tokens.create({ data: {
      user_id: admin.id, token_hash: tokenUtils.hashRefreshToken(adminRaw),
      expires_at: new Date(Date.now() + 86400000), revoked: false,
    } });
    const adminAccess = tokenUtils.generateAccessToken(admin.id, 'ADMIN', adminSession.id);
    assert.equal((await get('/api/v1/admin/dashboard', adminAccess)).status, 200);
    assert.equal((await get('/api/v1/admin/users?page=-1', adminAccess)).status, 400);
    assert.equal((await get('/api/v1/admin/users?limit=9999', adminAccess)).status, 400);
    assert.equal((await get('/api/v1/admin/deliveries?date=2026-02-30', adminAccess)).status, 400);
    assert.equal((await get('/api/v1/deliveries/driver/assigned?date=2026-12-03', adminAccess)).status, 403);

    const session = await db.refresh_tokens.findUnique({ where: {
      token_hash: tokenUtils.hashRefreshToken(body.data!.tokens!.refresh_token!),
    } });
    assert.ok(session);
    const elevatedClaim = tokenUtils.generateAccessToken(body.data!.user!.id, 'ADMIN', session.id);
    assert.equal((await get('/api/v1/admin/dashboard', elevatedClaim)).status, 403, 'Roles must come from database, never JWT claim');

    const wrongAudience = jwt.sign({
      id: body.data!.user!.id, role: 'CUSTOMER', sid: session.id, token_use: 'access',
    }, env.JWT_SECRET, { algorithm: 'HS256', issuer: env.JWT_ISSUER, audience: 'wrong-audience' });
    assert.equal((await get('/api/v1/users/me', wrongAudience)).status, 401);

    const anotherDelivery = await db.deliveries.findFirst({});
    assert.ok(anotherDelivery);
    assert.equal((await get('/api/v1/deliveries/' + anotherDelivery.id, token)).status, 403);

    const invalidPlan = await fetch(base + '/api/v1/subscriptions/plans', {
      method: 'POST', headers: { Authorization: 'Bearer ' + adminAccess, 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan_code: 'BAD', name: 'Bad', price_per_meal: -1, security_deposit: 0, skip_limit: 0, buffer_days: 0 }),
    });
    assert.equal(invalidPlan.status, 400);

    const huge = await post('/api/v1/auth/register', {
      phone: '9999900091', password: 'Password123!', first_name: 'A'.repeat(40000), last_name: 'B',
    });
    assert.equal(huge.status, 413);

    const logout = await fetch(base + '/api/v1/auth/logout', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ refresh_token: body.data!.tokens!.refresh_token }),
    });
    assert.equal(logout.status, 200);
    assert.equal((await get('/api/v1/users/me', token)).status, 401, 'Logout must revoke access token immediately');

    const newLogin = await authService.loginWithPassword('9999900099', 'Customer@123');
    assert.equal((await get('/api/v1/users/me', newLogin.tokens.access_token)).status, 200);
    await userService.updateUserStatus(body.data!.user!.id, false, admin.id);
    assert.equal((await get('/api/v1/users/me', newLogin.tokens.access_token)).status, 401);

    const tempPassword = 'Driver@123';
    const staff = await db.users.create({ data: {
      phone: '9999900092', role: 'DELIVERY_BOY', password_hash: await bcrypt.hash(tempPassword, 10),
      is_active: true, is_temp_password: true,
    } });
    const staffLogin = await authService.loginWithPassword('9999900092', tempPassword);
    assert.equal((await get('/api/v1/users/me', staffLogin.tokens.access_token)).status, 200);
    assert.equal((await get('/api/v1/deliveries/driver/assigned?date=2026-12-03', staffLogin.tokens.access_token)).status, 403);
    const changed = await fetch(base + '/api/v1/auth/change-password', {
      method: 'POST', headers: { Authorization: 'Bearer ' + staffLogin.tokens.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ current_password: tempPassword, new_password: 'DriverNew@123' }),
    });
    assert.equal(changed.status, 200);
    assert.equal((await get('/api/v1/users/me', staffLogin.tokens.access_token)).status, 401);
    const staffNew = await authService.loginWithPassword('9999900092', 'DriverNew@123');
    assert.equal(staffNew.force_password_change, false);
    assert.equal((await get('/api/v1/deliveries/driver/assigned?date=2026-12-03', staffNew.tokens.access_token)).status, 200);
    await authService.logoutAll(staff.id);
    assert.equal((await get('/api/v1/users/me', staffNew.tokens.access_token)).status, 401);
    console.log('PASS: secure headers/CORS, validation, session revocation, RBAC, ownership, temporary password, and HTTP contracts');
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}
smoke().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
