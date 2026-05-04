import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, enableMultiTabIndexedDbPersistence, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Ativar persistência offline (IndexedDB)
enableMultiTabIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    // Múltiplas abas abertas, a persistência só funciona numa de cada vez
    console.warn('Persistência do Firestore falhou: múltiplas abas abertas.');
  } else if (err.code === 'unimplemented') {
    // O navegador não suporta IndexedDB
    console.warn('Persistência do Firestore não suportada neste navegador.');
  }
});

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const signIn = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result;
  } catch (error: any) {
    console.error('Sign-in error:', error);
    if (error.code === 'auth/popup-blocked') {
      throw new Error('O popup foi bloqueado pelo navegador. Por favor, permita popups ou abra a aplicação num novo separador.');
    } else if (error.code === 'auth/cancelled-popup-request') {
      throw new Error('O pedido de login foi cancelado. Aguarde um momento e tente novamente.');
    } else if (error.code === 'auth/popup-closed-by-user') {
      throw new Error('O login foi interrompido. Por favor, conclua o processo no popup.');
    }
    throw error;
  }
};
export const signOut = () => auth.signOut();

// Connection test as required by instructions
async function testConnection() {
  try {
    // Attempting to get a non-existent doc just to check connectivity
    await getDocFromServer(doc(db, 'system', 'connection-test'));
    console.log('Firebase connection verified');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();
