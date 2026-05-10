const admin = require('firebase-admin');

// Configuration Firebase Admin
let serviceAccount;

if (process.env.FIREBASE_CONFIG) {
  // En production (LWS), on lit la config depuis une variable d'environnement
  serviceAccount = JSON.parse(process.env.FIREBASE_CONFIG);
} else {
  // En local, on utilise le fichier JSON
  try {
    serviceAccount = require('./blended-learning-89dc5-firebase-adminsdk-fbsvc-38e6ebe70e.json');
  } catch (e) {
    console.warn("Fichier service account absent, assurez-vous que FIREBASE_CONFIG est définie.");
  }
}

if (!admin.apps.length && serviceAccount) {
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
