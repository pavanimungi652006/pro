import { auth, db } from './firebase.js';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { collection, getDocs, addDoc, query, where, onSnapshot, doc, getDoc, writeBatch } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

function el(id){return document.getElementById(id)}

let user = null;

async function setAuth(authUser){
  if (authUser) {
    const userDoc = await getDoc(doc(db, "users", authUser.uid));
    user = { uid: authUser.uid, email: authUser.email, ...userDoc.data() };
  } else {
    user = null;
  }
  renderAuthState();
}

function renderAuthState(){
  if (user){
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

// Login
el('loginBtn').addEventListener('click', async ()=>{
  try{
    const email = el('loginEmail').value;
    const password = el('loginPassword').value;
    if (!email || !password) { alert('Please enter email and password'); return; }
    await signInWithEmailAndPassword(auth, email, password);
    // Auth state change will be handled by onAuthStateChanged
  }catch(err){ alert(err.error || 'Login failed'); }
});

el('logoutBtn')?.addEventListener('click', async ()=>{ await signOut(auth); });

async function loadServices(){
  try{
    const servicesRef = collection(db, "services");
    let servicesSnapshot = await getDocs(servicesRef);
    const sel = el('serviceSelect'); 

    // If no services exist, seed the database with default ones.
    if (servicesSnapshot.empty) {
      console.log("No services found. Seeding default services...");
      const batch = writeBatch(db);
      const defaultServices = [
        { name: 'Oil Change', price: 50 },
        { name: 'Tire Rotation', price: 30 },
        { name: 'Brake Inspection', price: 40 },
        { name: 'Engine Diagnostic', price: 100 }
      ];
      defaultServices.forEach(service => batch.set(doc(servicesRef), service));
      await batch.commit();
      console.log("Default services added.");
      // Re-fetch the services now that they've been added.
      servicesSnapshot = await getDocs(servicesRef);
    }

    sel.innerHTML = '<option value="" disabled selected>Select a service</option>'; // Clear and set default
    servicesSnapshot.forEach(doc => { 
      const opt = document.createElement('option'); const service = doc.data(); opt.value = doc.id; opt.textContent = service.name; sel.appendChild(opt); 
    });
  }catch(err){ console.error("Error loading services:", err); }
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
    await addDoc(collection(db, "bookings"), {
      user_id: user.uid,
      service_id,
      vehicle_make,
      vehicle_model,
      vehicle_year,
      phone,
      date,
      time,
      status: 'pending',
      created_at: new Date()
    });
    el('bookingMsg').innerHTML = '<div class="text-success">Booking created (pending)</div>';
    // Real-time listener will update the list automatically
  }catch(err){ el('bookingMsg').innerHTML = `<div class="text-danger">${err.error || 'Could not create booking'}</div>`; }
});

async function loadBookings(){
  try{
    const q = query(collection(db, "bookings"), where("user_id", "==", user.uid));
    // Use onSnapshot for real-time updates
    onSnapshot(q, async (querySnapshot) => {
    const container = el('bookingsList');
      container.innerHTML = '';
      if (querySnapshot.empty) { 
        container.innerHTML = '<div class="alert alert-info">No bookings yet</div>'; 
        return; 
      }

      const bookings = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const serviceIds = [...new Set(bookings.map(b => b.service_id).filter(id => id))];
      const servicePromises = serviceIds.map(id => getDoc(doc(db, "services", id)));
      const serviceDocs = await Promise.all(servicePromises);
      const servicesMap = new Map(serviceDocs.map(d => [d.id, d.data()]));

      bookings.forEach(b => {
        const service = servicesMap.get(b.service_id);
        const serviceName = service ? service.name : 'Unknown Service';

        const div = document.createElement('div');
        div.className = 'card p-3 mb-3 booking-card';
        div.innerHTML = `
          <div class="d-flex justify-content-between">
            <div>
              <strong>${serviceName}</strong> <div class="text-muted small">${b.date} ${b.time}</div>
              <div>${b.vehicle_make || ''} ${b.vehicle_model || ''} ${b.vehicle_year || ''}</div>
            </div>
            <div class="text-end">
              <span class="badge bg-${b.status==='accepted'?'success': b.status==='rejected'?'danger':'secondary'} badge-status">${b.status}</span>
              <div class="text-muted small">Booked: ${b.created_at.toDate().toLocaleString()}</div>
            </div>
          </div>
        `;
        container.appendChild(div);
      });
    });
  }catch(err){ console.error(err); }
}

// Listen for auth state changes
onAuthStateChanged(auth, (authUser) => {
  setAuth(authUser);
});
