const admin = require('../config/firebase-admin').admin;
const db = require('../config/firebase-admin').db;

async function createAdmin() {
  const email = 'admin@blended-learning.com';
  const password = 'Admin1234!';
  const name = 'Administrateur Blended';

  try {
    // Create user in Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: name,
    });

    // Create profile in Firestore with admin role
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      name,
      email,
      role: 'admin',
      createdAt: new Date().toISOString(),
    });

    console.log('✅ Compte Admin créé avec succès !');
    console.log('Email:', email);
    console.log('Password:', password);
    process.exit(0);
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      console.log('ℹ️ Le compte admin existe déjà.');
      // Update role to admin just in case
      const user = await admin.auth().getUserByEmail(email);
      await db.collection('users').doc(user.uid).set({
        role: 'admin'
      }, { merge: true });
      console.log('✅ Rôle mis à jour vers "admin".');
    } else {
      console.error('❌ Erreur lors de la création de l\'admin:', error.message);
      console.dir(error);
    }
    process.exit(1);
  }
}

createAdmin();
