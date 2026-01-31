/**
 * Script to fix user password - ensures it's using bcrypt
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Fixing user password...');

  const user = await prisma.user.findUnique({
    where: { email: 'admin@demo.com' },
  });

  if (!user) {
    console.log('❌ User not found');
    return;
  }

  console.log('✅ User found:', user.email);
  
  // Check if it's a bcrypt hash (starts with $2a$, $2b$, or $2y$)
  const isBcrypt = user.hashedPassword.startsWith('$2');
  console.log('🔐 Current hash type:', isBcrypt ? 'bcrypt ✅' : 'SHA256 ❌');

  if (!isBcrypt) {
    console.log('⚠️  Password is not bcrypt, updating...');
    const newHash = await bcrypt.hash('demo123', 10);
    
    await prisma.user.update({
      where: { email: 'admin@demo.com' },
      data: { hashedPassword: newHash },
    });

    console.log('✅ Password updated to bcrypt');
  } else {
    // Test if password works
    const isValid = await bcrypt.compare('demo123', user.hashedPassword);
    if (isValid) {
      console.log('✅ Password is valid');
    } else {
      console.log('❌ Password is invalid, updating...');
      const newHash = await bcrypt.hash('demo123', 10);
      await prisma.user.update({
        where: { email: 'admin@demo.com' },
        data: { hashedPassword: newHash },
      });
      console.log('✅ Password updated');
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

