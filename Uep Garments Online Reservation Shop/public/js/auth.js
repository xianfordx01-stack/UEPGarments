import { auth, db } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    onAuthStateChanged, 
    signOut 
} from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";
import { ref, set, get } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";

// ### GENERAL AUTH STATE LISTENER ###
// Manages the UI (nav links) based on auth state
onAuthStateChanged(auth, (user) => {
    const navLogin = document.getElementById('nav-login');
    const navLogout = document.getElementById('nav-logout');
    const navOrders = document.getElementById('nav-orders');

    if (user) {
        // User is logged in
        if (navLogin) navLogin.style.display = 'none';
        if (navLogout) navLogout.style.display = 'block';
        if (navOrders) navOrders.style.display = 'block';

        // Check if admin and redirect if necessary
        if (window.location.pathname.includes('admin')) {
            checkAdminPermissions(user);
        }

    } else {
        // User is logged out
        if (navLogin) navLogin.style.display = 'block';
        if (navLogout) navLogout.style.display = 'none';
        if (navOrders) navOrders.style.display = 'none';

        // If on a protected page (admin or orders), redirect to login
        if (window.location.pathname.includes('admin') && !window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
        if (window.location.pathname.includes('orders.html')) {
             window.location.href = 'login.html';
        }
    }
});

// ### ADMIN PERMISSION CHECK ###
async function checkAdminPermissions(user) {
    const adminGuard = document.getElementById('admin-auth-guard');
    const adminLayout = document.getElementById('admin-layout');
    
    if (!adminGuard || !adminLayout) return; // Not on an admin page

    try {
        const userRef = ref(db, `users/${user.uid}`);
        const snapshot = await get(userRef);

        if (snapshot.exists() && snapshot.val().isAdmin === true) {
            // User is Admin
            adminLayout.style.display = 'flex';
            adminGuard.style.display = 'none';
            
            // Populate admin name
            const adminNameEl = document.getElementById('admin-name');
            if (adminNameEl) {
                adminNameEl.textContent = snapshot.val().name || 'Admin';
            }

        } else {
            // User is not admin
            alert('Access Denied. You are not an administrator.');
            window.location.href = 'index.html';
        }
    } catch (error) {
        console.error('Error checking admin status:', error);
        alert('An error occurred. Redirecting to home.');
        window.location.href = 'index.html';
    }
}


// ### REGISTER PAGE LOGIC ###
const registerForm = document.getElementById('register-form');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('register-name').value;
        const studentId = document.getElementById('register-id').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const errorEl = document.getElementById('error-message');

        try {
            // 1. Create user in Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Save user info to Realtime Database
            await set(ref(db, `users/${user.uid}`), {
                name: name,
                studentId: studentId,
                email: email,
                isAdmin: false // Default to not admin
            });

            // 3. Redirect to login
            alert('Registration successful! Please log in.');
            window.location.href = 'login.html';

        } catch (error) {
            console.error('Registration error:', error);
            errorEl.textContent = error.message;
            errorEl.style.display = 'block';
        }
    });
}

// ### LOGIN PAGE LOGIC ###
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('error-message');

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Check if user is admin
            const userRef = ref(db, `users/${user.uid}`);
            const snapshot = await get(userRef);

            if (snapshot.exists() && snapshot.val().isAdmin === true) {
                // Redirect to admin dashboard
                window.location.href = 'admin.html';
            } else {
                // Redirect to home page
                window.location.href = 'index.html';
            }

        } catch (error) {
            console.error('Login error:', error);
            errorEl.textContent = 'Invalid email or password.';
            errorEl.style.display = 'block';
        }
    });
}

// ### LOGOUT LOGIC ###
// This needs to be available on all pages that show the logout button
function handleLogout() {
    signOut(auth).then(() => {
        console.log('User signed out');
        if (!window.location.pathname.includes('index.html')) {
            window.location.href = '/public/index.html';
        }
    }).catch((error) => {
        console.error('Sign out error:', error);
    });
}

// Attach to all logout buttons
document.querySelectorAll('#nav-logout, #admin-logout').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        handleLogout();
    });
});

// ### MOBILE NAV TOGGLE ###
const navbarToggler = document.getElementById('navbar-toggler');
const navbarNav = document.getElementById('navbar-nav');
if (navbarToggler && navbarNav) {
    navbarToggler.addEventListener('click', () => {
        navbarNav.classList.toggle('active');
    });
}