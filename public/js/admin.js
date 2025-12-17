const adminApi = {
  login: '/api/admin/login',
  bookings: '/api/admin/bookings'
};

function ae(id){return document.getElementById(id)}

let adminToken = localStorage.getItem('adminToken');

function setAdminToken(t){ adminToken = t; localStorage.setItem('adminToken', t); renderAdminState(); }
function clearAdmin(){ adminToken = null; localStorage.removeItem('adminToken'); renderAdminState(); }

async function adminFetch(url, opts={}){
  opts.headers = opts.headers || {};
  if (adminToken) opts.headers['Authorization'] = 'Bearer ' + adminToken;
  if (opts.body && typeof opts.body === 'object') { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.body); }
  const res = await fetch(url, opts);
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw data;
  return data;
}

async function loadAdminBookings(){
  try{
    const list = await adminFetch(adminApi.bookings);
    const container = ae('adminBookings'); container.innerHTML = '';
    if (!list || list.length === 0) { container.innerHTML = '<div class="alert alert-info">No bookings found</div>'; return; }
    list.forEach(b => {
      const div = document.createElement('div');
      div.className = 'card p-3 mb-3 booking-card';
      div.innerHTML = `
        <div class="d-flex justify-content-between">
          <div>
            <strong>${b.service_name}</strong>
            <div class="text-muted small">${b.date} ${b.time}</div>
            <div>${b.vehicle_make || ''} ${b.vehicle_model || ''} ${b.vehicle_year || ''}</div>
            <div class="small mt-1">Customer: ${b.user_name || b.user_email}</div>
          </div>
          <div class="text-end">
            <span class="badge bg-${b.status==='accepted'?'success': b.status==='rejected'?'danger':'secondary'}">${b.status}</span>
            <div class="mt-2">
              <button class="btn btn-sm btn-success me-1" onclick="decide(${b.id}, 'accepted')">Accept</button>
              <button class="btn btn-sm btn-danger" onclick="decide(${b.id}, 'rejected')">Reject</button>
            </div>
          </div>
        </div>
      `;
      container.appendChild(div);
    });
  }catch(err){ console.error(err); ae('adminBookings').innerHTML = `<div class="text-danger">${err.error||'Failed to load'}</div>`; }
}

window.decide = async function(id, decision){
  try{
    await adminFetch('/api/admin/bookings/'+id+'/decision', { method:'POST', body: { decision } });
    loadAdminBookings();
  }catch(err){ alert(err.error || 'Failed'); }
}

ae('adminLoginBtn').addEventListener('click', async ()=>{
  try{
    const username = ae('adminUser').value;
    const password = ae('adminPass').value;
    const res = await fetch(adminApi.login, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, password }) });
    const data = await res.json();
    if (!res.ok) throw data;
    setAdminToken(data.token);
  }catch(err){ alert(err.error || 'Login failed'); }
});

ae('adminLogout').addEventListener('click', ()=>{ clearAdmin(); });

function renderAdminState(){
  if (adminToken){ ae('adminAuth').style.display='none'; ae('adminPanel').style.display='block'; loadAdminBookings(); }
  else { ae('adminAuth').style.display='block'; ae('adminPanel').style.display='none'; }
}

renderAdminState();

setInterval(()=>{ if (adminToken) loadAdminBookings(); }, 20000);
