import { useState, useEffect } from 'react';
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc, query, orderBy, where, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Course {
  id: string;
  title: string;
  category: string;
  description: string;
  teacherId: string;
  teacherName: string;
  imageUrl: string;
  duration: string;
  modules: Module[];
  enrolledStudents: string[];
  rating: number;
  ratingCount: number;
  ratedBy: { [uid: string]: number }; // userId -> rating value
  isPublished: boolean;
  createdAt: string;
}

export interface Module {
  id: string;
  title: string;
  type: 'video' | 'pdf' | 'audio' | 'quiz' | 'exercice';
  url?: string;
  duration: string;
  order: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface Question {
  id: string;
  text: string;
  type: 'mcq' | 'text';
  options?: string[];
  correctAnswer?: any;
  points: number;
}

export interface Assessment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  questions: Question[];
  passingScore: number;
  timeLimit?: number; // minutes
}

export interface Submission {
  id: string;
  assessmentId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  answers: any[];
  score: number;
  totalPoints: number;
  isPassed: boolean;
  status: 'pending' | 'graded';
  teacherFeedback?: string;
  gradedBy?: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  avatar?: string;
  bio?: string;
  phone?: string;
  createdAt: string;
  enrolledCourses?: string[];
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  participants: string[]; // [uid1, uid2]
  lastMessage?: string;
  lastMessageAt?: string;
  participantNames: { [uid: string]: string };
}

export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'course' | 'grade';
  title: string;
  body: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface Discussion {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  category: string;
  replies: number;
  likes: number;
  createdAt: string;
}

// ─── Hook: Statistiques Admin ─────────────────────────────────────────────────


// ─── Hook: Liste des cours (temps réel) ───────────────────────────────────────

export function useCourses(teacherId?: string, studentId?: string) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = collection(db, 'courses');
    let q = query(ref, orderBy('createdAt', 'desc'));
    
    if (teacherId) {
      q = query(ref, where('teacherId', '==', teacherId));
    } else if (studentId) {
      q = query(ref, where('enrolledStudents', 'array-contains', studentId));
    }

    const unsub = onSnapshot(q, snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
      // Trier manuellement par date pour éviter l'erreur d'index composite
      setCourses(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      setLoading(false);
    }, err => {
      console.error('Courses snapshot error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [teacherId, studentId]);

  return { courses, loading };
}

// ─── Hook: Liste des utilisateurs ─────────────────────────────────────────────

export function useUsers() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), snap => {
      setUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return { users, loading };
}

// ─── Hook: Forum discussions ───────────────────────────────────────────────────

export function useDiscussions(category?: string) {
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = collection(db, 'discussions');
    let q = query(ref, orderBy('createdAt', 'desc'));
    
    if (category && category !== 'Tous') {
      q = query(ref, where('category', '==', category), orderBy('createdAt', 'desc'));
    }

    const unsub = onSnapshot(q, snap => {
      setDiscussions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Discussion)));
      setLoading(false);
    }, () => setLoading(false));
    
    return () => unsub();
  }, [category]);

  return { discussions, loading };
}

// ─── Hook: Catégories (temps réel) ───────────────────────────────────────────

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('name', 'asc'));
    const unsub = onSnapshot(q, snap => {
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() } as Category)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  return { categories, loading };
}

// ─── Actions Firestore ────────────────────────────────────────────────────────

export async function updateUserRole(uid: string, role: 'admin' | 'teacher' | 'student') {
  await updateDoc(doc(db, 'users', uid), { role });
}

export async function deleteCourse(courseId: string) {
  await deleteDoc(doc(db, 'courses', courseId));
}

export async function createCourse(course: Omit<Course, 'id'>) {
  const ref = doc(collection(db, 'courses'));
  await setDoc(ref, { ...course, createdAt: new Date().toISOString() });
  return ref.id;
}

export async function updateCourse(courseId: string, data: Partial<Course>) {
  await updateDoc(doc(db, 'courses', courseId), { ...data, updatedAt: new Date().toISOString() });
}

export async function publishCourse(courseId: string) {
  await updateDoc(doc(db, 'courses', courseId), { isPublished: true, publishedAt: new Date().toISOString() });
}

