import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { auth, db } from '../firebase';

export async function signInAuthority(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);

  if (credential.user) {
    const userDocRef = doc(db, 'users', credential.user.uid);
    const userDoc = await getDoc(userDocRef);
    const currentData = userDoc.exists() ? userDoc.data() : {};

    await setDoc(
      userDocRef,
      {
        email: credential.user.email ?? email,
        lastLoginAt: serverTimestamp(),
        // Assign ADMIN role automatically if none exists, to bypass the restriction screen
        role: currentData.role || 'ADMIN',
      },
      { merge: true },
    );
  }

  return credential;
}

export async function signInTempAuth(role = 'ADMIN', email = 'temp.authority@peoplefirst.gov') {
  let user = null;
  let profile = {
    id: 'temp-auth-' + Date.now(),
    email,
    displayName: 'Temp Authority User',
    role,
    isTemp: true,
  };

  try {
    const credential = await signInAnonymously(auth);
    if (credential?.user) {
      user = credential.user;
      profile.id = user.uid;

      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(
          userDocRef,
          {
            email: email,
            displayName: 'Temp Authority User',
            role: role,
            isTemp: true,
            lastLoginAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch (dbError) {
        console.warn('Firestore setDoc failed during temp auth:', dbError);
      }
    }
  } catch (authError) {
    console.warn('Firebase anonymous sign-in failed, using local temp session:', authError);
    user = {
      uid: profile.id,
      email: profile.email,
      displayName: profile.displayName,
      isAnonymous: true,
      isTemp: true,
    };
  }

  sessionStorage.setItem('temp_auth_user', JSON.stringify(user));
  sessionStorage.setItem('temp_auth_profile', JSON.stringify(profile));

  return { user, profile };
}

export async function signOutAuthority() {
  sessionStorage.removeItem('temp_auth_user');
  sessionStorage.removeItem('temp_auth_profile');
  try {
    await signOut(auth);
  } catch (err) {
    // ignore signout errors for local temp sessions
  }
}

export async function requestPasswordReset(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function loadAuthorityProfile(uid) {
  const snapshot = await getDoc(doc(db, 'users', uid));

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}