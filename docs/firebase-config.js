// Firebase web app settings. They are public by design (every Firebase web app ships them in its code);
// what protects the data is firestore.rules. Until apiKey and appId are filled in, signing in stays
// switched off and the site works exactly as it did without accounts.
export const firebaseConfig = {
  apiKey: "",
  authDomain: "ai-skills-lab-ar26.web.app",
  projectId: "ai-skills-lab-ar26",
  appId: "",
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
