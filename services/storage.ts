import * as DocumentPicker from 'expo-document-picker';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';
import { getAuth } from 'firebase/auth';

export type UploadProgress = {
  progress: number;   // 0-100
  status: 'idle' | 'uploading' | 'done' | 'error';
  url?: string;
  error?: string;
};

// ─── Sélectionner et uploader un PDF ─────────────────────────────────────────

export async function pickAndUploadPDF(
  courseId: string,
  onProgress: (p: UploadProgress) => void
): Promise<string | null> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const file = result.assets[0];
    return await uploadFile(file.uri, file.name, `courses/${courseId}/pdfs`, 'application/pdf', onProgress);
  } catch (e: any) {
    onProgress({ progress: 0, status: 'error', error: e.message });
    return null;
  }
}

// ─── Sélectionner et uploader une vidéo ──────────────────────────────────────

export async function pickAndUploadVideo(
  courseId: string,
  onProgress: (p: UploadProgress) => void
): Promise<string | null> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'video/*',
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const file = result.assets[0];
    const sizeMB = (file.size || 0) / (1024 * 1024);

    // Avertissement si > 200 Mo
    if (sizeMB > 200) {
      onProgress({ progress: 0, status: 'error', error: `Fichier trop volumineux (${sizeMB.toFixed(0)} Mo). Utilisez YouTube pour les vidéos lourdes.` });
      return null;
    }

    return await uploadFile(file.uri, file.name, `courses/${courseId}/videos`, file.mimeType || 'video/mp4', onProgress);
  } catch (e: any) {
    onProgress({ progress: 0, status: 'error', error: e.message });
    return null;
  }
}

// ─── Upload générique vers Firebase Storage ───────────────────────────────────

async function uploadFile(
  uri: string,
  filename: string,
  path: string,
  mimeType: string,
  onProgress: (p: UploadProgress) => void
): Promise<string> {
  onProgress({ progress: 0, status: 'uploading' });

  // Convertir l'URI en blob
  const response = await fetch(uri);
  const blob = await response.blob();

  // Nom unique avec timestamp
  const ext = filename.split('.').pop();
  const safeName = `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  const storageRef = ref(storage, `${path}/${safeName}`);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob, { contentType: mimeType });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        onProgress({ progress, status: 'uploading' });
      },
      (error) => {
        onProgress({ progress: 0, status: 'error', error: error.message });
        reject(error);
      },
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        onProgress({ progress: 100, status: 'done', url });
        resolve(url);
      }
    );
  });
}
