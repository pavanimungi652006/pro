import { auth, db } from './firebase.js';
import { createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { setDoc, doc } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

const signupBtn = document.getElementById('signupBtn');
const msg = document.getElementById('msg');

signupBtn.addEventListener('click', async ()=>{
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  msg.innerHTML = '';
  if (!email || !password) { msg.innerHTML = '<div class="alert alert-danger">Email and password required</div>'; return; }
  try{
    // Create user with Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Save user details in Firestore
    await setDoc(doc(db, "users", user.uid), { name, email });

    // On success, navigate to customer login page (do not auto-login)
    msg.innerHTML = '<div class="alert alert-success">Account created. Redirecting to login...</div>';
    setTimeout(()=>{ window.location = '/customer.html'; }, 1200);
  }catch(err){
    const errorMessage = err.message || 'Signup failed';
    msg.innerHTML = `<div class="alert alert-danger">${errorMessage}</div>`;
  }
});
