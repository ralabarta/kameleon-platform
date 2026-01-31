import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('=== TENANTS ===');
  const tenants = await prisma.tenant.findMany({
    select: { id: true, slug: true, name: true },
  });
  console.log(JSON.stringify(tenants, null, 2));

  console.log('\n=== MEMBERSHIPS (Admin users) ===');
  const memberships = await prisma.membership.findMany({
    where: { user: { email: { contains: 'admin' } } },
    select: {
      userId: true,
      tenantId: true,
      status: true,
      role: { select: { name: true } },
      user: { select: { email: true } },
      tenant: { select: { slug: true } },
    },
  });
  console.log(JSON.stringify(memberships, null, 2));

  console.log('\n=== PROJECTS ===');
  const projects = await prisma.project.findMany({
    select: { id: true, name: true, tenantId: true },
  });
  console.log(JSON.stringify(projects, null, 2));

  console.log('\n=== WORK ITEMS ===');
  const workItems = await prisma.workItem.findMany({
    select: {
      id: true,
      key: true,
      title: true,
      project: { select: { name: true, tenantId: true } },
    },
    take: 5,
  });
  console.log(JSON.stringify(workItems, null, 2));

  console.log('\n=== PROJECT MEMBERS ===');
  const projectMembers = await prisma.projectMember.findMany({
    select: {
      userId: true,
      projectId: true,
      project: { select: { name: true } },
      user: { select: { email: true, name: true } },
    },
  });
  console.log(JSON.stringify(projectMembers, null, 2));

  console.log('\n=== USERS ===');
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true },
  });
  console.log(JSON.stringify(users, null, 2));

  console.log('\n=== RUBIEL MEMBERSHIP ===');
  const rubielMembership = await prisma.membership.findFirst({
    where: { user: { email: 'rubiel.labarta@gmail.com' } },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
      tenant: { select: { slug: true } },
    },
  });
  console.log(JSON.stringify(rubielMembership, null, 2));

  await prisma.$disconnect();
}

main();
