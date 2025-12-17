import { auth, db } from './firebase.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, getDoc, writeBatch, getDocs } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

function ae(id){return document.getElementById(id)}

let adminUser = null;

async function setAdminAuth(user) {
  adminUser = user;
  renderAdminState();
}

async function loadAdminBookings(){
  try{
    const q = query(collection(db, "bookings"), orderBy("created_at", "desc"));
    onSnapshot(q, async (querySnapshot) => {
      const container = ae('adminBookings'); container.innerHTML = '';
      if (querySnapshot.empty) { 
        container.innerHTML = '<div class="alert alert-info">No bookings found</div>'; 
        return; 
      }

      // Efficiently fetch related data
      const bookings = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const userIds = [...new Set(bookings.map(b => b.user_id).filter(id => id))];
      const serviceIds = [...new Set(bookings.map(b => b.service_id).filter(id => id))];

      const userPromises = userIds.map(id => getDoc(doc(db, "users", id)));
      const servicePromises = serviceIds.map(id => getDoc(doc(db, "services", id)));

      const userDocs = await Promise.all(userPromises);
      const serviceDocs = await Promise.all(servicePromises);

      const usersMap = new Map(userDocs.map(d => [d.id, d.data()]));
      const servicesMap = new Map(serviceDocs.map(d => [d.id, d.data()]));

      // Now render the bookings with the fetched data
      bookings.forEach(b => {
        const user = usersMap.get(b.user_id);
        const service = servicesMap.get(b.service_id);
        const userName = user ? user.name : 'Unknown User';
        const userEmail = user ? user.email : '';
        const serviceName = service ? service.name : 'Unknown Service';

        const div = document.createElement('div');
        div.className = 'card p-3 mb-3 booking-card';
        div.innerHTML = `
          <div class="d-flex justify-content-between">
            <div>
              <strong>${serviceName}</strong>
              <div class="text-muted small">${b.date} ${b.time}</div>
              <div>${b.vehicle_make || ''} ${b.vehicle_model || ''} ${b.vehicle_year || ''}</div>
              <div class="small mt-1">Customer: ${userName} (${userEmail})</div>
            </div>
            <div class="text-end">
              <span class="badge bg-${b.status==='accepted'?'success': b.status==='rejected'?'danger':'secondary'}">${b.status}</span>
              <div class="mt-2">
                <button class="btn btn-sm btn-success me-1" data-id="${b.id}" data-decision="accepted">Accept</button>
                <button class="btn btn-sm btn-danger" data-id="${b.id}" data-decision="rejected">Reject</button>
              </div>
            </div>
          </div>
        `;
        container.appendChild(div);
      });
    });
  }catch(err){ console.error(err); ae('adminBookings').innerHTML = `<div class="text-danger">${err.error||'Failed to load'}</div>`; }
}

async function decide(id, decision){
  try{
    if (!id) { alert('Error: Booking ID is missing.'); return; }
    const bookingRef = doc(db, "bookings", id);
    await updateDoc(bookingRef, { status: decision });
    // Real-time listener will update the UI
  }catch(err){ alert(err.error || 'Failed'); }
}

ae('adminBookings').addEventListener('click', (e) => {
  if (e.target.matches('[data-decision]')) {
    const id = e.target.dataset.id;
    const decision = e.target.dataset.decision;
    if (confirm(`Are you sure you want to ${decision} this booking?`)) {
      decide(id, decision);
    }
  }
});

ae('seedServicesBtn').addEventListener('click', async () => {
  if (!confirm('This will add default services to the database. Proceed?')) return;

  try {
    const servicesRef = collection(db, "services");
    const snapshot = await getDocs(servicesRef);
    if (!snapshot.empty) {
      alert('Services collection is not empty. Seeding aborted to prevent duplicates.');
      return;
    }

    const batch = writeBatch(db);
    const defaultServices = [
      { name: 'Oil Change', price: 50 },
      { name: 'Tire Rotation', price: 30 },
      { name: 'Brake Inspection', price: 40 },
      { name: 'Engine Diagnostic', price: 100 }
    ];
    defaultServices.forEach(service => batch.set(doc(servicesRef), service));
    await batch.commit();
    alert('Default services have been added successfully!');
  } catch (err) { console.error(err); alert('Failed to seed services.'); }
});
ae('adminLoginBtn').addEventListener('click', async ()=>{
  try{
    const username = ae('adminUser').value;
    const password = ae('adminPass').value;

    if (username === 'admin' && password === 'admin123') {
      // This maps the simple 'admin' username to a real Firebase user email.
      // IMPORTANT: You MUST create a user with this email and the 'admin123' password
      // in your Firebase Authentication console for this to work.
      const adminEmail = 'admin-service@autocare.com'; 

      await signInWithEmailAndPassword(auth, adminEmail, password);
      // onAuthStateChanged will handle the rest
    } else {
      alert('Invalid admin credentials');
    }
  }catch(err){ alert(err.error || 'Login failed'); }
});

ae('adminLogout').addEventListener('click', async ()=>{ await signOut(auth); });

function renderAdminState(){
  if (adminUser){ ae('adminAuth').style.display='none'; ae('adminPanel').style.display='block'; loadAdminBookings(); }
  else { ae('adminAuth').style.display='block'; ae('adminPanel').style.display='none'; }
}

onAuthStateChanged(auth, (user) => {
  // For simplicity, we assume any logged-in user on the admin page is an admin.
  // For production, you would add role-based security rules in Firebase.
  setAdminAuth(user);
});
