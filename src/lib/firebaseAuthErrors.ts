import { FirebaseError } from 'firebase/app';

export function getFirebaseAuthErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
  }

  switch (error.code) {
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not fully configured for this project. In Firebase Console, enable Authentication and the Email/Password sign-in method, then make sure this app uses the same Firebase project in `.env`.';
    case 'auth/operation-not-allowed':
      return 'Email/password login is disabled in Firebase Console. Enable it under Authentication > Sign-in method.';
    case 'auth/invalid-credential':
      return 'The email or password is incorrect.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'The email or password is incorrect.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Choose a password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/missing-email':
      return 'Please enter your email address first.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
}
