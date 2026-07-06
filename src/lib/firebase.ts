import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "calm-protocol-cgtt6",
  appId: "1:38744884952:web:d9befdf95516f813daf9ad",
  apiKey: "AIzaSyDaH0PhldU8ee1gPgPxbgs2p-yrUoZKVmU",
  authDomain: "calm-protocol-cgtt6.firebaseapp.com",
  storageBucket: "calm-protocol-cgtt6.firebasestorage.app",
  messagingSenderId: "38744884952"
};

const app = initializeApp(firebaseConfig);

// Initialize firestore with persistent offline cache and long polling to bypass iframe/sandbox blocking and prevent 10s timeout delays
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
}, "ai-studio-socialcardsbuild-1390e1da-277f-415b-96b8-7af6d9ff869b");

