/**
 * Firebase web config for this copy of MyDay.
 * Firebase console → Project settings → General → Your apps → SDK setup and configuration.
 *
 * These values identify the project and are meant to be public. What protects the
 * data is the sign-in plus the rules in firestore.rules, never this file.
 *
 * Set it to null to run MyDay with local storage only.
 */
const projectConfig = {
  apiKey: 'AIzaSyCI3KcPbRyDnx90QVPilm0SBXmqaCwqPdw',
  authDomain: 'mydayplan-f6393.firebaseapp.com',
  projectId: 'mydayplan-f6393',
  storageBucket: 'mydayplan-f6393.firebasestorage.app',
  messagingSenderId: '432838071778',
  appId: '1:432838071778:web:6a268b9d5ab9cdffb055bb',
};

/** `npm run dev` with VITE_FIREBASE_EMULATOR=1 uses the local emulator instead. */
export const useEmulator = Boolean(import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATOR);

export const firebaseConfig = useEmulator
  ? { apiKey: 'demo-key', projectId: 'demo-myday', appId: 'demo-app' }
  : projectConfig;

export const isCloudConfigured = Boolean(firebaseConfig);
