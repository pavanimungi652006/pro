const signupBtn = document.getElementById('signupBtn');
const msg = document.getElementById('msg');

async function apiSignup(body){
  const res = await fetch('/api/signup', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw data;
  return data;
}

signupBtn.addEventListener('click', async ()=>{
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  msg.innerHTML = '';
  if (!email || !password) { msg.innerHTML = '<div class="alert alert-danger">Email and password required</div>'; return; }
  try{
    const res = await apiSignup({ name, email, password });
    // On success, navigate to customer login page (do not auto-login)
    msg.innerHTML = '<div class="alert alert-success">Account created. Redirecting to login...</div>';
    setTimeout(()=>{ window.location = '/customer.html'; }, 1200);
  }catch(err){
    msg.innerHTML = `<div class="alert alert-danger">${err.error || 'Signup failed'}</div>`;
  }
});
