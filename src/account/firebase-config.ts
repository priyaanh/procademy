/* Online accounts (src/account/account.ts): the site owner's Firebase project. Fill this in once, following
   SETUP-ACCOUNTS.md; while it is null, profiles are kept on each device only.
   These values are not secrets: every Firebase web app publishes them. What keeps accounts safe is
   Firebase Authentication and the security rules in firestore.rules. */
window.PROCADEMY_FIREBASE = {
  apiKey: 'AIzaSyByxppJhdRMxbSUn4v-OdBuf7pdMzDaVAk',
  authDomain: 'procademy-9d972.firebaseapp.com',
  projectId: 'procademy-9d972',
  appId: '1:173526142318:web:447fa2c7a0222bc5b5c57f',
  // the sign-in buttons on the Profile page, each once it is switched on in Firebase (SETUP-ACCOUNTS.md):
  // any of 'google', 'github', 'facebook'
  signIn: ['google'],
};