export async function getCourse(courseId: string): Promise<Course | null> {
  const snap = await getDoc(doc(db, 'courses', courseId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Course;
}

export async function rateCourse(courseId: string, uid: string, score: number) {
  const courseRef = doc(db, 'courses', courseId);
  const snap = await getDoc(courseRef);
  if (!snap.exists()) return;

  const data = snap.data() as Course;
  const ratedBy = data.ratedBy || {};
  
  let newRatingCount = data.ratingCount || 0;
  let newRatingSum = (data.rating || 0) * newRatingCount;

  if (ratedBy[uid]) {
    // Le user a déjà noté, on remplace l'ancienne note
    newRatingSum = newRatingSum - ratedBy[uid] + score;
  } else {
    // Nouvelle note
    newRatingCount += 1;
    newRatingSum += score;
  }

  const newAverage = newRatingSum / newRatingCount;

  await updateDoc(courseRef, {
    rating: newAverage,
    ratingCount: newRatingCount,
    [`ratedBy.${uid}`]: score
  });
}

export async function createDiscussion(discussion: Omit<Discussion, 'id'>) {
  const ref = doc(collection(db, 'discussions'));
  await setDoc(ref, { ...discussion, createdAt: new Date().toISOString() });
  return ref.id;
}

// ─── Actions Catégories ───────────────────────────────────────────────────────

export async function createCategory(name: string) {
  const slug = name.toLowerCase().replace(/ /g, '-').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const ref = doc(collection(db, 'categories'));
  await setDoc(ref, { name, slug, createdAt: new Date().toISOString() });
  return ref.id;
}

export async function updateCategory(id: string, name: string) {
  const slug = name.toLowerCase().replace(/ /g, '-').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  await updateDoc(doc(db, 'categories', id), { name, slug });
}

export async function deleteCategory(id: string) {
  await deleteDoc(doc(db, 'categories', id));
}

// ─── Actions Évaluations ──────────────────────────────────────────────────────

export async function saveAssessment(assessment: Omit<Assessment, 'id'> & { id?: string }) {
  const ref = assessment.id ? doc(db, 'assessments', assessment.id) : doc(collection(db, 'assessments'));
  await setDoc(ref, { ...assessment, id: ref.id, updatedAt: new Date().toISOString() }, { merge: true });
  return ref.id;
}

export async function getAssessmentByCourse(courseId: string): Promise<Assessment | null> {
  const q = query(collection(db, 'assessments'), where('courseId', '==', courseId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() } as Assessment;
}

// ─── Actions Soumissions ──────────────────────────────────────────────────────

export async function saveSubmission(submission: Omit<Submission, 'id'>) {
  const ref = doc(collection(db, 'submissions'));
  await setDoc(ref, { ...submission, id: ref.id });
  return ref.id;
}

export async function updateSubmission(id: string, data: Partial<Submission>) {
  await updateDoc(doc(db, 'submissions', id), { ...data, updatedAt: new Date().toISOString() });
}

export function useSubmissions(studentId?: string, courseId?: string) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = query(collection(db, 'submissions'), orderBy('createdAt', 'desc'));
    if (studentId) q = query(q, where('studentId', '==', studentId));
    if (courseId) q = query(q, where('courseId', '==', courseId));

    const unsub = onSnapshot(q, snap => {
      setSubmissions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Submission)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [studentId, courseId]);

  return { submissions, loading };
}

// ─── Hooks de Statistiques ───────────────────────────────────────────────────

export function useStudentStats(uid: string) {
  const [stats, setStats] = useState({ enrolled: 0, available: 0, completed: 0, average: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    
    // Tous les cours publiés (disponibles)
    const qAvailable = query(collection(db, 'courses'), where('isPublished', '==', true));
    // Cours inscrits
    const qEnrolled = query(collection(db, 'courses'), where('enrolledStudents', 'array-contains', uid));
    // Soumissions
    const qSubmissions = query(collection(db, 'submissions'), where('studentId', '==', uid));

    const unsubAvailable = onSnapshot(qAvailable, snap => {
      setStats(prev => ({ ...prev, available: snap.size }));
    });

    const unsubCourses = onSnapshot(qEnrolled, snap => {
      setStats(prev => ({ ...prev, enrolled: snap.size }));
    });

    const unsubSub = onSnapshot(qSubmissions, snap => {
      const subs = snap.docs.map(d => d.data() as Submission);
      const passed = subs.filter(s => s.isPassed).length;
      const avg = subs.length > 0 ? subs.reduce((acc, s) => acc + (s.score / s.totalPoints), 0) / subs.length * 100 : 0;
      setStats(prev => ({ ...prev, completed: passed, average: Math.round(avg) }));
      setLoading(false);
    });

    return () => { unsubAvailable(); unsubCourses(); unsubSub(); };
  }, [uid]);

  return { stats, loading };
}

export function useTeacherStats(uid: string) {
  const [stats, setStats] = useState({ courses: 0, totalStudents: 0, submissions: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    const qCourses = query(collection(db, 'courses'), where('teacherId', '==', uid));
    
    const unsub = onSnapshot(qCourses, snap => {
      const coursesData = snap.docs.map(d => d.data() as Course);
      const totalStudents = coursesData.reduce((acc, c) => acc + (c.enrolledStudents?.length || 0), 0);
      setStats({
        courses: snap.size,
        totalStudents,
        submissions: 0 // On pourrait ajouter un count des submissions liées à ces cours
      });
      setLoading(false);
    });

    return unsub;
  }, [uid]);

  return { stats, loading };
}

// ─── Actions Messagerie ──────────────────────────────────────────────────────

export async function startConversation(user1: UserProfile, user2: UserProfile) {
  const participants = [user1.uid, user2.uid].sort();
  const convId = participants.join('_');
  const ref = doc(db, 'conversations', convId);
  const snap = await getDoc(ref);
  
  if (!snap.exists()) {
    await setDoc(ref, {
      id: convId,
      participants,
      participantNames: {
        [user1.uid]: user1.name,
        [user2.uid]: user2.name
      },
      createdAt: new Date().toISOString()
    });
  }
  return convId;
}

export async function sendMessage(convId: string, senderId: string, senderName: string, text: string) {
  const ref = doc(collection(db, 'messages'));
  const msg = {
    id: ref.id,
    conversationId: convId,
    senderId,
    senderName,
    text,
    createdAt: new Date().toISOString()
  };
  await setDoc(ref, msg);
  await updateDoc(doc(db, 'conversations', convId), {
    lastMessage: text,
    lastMessageAt: msg.createdAt
  });
}

export function useConversations(uid: string) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(collection(db, 'conversations'), where('participants', 'array-contains', uid), orderBy('lastMessageAt', 'desc'));
    return onSnapshot(q, snap => {
      setConversations(snap.docs.map(d => ({ id: d.id, ...d.data() } as Conversation)));
      setLoading(false);
    }, () => setLoading(false));
  }, [uid]);

  return { conversations, loading };
}

