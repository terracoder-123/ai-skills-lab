// Firebase web app settings. They are public by design (every Firebase web app ships them in its code);
// what protects the data is firestore.rules. The Google sign-in pop-up runs on the default
// firebaseapp.com auth domain, which Firebase's Google sign-in setup already trusts.
export const firebaseConfig = {
  apiKey: "AIzaSyCSTMX_2MnTM95f8Z0gSmRUbKyYUw92i74",
  authDomain: "ai-skills-lab-ar26.firebaseapp.com",
  projectId: "ai-skills-lab-ar26",
  appId: "1:383901602829:web:f09840d1a9fae88c7e7144",
};

// Sign-in only runs on the site's own addresses (the ones allowed in Firebase Authentication), so the
// GitHub Pages mirror simply works without accounts.
const HOSTS = ["ai-skills-lab.online", "ai-skills-lab-ar26.web.app", "ai-skills-lab-ar26.firebaseapp.com"];
const onSite = () => { try { return HOSTS.includes(location.hostname); } catch { return false; } };
export const configured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.appId) && onSite();

// Local testing against the Firebase emulators: on localhost, with localStorage "asl-emulators" set to "1"
export const emulators = () => {
  try {
    return ["localhost", "127.0.0.1"].includes(location.hostname) && localStorage.getItem("asl-emulators") === "1";
  } catch {
    return false;
  }
};
export const EMU = { projectId: "demo-asl", auth: "http://127.0.0.1:9099", firestore: ["127.0.0.1", 8080] };
