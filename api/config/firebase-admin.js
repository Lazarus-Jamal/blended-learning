const admin = require('firebase-admin');

// In production, you should use a service account key file
// For now, we'll initialize with default credentials if available
// or a placeholder logic
const serviceAccount = require('./blended-learning-89dc5-firebase-adminsdk-fbsvc-38e6ebe70e.json');

if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('Firebase Admin initialized');
  } catch (error) {
    console.error('Firebase Admin initialization error:', error.stack);
  }
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };
