import React, { useEffect, useState } from 'react';
import {
  StyleSheet, View, Text, TouchableOpacity,
  ActivityIndicator, SafeAreaView, Dimensions,
  ImageBackground, Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../../../constants/Theme';
import { db } from '../../../config/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Submission, Course } from '../../../hooks/useFirestore';
import { ArrowLeft, Download, Share2, Award, ShieldCheck } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

export default function CertificateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => {
    if (!id) return;
    async function fetchData() {
      try {
        const sSnap = await getDoc(doc(db, 'submissions', id!));
        if (sSnap.exists()) {
          const sData = { id: sSnap.id, ...sSnap.data() } as Submission;
          setSubmission(sData);
          
          const cSnap = await getDoc(doc(db, 'courses', sData.courseId));
          if (cSnap.exists()) {
            setCourse({ id: cSnap.id, ...cSnap.data() } as Course);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [id]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `J'ai obtenu mon certificat Blended Learning pour le cours "${course?.title}" ! 🎓`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  if (loading) return <View style={styles.loadingBox}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (!submission || !course) return <View style={styles.errorBox}><Text>Certificat introuvable.</Text></View>;

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mon Certificat</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={handleShare}>
          <Share2 size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* Certificate Card */}
        <View style={styles.certificateContainer}>
          <View style={styles.certificateBody}>
            {/* Top Border/Pattern */}
            <View style={styles.topPattern} />
            
            {/* Logo/Badge */}
            <View style={styles.logoContainer}>
              <View style={styles.badgeOuter}>
                <Award size={40} color="#D4AF37" />
              </View>
              <Text style={styles.platformName}>BLENDED LEARNING PLATFORM</Text>
            </View>

            <Text style={styles.certTitle}>CERTIFICAT DE RÉUSSITE</Text>
            <Text style={styles.certSub}>Ce document atteste que</Text>

            <Text style={styles.studentName}>{submission.studentName}</Text>
            
            <View style={styles.divider} />
            
            <Text style={styles.certSub}>a complété avec succès le cours de formation en</Text>
            <Text style={styles.courseTitle}>{course.title}</Text>
            
            <View style={styles.footerRow}>
              <View style={styles.footerItem}>
                <Text style={styles.footerLabel}>DATE DE DÉLIVRANCE</Text>
                <Text style={styles.footerVal}>{new Date(submission.createdAt).toLocaleDateString()}</Text>
              </View>
              
              <View style={styles.sealContainer}>
                <ShieldCheck size={50} color="#15803d" style={{ opacity: 0.2 }} />
                <Text style={styles.sealText}>AUTHENTIFIÉ</Text>
              </View>

              <View style={styles.footerItem}>
                <Text style={styles.footerLabel}>ID CERTIFICAT</Text>
                <Text style={styles.footerVal}>{submission.id.substring(0, 8).toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.congratsText}>
          Félicitations ! Vous avez acquis de nouvelles compétences en entrepreneuriat vert.
        </Text>

        <TouchableOpacity style={styles.downloadBtn} onPress={handleShare}>
          <Download size={20} color="#fff" />
          <Text style={styles.downloadBtnText}>Partager le certificat</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f0f2f5' },
  header: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.md, 
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' 
  },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f8f9fa', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  headerBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1, padding: SPACING.lg, alignItems: 'center', justifyContent: 'center' },
  certificateContainer: { 
    width: '100%', aspectRatio: 0.75, backgroundColor: '#fff', 
    borderRadius: 8, ...SHADOWS.lg, padding: 10, borderWidth: 1, borderColor: '#e0e0e0' 
  },
  certificateBody: { 
    flex: 1, borderWeight: 2, borderColor: '#D4AF37', borderStyle: 'solid', 
    borderWidth: 2, padding: SPACING.xl, alignItems: 'center', backgroundColor: '#fff' 
  },
  topPattern: { 
    position: 'absolute', top: 0, left: 0, right: 0, height: 10, 
    backgroundColor: '#15803d', borderTopLeftRadius: 4, borderTopRightRadius: 4 
  },
  logoContainer: { alignItems: 'center', marginBottom: SPACING.xl },
  badgeOuter: { 
    width: 70, height: 70, borderRadius: 35, backgroundColor: '#fdfcf0', 
    justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#D4AF37', marginBottom: 8 
  },
  platformName: { fontSize: 12, fontWeight: '800', color: '#15803d', letterSpacing: 2 },
  certTitle: { fontSize: 22, fontWeight: '900', color: '#1a1a1a', marginTop: SPACING.md, letterSpacing: 1 },
  certSub: { fontSize: 13, color: '#666', marginTop: SPACING.lg, fontStyle: 'italic' },
  studentName: { fontSize: 28, fontWeight: '800', color: '#15803d', marginTop: SPACING.sm, textDecorationLine: 'underline' },
  divider: { width: 100, height: 2, backgroundColor: '#D4AF37', marginVertical: SPACING.lg },
  courseTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a', textAlign: 'center', marginTop: SPACING.sm },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%', marginTop: 'auto', paddingBottom: 20 },
  footerItem: { alignItems: 'center' },
  footerLabel: { fontSize: 8, fontWeight: '800', color: '#999', marginBottom: 4 },
  footerVal: { fontSize: 11, fontWeight: '700', color: '#333' },
  sealContainer: { alignItems: 'center', justifyContent: 'center' },
  sealText: { position: 'absolute', fontSize: 7, fontWeight: '900', color: '#15803d', opacity: 0.5 },
  congratsText: { textAlign: 'center', color: '#666', fontSize: 14, marginVertical: SPACING.xl, lineHeight: 20 },
  downloadBtn: { 
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.primary, 
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, width: '100%', justifyContent: 'center' 
  },
  downloadBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  loadingBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
