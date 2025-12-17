const api = {
  signup: '/api/signup',
  login: '/api/login',
  services: '/api/services',
  bookings: '/api/bookings'
};

function el(id){return document.getElementById(id)}

let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user') || 'null');

function setAuth(u, t){ user = u; token = t; localStorage.setItem('token', t); localStorage.setItem('user', JSON.stringify(u)); renderAuthState(); }
function clearAuth(){ user = null; token = null; localStorage.removeItem('token'); localStorage.removeItem('user'); renderAuthState(); }

async function apiFetch(url, opts={}){
  opts.headers = opts.headers || {};
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (opts.body && typeof opts.body === 'object') { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.body); }
  const res = await fetch(url, opts);
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw data;
  return data;
}

function renderAuthState(){
  if (user && token){
    el('authArea').style.display='none';
    el('dashboard').style.display='block';
    el('userActions').innerHTML = `<div class="text-white">Hi, ${user.name || user.email}</div>`;
    loadServices();
    loadBookings();
  } else {
    el('authArea').style.display='flex';
    el('dashboard').style.display='none';
    el('userActions').innerHTML = '';
  }
}

// Login (Signup moved to separate signup.html page)
el('loginBtn').addEventListener('click', async ()=>{
  try{
    const email = el('loginEmail').value;
    const password = el('loginPassword').value;
    if (!email || !password) { alert('Please enter email and password'); return; }
    const res = await apiFetch(api.login, { method:'POST', body: { email, password } });
    setAuth(res.user, res.token);
  }catch(err){ alert(err.error || 'Login failed'); }
});

el('logoutBtn')?.addEventListener('click', ()=>{ clearAuth(); });

async function loadServices(){
  try{
    const services = await apiFetch(api.services);
    const sel = el('serviceSelect'); sel.innerHTML = '';
    services.forEach(s => { const opt = document.createElement('option'); opt.value = s.id; opt.textContent = s.name; sel.appendChild(opt); });
  }catch(err){ console.error(err); }
}

el('createBooking').addEventListener('click', async ()=>{
  try{
    const service_id = el('serviceSelect').value;
    const vehicle_make = el('vehicleMake').value;
    const vehicle_model = el('vehicleModel').value;
    const vehicle_year = el('vehicleYear').value;
    const phone = el('phone').value;
    const date = el('date').value;
    const time = el('time').value;
    const res = await apiFetch(api.bookings, { method:'POST', body: { service_id, vehicle_make, vehicle_model, vehicle_year, phone, date, time } });
    el('bookingMsg').innerHTML = '<div class="text-success">Booking created (pending)</div>';
    loadBookings();
  }catch(err){ el('bookingMsg').innerHTML = `<div class="text-danger">${err.error || 'Could not create booking'}</div>`; }
});

async function loadBookings(){
  try{
    const list = await apiFetch(api.bookings);
    const container = el('bookingsList');
    if (list.length === 0) { container.innerHTML = '<div class="alert alert-info">No bookings yet</div>'; return; }
    container.innerHTML = '';
    list.forEach(b => {
      const div = document.createElement('div');
      div.className = 'card p-3 mb-3 booking-card';
      div.innerHTML = `
        <div class="d-flex justify-content-between">
          <div>
            <strong>${b.service_name}</strong> <div class="text-muted small">${b.date} ${b.time}</div>
            <div>${b.vehicle_make || ''} ${b.vehicle_model || ''} ${b.vehicle_year || ''}</div>
          </div>
          <div class="text-end">
            <span class="badge bg-${b.status==='accepted'?'success': b.status==='rejected'?'danger':'secondary'} badge-status">${b.status}</span>
            <div class="text-muted small">Booked: ${new Date(b.created_at).toLocaleString ? new Date(b.created_at).toLocaleString() : b.created_at}</div>
          </div>
        </div>
      `;
      container.appendChild(div);
    });
  }catch(err){ console.error(err); }
}

// initial render
renderAuthState();

// Optional: refresh bookings every 20s
setInterval(()=>{ if (user) loadBookings(); }, 20000);
