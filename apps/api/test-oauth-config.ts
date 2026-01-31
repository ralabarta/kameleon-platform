/**
 * OAuth Config Test Script
 * Run with: npx tsx test-oauth-config.ts
 */

import 'dotenv/config';

console.log('🔧 Testing OAuth Configuration...\n');

const config = {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  OAUTH_CALLBACK_URL: process.env.OAUTH_CALLBACK_URL || '',
};

console.log('📋 Configuration:');
console.log(`   GOOGLE_CLIENT_ID: ${config.GOOGLE_CLIENT_ID ? config.GOOGLE_CLIENT_ID.substring(0, 20) + '...' : '❌ NOT SET'}`);
console.log(`   GOOGLE_CLIENT_SECRET: ${config.GOOGLE_CLIENT_SECRET ? config.GOOGLE_CLIENT_SECRET.substring(0, 10) + '...' : '❌ NOT SET'}`);
console.log(`   OAUTH_CALLBACK_URL: ${config.OAUTH_CALLBACK_URL || '❌ NOT SET'}`);
console.log('');

const isConfigured = !!(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET);
console.log(`🔑 isGoogleOAuthConfigured(): ${isConfigured ? '✅ TRUE' : '❌ FALSE'}`);

if (!isConfigured) {
  console.log('\n💡 Make sure your .env file contains:');
  console.log('   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com');
  console.log('   GOOGLE_CLIENT_SECRET=GOCSPX-...');
  console.log('   OAUTH_CALLBACK_URL=http://localhost:4000');
}
