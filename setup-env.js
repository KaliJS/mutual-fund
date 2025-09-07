#!/usr/bin/env node

/**
 * Interactive Firebase Environment Setup Script
 * Run with: node setup-env.js
 */

const readline = require('readline');
const fs = require('fs');
const path = require('path');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('\n🔥 Firebase Environment Setup for Mutual Fund Tracker\n');
  console.log('This script will help you create your .env.local file with Firebase credentials.\n');
  console.log('Please have your Firebase project ready. If you haven\'t created one yet, follow the firebase-setup-guide.md\n');

  try {
    // Client-side Firebase config
    console.log('📱 CLIENT-SIDE FIREBASE CONFIG (from Project Settings → Web app):');
    const apiKey = await askQuestion('Enter your Firebase API Key: ');
    const authDomain = await askQuestion('Enter your Auth Domain (project-id.firebaseapp.com): ');
    const projectId = await askQuestion('Enter your Project ID: ');
    const storageBucket = await askQuestion('Enter your Storage Bucket (project-id.appspot.com): ');
    const messagingSenderId = await askQuestion('Enter your Messaging Sender ID: ');
    const appId = await askQuestion('Enter your App ID: ');

    console.log('\n🔐 SERVER-SIDE FIREBASE ADMIN CONFIG (from Service Account JSON):');
    const adminProjectId = await askQuestion('Enter Project ID (same as above): ') || projectId;
    const clientEmail = await askQuestion('Enter Client Email (from service account): ');
    console.log('For Private Key: Copy the entire private_key value from your service account JSON file');
    const privateKey = await askQuestion('Enter Private Key (including quotes and \\n): ');

    // NextAuth not needed - using Firebase Auth directly

    console.log('\n🔄 INDIAN STOCK MARKET API (Primary Data Source):');
    const indianAPIKey = await askQuestion('Enter Indian API Key (default: sk-live-CpxFGwOgPJlsuLTQTxmQs8bHC8TxwT52A4mPjEOP): ') || 'sk-live-CpxFGwOgPJlsuLTQTxmQs8bHC8TxwT52A4mPjEOP';

    console.log('\n📧 GOOGLE OAUTH (Optional - press Enter to skip):');
    const googleClientId = await askQuestion('Enter Google Client ID (optional): ');
    const googleClientSecret = await askQuestion('Enter Google Client Secret (optional): ');

    // Generate .env.local content
    const envContent = `# ===== CLIENT-SIDE FIREBASE CONFIG =====
NEXT_PUBLIC_FIREBASE_API_KEY=${apiKey}
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${authDomain}
NEXT_PUBLIC_FIREBASE_PROJECT_ID=${projectId}
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${storageBucket}
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${messagingSenderId}
NEXT_PUBLIC_FIREBASE_APP_ID=${appId}

# ===== SERVER-SIDE FIREBASE ADMIN CONFIG =====
FIREBASE_PROJECT_ID=${adminProjectId}
FIREBASE_CLIENT_EMAIL=${clientEmail}
FIREBASE_PRIVATE_KEY=${privateKey}

# ===== INDIAN STOCK MARKET API =====
NEXT_PUBLIC_INDIAN_API_KEY=${indianAPIKey}

# ===== GOOGLE OAUTH (Optional - for Firebase Auth) =====
${googleClientId ? `GOOGLE_CLIENT_ID=${googleClientId}` : '# GOOGLE_CLIENT_ID=your_google_client_id'}
${googleClientSecret ? `GOOGLE_CLIENT_SECRET=${googleClientSecret}` : '# GOOGLE_CLIENT_SECRET=your_google_client_secret'}

# ===== OPTIONAL SERVICES =====
# TWILIO_ACCOUNT_SID=your_twilio_sid_for_sms_otp
# TWILIO_AUTH_TOKEN=your_twilio_token
# TWILIO_PHONE_NUMBER=your_twilio_phone
`;

    // Write to .env.local
    const envPath = path.join(process.cwd(), '.env.local');
    fs.writeFileSync(envPath, envContent);

    console.log('\n✅ Successfully created .env.local file!');
    console.log('\n📋 Next steps:');
    console.log('1. Restart your development server: npm run dev');
    console.log('2. Test authentication at http://localhost:3000/auth/signin');
    console.log('3. Create your first admin user (see firebase-setup-guide.md)');
    console.log('4. Access admin panel at http://localhost:3000/admin');
    console.log('\n🔍 If you encounter issues, check firebase-setup-guide.md for troubleshooting.');

  } catch (error) {
    console.error('\n❌ Error setting up environment:', error.message);
    console.log('\n📖 Please refer to firebase-setup-guide.md for manual setup instructions.');
  }

  rl.close();
}

if (require.main === module) {
  main();
}