export function useMessages(convId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!convId) return;
    const q = query(collection(db, 'messages'), where('conversationId', '==', convId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, snap => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() } as Message)));
      setLoading(false);
    }, () => setLoading(false));
  }, [convId]);

  return { messages, loading };
}

// ─── Actions Notifications ────────────────────────────────────────────────────

export async function addNotification(notif: Omit<Notification, 'id' | 'read' | 'createdAt'>) {
  const ref = doc(collection(db, 'notifications'));
  await setDoc(ref, { ...notif, id: ref.id, read: false, createdAt: new Date().toISOString() });
}

export function useNotifications(uid: string) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(collection(db, 'notifications'), where('userId', '==', uid), orderBy('createdAt', 'desc'));
    return onSnapshot(q, snap => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() } as Notification)));
      setLoading(false);
    }, () => setLoading(false));
  }, [uid]);

  return { notifications, loading };
}

export async function markNotificationRead(id: string) {
  await updateDoc(doc(db, 'notifications', id), { read: true });
}

export function useAdminStats() {
  const [stats, setStats] = useState({ users: 0, students: 0, teachers: 0, courses: 0, submissions: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), snap => {
      const users = snap.docs.map(d => d.data());
      setStats(prev => ({ 
        ...prev, 
        users: snap.size,
        students: users.filter(u => u.role === 'student').length,
        teachers: users.filter(u => u.role === 'teacher').length
      }));
    });
    const unsubCourses = onSnapshot(collection(db, 'courses'), snap => {
      setStats(prev => ({ ...prev, courses: snap.size }));
    });
    const unsubSub = onSnapshot(collection(db, 'submissions'), snap => {
      setStats(prev => ({ ...prev, submissions: snap.size }));
      setLoading(false);
    });

    return () => { unsubUsers(); unsubCourses(); unsubSub(); };
  }, []);

  return { stats, loading };
}

