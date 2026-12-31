import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, updateProfile }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, query, orderBy, limitToLast, onSnapshot, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDwdLznAjwo0XA4OGnFPq_2OlVfMK_5CyA",
  authDomain: "mon-chat-b2a6a.firebaseapp.com",
  projectId: "mon-chat-b2a6a",
  storageBucket: "mon-chat-b2a6a.firebasestorage.app",
  messagingSenderId: "831677502967",
  appId: "1:831677502967:web:72aa859b7b7d0766784af2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);
const erreur = e => alert(e.message);
let arreterListe, arreterChat, conversation;

$("inscrire").onclick = () =>
  createUserWithEmailAndPassword(auth, $("email").value, $("mdp").value).catch(erreur);
$("connecter").onclick = () =>
  signInWithEmailAndPassword(auth, $("email").value, $("mdp").value).catch(erreur);
$("sortir").onclick = () => signOut(auth);

function fermerChat() {
  if (arreterChat) arreterChat();
  conversation = null;
  $("messages").textContent = "";
  $("chat").hidden = true;
}
$("retour").onclick = () => {
  fermerChat();
  $("liste").hidden = false;
};

function ouvrirChat(autreId, autreNom) {
  fermerChat();
  conversation = [auth.currentUser.uid, autreId].sort().join("_");
  $("titre").textContent = autreNom;
  $("liste").hidden = true;
  $("chat").hidden = false;
  const q = query(collection(db, "conversations", conversation, "messages"),
    orderBy("date"), limitToLast(50));
  arreterChat = onSnapshot(q, snap => {
    $("messages").textContent = "";
    snap.forEach(d => {
      const p = document.createElement("p");
      p.textContent = d.data().texte;
      if (d.data().uid === auth.currentUser.uid) p.className = "moi";
      $("messages").appendChild(p);
    });
  }, erreur);
}

$("envoyer").onclick = () => {
  const texte = $("texte").value.trim();
  if (!texte || !conversation) return;
  addDoc(collection(db, "conversations", conversation, "messages"), {
    texte,
    uid: auth.currentUser.uid,
    date: serverTimestamp()
  }).catch(erreur);
  $("texte").value = "";
};

onAuthStateChanged(auth, user => {
  if (arreterListe) arreterListe();
  fermerChat();
  $("personnes").textContent = "";
  $("auth").hidden = !!user;
  $("liste").hidden = !user;
  if (!user) return;

  const nom = $("nom").value.trim() || user.displayName || user.email.split("@")[0];
  $("nom").value = "";
  $("mdp").value = "";
  updateProfile(user, { displayName: nom }).catch(erreur);
  setDoc(doc(db, "users", user.uid), { nom }).catch(erreur);

  arreterListe = onSnapshot(collection(db, "users"), snap => {
    $("personnes").textContent = "";
    snap.forEach(d => {
      if (d.id === user.uid) return;
      const b = document.createElement("button");
      b.textContent = d.data().nom;
      b.style.display = "block";
      b.style.margin = "8px 0";
      b.onclick = () => ouvrirChat(d.id, d.data().nom);
      $("personnes").appendChild(b);
    });
  }, erreur);
});
