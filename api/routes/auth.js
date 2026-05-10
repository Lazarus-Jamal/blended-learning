const express = require('express');
const router = express.Router();
const { auth, db } = require('../config/firebase-admin');

// Register a new user
router.get('/test', (req, res) => {
  res.json({ status: 'online', message: 'API is working correctly', timestamp: new Date().toISOString() });
});

router.post('/register', async (req, res) => {
  const { email, password, name, role } = req.body;

  try {
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name,
    });

    // Save additional profile info in Firestore
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      name,
      email,
      role,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      message: 'User registered successfully',
      uid: userRecord.uid,
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(400).json({ error: error.message });
  }
});

// Login (In a real REST API, you'd verify the ID token sent from the client)
// But for a custom API, you might want to return a custom token
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  // Note: Firebase Admin SDK doesn't have a direct "signInWithEmailAndPassword" method.
  // Usually, the client handles the login and sends the ID token to the server for verification.
  // Or you use the Firebase Auth REST API directly.
  
  try {
    // This is a placeholder for custom login logic if needed
    res.status(200).json({ message: 'Login endpoint reached. Verification should happen via ID Token.' });
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
});

// Verify ID Token
router.post('/verify-token', async (req, res) => {
  const { idToken } = req.body;

  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    const user = await auth.getUser(decodedToken.uid);
    const userDoc = await db.collection('users').doc(user.uid).get();
    
    let userData = {
      uid: user.uid,
      email: user.email,
      name: user.displayName || 'Utilisateur',
      role: 'student' // Default role if not found
    };

    if (userDoc.exists) {
      userData = { ...userData, ...userDoc.data() };
    }

    res.status(200).json({ user: userData });
  } catch (error) {
    console.error('Verify Token Error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