export async function seedSampleData(adminUid: string) {
  // Ajouter des données de démonstration si la collection courses est vide
  const snap = await getDocs(collection(db, 'courses'));
  if (snap.size > 0) return;

  const courses = [
    {
      title: "L'essentiel de l'Agroécologie",
      category: 'Agroécologie',
      description: "Apprenez les principes fondamentaux de l'agroécologie pour transformer votre exploitation. Ce cours couvre la régénération des sols, la biodiversité et les cycles naturels.",
      teacherId: adminUid,
      teacherName: 'Administrateur Blended',
      imageUrl: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=400',
      duration: '12h 30m',
      modules: [
        { id: 'm1', title: "Comprendre l'écosystème local", duration: '45 min', type: 'video', order: 1 },
        { id: 'm2', title: 'Les bases de la permaculture', duration: '1h 15min', type: 'video', order: 2 },
        { id: 'm3', title: "Gestion de l'eau et irrigation", duration: '30 min', type: 'pdf', order: 3 },
        { id: 'm4', title: 'Quiz: Les fondamentaux', duration: '15 min', type: 'quiz', order: 4 },
      ],
      enrolledStudents: [],
      rating: 4.8,
      isPublished: true,
      createdAt: new Date().toISOString(),
    },
    {
      title: 'Design en Permaculture',
      category: 'Permaculture',
      description: 'Maîtrisez les principes du design en permaculture pour créer des systèmes agricoles résilients et productifs.',
      teacherId: adminUid,
      teacherName: 'Administrateur Blended',
      imageUrl: 'https://images.unsplash.com/photo-1592419044706-39796d40f98c?auto=format&fit=crop&q=80&w=400',
      duration: '15h 45m',
      modules: [
        { id: 'm1', title: 'Introduction à la permaculture', duration: '1h', type: 'video', order: 1 },
        { id: 'm2', title: 'Observation et analyse', duration: '45 min', type: 'video', order: 2 },
      ],
      enrolledStudents: [],
      rating: 4.9,
      isPublished: true,
      createdAt: new Date().toISOString(),
    },
    {
      title: 'Gestion de Ferme Durable',
      category: 'Gestion',
      description: 'Gérez efficacement votre exploitation agricole avec des pratiques durables et rentables.',
      teacherId: adminUid,
      teacherName: 'Administrateur Blended',
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=400',
      duration: '8h 20m',
      modules: [],
      enrolledStudents: [],
      rating: 4.7,
      isPublished: true,
      createdAt: new Date().toISOString(),
    },
  ];

  const discussions = [
    {
      title: 'Meilleures pratiques pour le compostage en zone humide',
      content: "Bonjour à tous, je cherche des conseils pour améliorer mon compostage en zone humide...",
      authorId: adminUid,
      authorName: 'Administrateur Blended',
      category: 'Agroécologie',
      replies: 24,
      likes: 45,
      createdAt: new Date().toISOString(),
    },
    {
      title: 'Défis de la certification bio au Cameroun',
      content: "Quelqu'un a déjà tenté la certification bio ? Quels sont vos retours ?",
      authorId: adminUid,
      authorName: 'Administrateur Blended',
      category: 'Gestion',
      replies: 12,
      likes: 30,
      createdAt: new Date().toISOString(),
    },
  ];

  await Promise.all([
    ...courses.map(c => { const ref = doc(collection(db, 'courses')); return setDoc(ref, c); }),
    ...discussions.map(d => { const ref = doc(collection(db, 'discussions')); return setDoc(ref, d); }),
  ]);

  console.log('✅ Données de démo injectées dans Firestore');
}
