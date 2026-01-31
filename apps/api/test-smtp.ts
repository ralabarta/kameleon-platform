/**
 * SMTP Test Script
 * Run with: npx tsx test-smtp.ts
 */

import 'dotenv/config';
import nodemailer from 'nodemailer';

async function testSMTP() {
  console.log('🔧 Testing SMTP Connection...\n');

  const config = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '',
  };

  console.log('📋 Configuration:');
  console.log(`   Host: ${config.host}`);
  console.log(`   Port: ${config.port}`);
  console.log(`   Secure: ${config.secure}`);
  console.log(`   User: ${config.user}`);
  console.log(`   Pass: ${'*'.repeat(config.pass.length)} (${config.pass.length} chars)`);
  console.log(`   From: ${config.from}`);
  console.log('');

  if (config.pass.replace(/\s/g, '').length !== 16) {
    console.log('⚠️  WARNING: App Password should be 16 characters (without spaces)');
    console.log(`   Current length: ${config.pass.replace(/\s/g, '').length} chars`);
    console.log('');
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  console.log('🔌 Verifying SMTP connection...');
  
  try {
    await transporter.verify();
    console.log('✅ SMTP Connection VERIFIED!\n');

    // Try sending a test email
    console.log('📧 Sending test email...');
    const result = await transporter.sendMail({
      from: config.from,
      to: config.user, // Send to self
      subject: '✅ SMTP Test - Kameleon Platform',
      text: 'If you received this email, SMTP is working correctly!',
      html: '<h1>✅ SMTP Test Successful</h1><p>If you received this email, SMTP is working correctly!</p>',
    });

    console.log('✅ Test email sent!');
    console.log(`   Message ID: ${result.messageId}`);
    console.log(`   Sent to: ${config.user}`);
  } catch (error: any) {
    console.log('❌ SMTP Connection FAILED!\n');
    console.log('Error details:');
    console.log(`   Code: ${error.code}`);
    console.log(`   Command: ${error.command}`);
    console.log(`   Response: ${error.response}`);
    console.log('');
    
    if (error.code === 'EAUTH') {
      console.log('💡 This is an authentication error. Check:');
      console.log('   1. Is the App Password complete (16 characters)?');
      console.log('   2. Was it generated for the correct Google account?');
      console.log('   3. Is SMTP_USER the same email used to generate the App Password?');
    }
  }
}

testSMTP();
