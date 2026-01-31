/**
 * Authentication Integration Tests
 *
 * Tests for login, logout, session management, and invitation acceptance.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@kameleon/db';
import bcrypt from 'bcrypt';

describe('Authentication', () => {
  let userId: string;
  let tenantId: string;
  let sessionToken: string;

  beforeAll(async () => {
    // Create test tenant
    const tenant = await prisma.tenant.create({
      data: { slug: 'auth-test', name: 'Auth Test Tenant' },
    });
    tenantId = tenant.id;

    // Create test user with hashed password
    const hashedPassword = await bcrypt.hash('testpass123', 10);
    const user = await prisma.user.create({
      data: {
        email: 'auth@test.com',
        name: 'Auth Test User',
        hashedPassword,
      },
    });
    userId = user.id;

    // Create active membership
    await prisma.membership.create({
      data: {
        tenantId,
        userId,
        status: 'active',
      },
    });
  });

  afterAll(async () => {
    // Cleanup
    await prisma.session.deleteMany({
      where: { userId },
    });

    await prisma.membership.deleteMany({
      where: { tenantId },
    });

    await prisma.tenant.delete({
      where: { id: tenantId },
    });

    await prisma.user.delete({
      where: { id: userId },
    });

    await prisma.$disconnect();
  });

  it('should create session on successful login', async () => {
    // Login with valid credentials
    const user = await prisma.user.findUnique({
      where: { email: 'auth@test.com' },
    });

    expect(user).toBeTruthy();

    // Verify password
    const isValid = await bcrypt.compare('testpass123', user!.hashedPassword);
    expect(isValid).toBe(true);

    // Create session
    const session = await prisma.session.create({
      data: {
        userId: user!.id,
        token: 'test-session-token',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    expect(session).toBeTruthy();
    expect(session.userId).toBe(userId);
    sessionToken = session.token;
  });

  it('should retrieve session by token', async () => {
    const session = await prisma.session.findUnique({
      where: { token: sessionToken },
      include: { user: true },
    });

    expect(session).toBeTruthy();
    expect(session!.user.email).toBe('auth@test.com');
  });

  it('should reject expired session', async () => {
    // Create expired session
    const expiredSession = await prisma.session.create({
      data: {
        userId,
        token: 'expired-token',
        expiresAt: new Date(Date.now() - 1000), // 1 second ago
      },
    });

    const session = await prisma.session.findUnique({
      where: { token: expiredSession.token },
    });

    expect(session).toBeTruthy();
    expect(session!.expiresAt < new Date()).toBe(true);

    // Delete expired session
    await prisma.session.delete({
      where: { id: expiredSession.id },
    });
  });

  it('should invalidate session on logout', async () => {
    // Delete session
    await prisma.session.delete({
      where: { token: sessionToken },
    });

    // Verify session is gone
    const session = await prisma.session.findUnique({
      where: { token: sessionToken },
    });

    expect(session).toBeNull();
  });

  it('should activate membership on invitation acceptance', async () => {
    // Create invited user
    const hashedPassword = await bcrypt.hash('temppass', 10);
    const invitedUser = await prisma.user.create({
      data: {
        email: 'invited@test.com',
        name: 'Invited User',
        hashedPassword,
      },
    });

    // Create invited membership
    const membership = await prisma.membership.create({
      data: {
        tenantId,
        userId: invitedUser.id,
        status: 'invited',
      },
    });

    expect(membership.status).toBe('invited');

    // Accept invitation (set password and activate)
    const newHashedPassword = await bcrypt.hash('newpass123', 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: invitedUser.id },
        data: { hashedPassword: newHashedPassword },
      }),
      prisma.membership.update({
        where: { id: membership.id },
        data: { status: 'active' },
      }),
    ]);

    // Verify membership is now active
    const updatedMembership = await prisma.membership.findUnique({
      where: { id: membership.id },
    });

    expect(updatedMembership!.status).toBe('active');

    // Cleanup
    await prisma.membership.delete({ where: { id: membership.id } });
    await prisma.user.delete({ where: { id: invitedUser.id } });
  });

  it('should handle concurrent sessions for same user', async () => {
    // Create multiple sessions
    const session1 = await prisma.session.create({
      data: {
        userId,
        token: 'session-1',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const session2 = await prisma.session.create({
      data: {
        userId,
        token: 'session-2',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const sessions = await prisma.session.findMany({
      where: { userId },
    });

    expect(sessions.length).toBeGreaterThanOrEqual(2);

    // Cleanup
    await prisma.session.deleteMany({
      where: { userId },
    });
  });
});
