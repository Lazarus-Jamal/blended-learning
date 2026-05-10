const express = require('express');
const router = express.Router();
const { auth, db } = require('../config/firebase-admin');

// ─── Middleware : vérification token admin ────────────────────────────────────

async function requireAdmin(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Token manquant' });

    const decoded = await auth.verifyIdToken(token);
    const userDoc = await db.collection('users').doc(decoded.uid).get();
    const role = userDoc.data()?.role;

    if (role !== 'admin') {
      return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
    }
    req.adminUid = decoded.uid;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token invalide' });
  }
}

// ─── GET /api/users — Liste tous les utilisateurs ─────────────────────────────

router.get('/', requireAdmin, async (req, res) => {
  try {
    const snapshot = await db.collection('users').orderBy('createdAt', 'desc').get();
    const users = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
    res.json({ users });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── POST /api/users — Créer un utilisateur ───────────────────────────────────

router.post('/', requireAdmin, async (req, res) => {
  const { email, password, name, role } = req.body;

  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: 'Tous les champs sont requis (email, password, name, role)' });
  }

  const validRoles = ['student', 'teacher', 'admin'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: `Rôle invalide. Valeurs acceptées : ${validRoles.join(', ')}` });
  }

  try {
    const userRecord = await auth.createUser({ email, password, displayName: name });

    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      name,
      email,
      role,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      message: 'Utilisateur créé avec succès',
      user: { uid: userRecord.uid, name, email, role },
    });
  } catch (e) {
    const msg = e.code === 'auth/email-already-exists'
      ? 'Cette adresse email est déjà utilisée'
      : e.message;
    res.status(400).json({ error: msg });
  }
});

// ─── PATCH /api/users/:uid/role — Changer le rôle ────────────────────────────

router.patch('/:uid/role', requireAdmin, async (req, res) => {
  const { uid } = req.params;
  const { role } = req.body;

  const validRoles = ['student', 'teacher', 'admin'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Rôle invalide' });
  }

  // Empêcher l'admin de se rétrograder lui-même
  if (uid === req.adminUid && role !== 'admin') {
    return res.status(400).json({ error: 'Vous ne pouvez pas modifier votre propre rôle' });
  }

  try {
    await db.collection('users').doc(uid).update({ role });
    res.json({ message: `Rôle mis à jour : ${role}`, uid, role });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── DELETE /api/users/:uid — Supprimer un utilisateur ───────────────────────

router.delete('/:uid', requireAdmin, async (req, res) => {
  const { uid } = req.params;

  // Empêcher l'admin de se supprimer lui-même
  if (uid === req.adminUid) {
    return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
  }

  try {
    await auth.deleteUser(uid);
    await db.collection('users').doc(uid).delete();
    res.json({ message: 'Utilisateur supprimé avec succès', uid });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
