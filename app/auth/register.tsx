import { useEffect } from 'react';
import { useRouter } from 'expo-router';

// Ce fichier redirige vers la page de connexion qui gère déjà l'inscription
export default function RegisterScreen() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/auth/login');
  }, []);
  return null;
}
