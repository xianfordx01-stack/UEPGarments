import { db, auth } from './firebase-config.js';
import { ref, onValue, push, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";

// ### HOME PAGE: LOAD GARMENTS ###
const garmentGrid = document.getElementById('garment-grid');
const searchInput = document.getElementById('search-input');
let allGarments = []; // To store garments for filtering

if (garmentGrid) {
    const garmentsRef = ref(db, 'garments');
    
    onValue(garmentsRef, (snapshot) => {
        garmentGrid.innerHTML = ''; // Clear existing
        allGarments = [];
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                const garmentKey = childSnapshot.key;
                const garmentData = childSnapshot.val();
                allGarments.push({ key: garmentKey, ...garmentData });
            });
            displayGarments(allGarments);
        } else {
            garmentGrid.innerHTML = '<p>No garments available at this time.</p>';
        }
    });
}

function displayGarments(garments) {
    garmentGrid.innerHTML = ''; // Clear loader or old content
    if (garments.length === 0) {
        garmentGrid.innerHTML = '<p>No garments found matching your search.</p>';
        return;
    }
    
    garments.forEach(garment => {
        const garmentCard = document.createElement('div');
        garmentCard.className = 'garment-card';
        garmentCard.innerHTML = `
            <img src="${garment.imageUrl || 'https://via.placeholder.com/300x250.png?text=No+Image'}" alt="${garment.name}" class="garment-card-img">
            <div class="garment-card-body">
                <h3>${garment.name}</h3>
                <p class="garment-card-price">₱${Number(garment.price).toFixed(2)}</p>
                <p>Stock: ${garment.stock > 0 ? garment.stock : 'Out of Stock'}</p>
                <button class="btn btn-primary reserve-now-btn" data-key="${garment.key}" ${garment.stock <= 0 ? 'disabled' : ''}>
                    ${garment.stock > 0 ? 'Reserve Now' : 'Out of Stock'}
                </button>
            </div>
        `;
        garmentGrid.appendChild(garmentCard);
    });

    // Add event listeners to new buttons
    document.querySelectorAll('.reserve-now-btn').forEach(btn => {
        btn.addEventListener('click', () => openReservationModal(btn.dataset.key));
    });
}

// ### HOME PAGE: SEARCH/FILTER ###
if (searchInput) {
    searchInput.addEventListener('keyup', () => {
        const searchTerm = searchInput.value.toLowerCase();
        const filteredGarments = allGarments.filter(garment => 
            garment.name.toLowerCase().includes(searchTerm)
        );
        displayGarments(filteredGarments);
    });
}

// ### RESERVATION MODAL ###
const modal = document.getElementById('garment-modal');
const modalBody = document.getElementById('modal-body');
const closeBtn = document.querySelector('.modal .close-btn');

if (modal) {
    closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    };
}

function openReservationModal(garmentKey) {
    const user = auth.currentUser;
    if (!user) {
        alert('Please log in to reserve a garment.');
        window.location.href = 'login.html';
        return;
    }

    const garment = allGarments.find(g => g.key === garmentKey);
    if (!garment) return;

    const availableSizes = garment.sizes ? garment.sizes.map(size => `<option value="${size}">${size}</option>`).join('') : '<option value="">Not Available</option>';

    modalBody.innerHTML = `
        <img src="${garment.imageUrl}" alt="${garment.name}">
        <h3>${garment.name}</h3>
        <p>${garment.description}</p>
        <p>Price: <strong>₱${Number(garment.price).toFixed(2)}</strong></p>
        <p>In Stock: <strong>${garment.stock}</strong></p>
        <form id="reservation-form" class="auth-form">
            <div id="reservation-error" class="error-message"></div>
            <div class="form-group">
                <label for="res-name">Full Name</label>
                <input type="text" id="res-name" required>
            </div>
            <div class="form-group">
                <label for="res-id">Student ID</label>
                <input type="text" id="res-id" required>
            </div>
            <div class="form-group-row">
                <div class="form-group">
                    <label for="res-size">Size</label>
                    <select id="res-size" required>
                        ${availableSizes}
                    </select>
                </div>
                <div class="form-group">
                    <label for="res-qty">Quantity</label>
                    <input type="number" id="res-qty" value="1" min="1" max="${garment.stock}" required>
                </div>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Confirm Reservation</button>
        </form>
    `;
    modal.style.display = 'block';
    
    // Auto-fill from user profile
    const userRef = ref(db, `users/${user.uid}`);
    onValue(userRef, (snapshot) => {
        if(snapshot.exists()) {
            document.getElementById('res-name').value = snapshot.val().name || '';
            document.getElementById('res-id').value = snapshot.val().studentId || '';
        }
    }, { onlyOnce: true });

    // Add form submission logic
    document.getElementById('reservation-form').addEventListener('submit', (e) => {
        handleReservation(e, garmentKey, user.uid);
    });
}

async function handleReservation(e, garmentKey, userId) {
    e.preventDefault();
    const garment = allGarments.find(g => g.key === garmentKey);
    
    const reservation = {
        userId: userId,
        garmentId: garmentKey,
        garmentName: garment.name,
        imageUrl: garment.imageUrl,
        price: garment.price,
        studentName: document.getElementById('res-name').value,
        studentId: document.getElementById('res-id').value,
        size: document.getElementById('res-size').value,
        quantity: parseInt(document.getElementById('res-qty').value),
        status: 'Pending', // Pending, Approved, Completed, Declined
        createdAt: serverTimestamp()
    };
    
    const qty = reservation.quantity;
    if (qty > garment.stock) {
        document.getElementById('reservation-error').textContent = 'Error: Quantity exceeds available stock.';
        document.getElementById('reservation-error').style.display = 'block';
        return;
    }

    try {
        // Push reservation to database
        await push(ref(db, 'orders'), reservation);
        
        // Note: Stock reduction should ideally happen when admin *approves*
        // or be handled with a transaction. For simplicity, we'll let admin
        // manage stock manually or reduce it upon approval.
        
        modal.style.display = 'none';
        alert('Reservation successful! Check "My Orders" for status.');
        window.location.href = 'orders.html';

    } catch (error) {
        console.error('Reservation error:', error);
        document.getElementById('reservation-error').textContent = 'An error occurred. Please try again.';
        document.getElementById('reservation-error').style.display = 'block';
    }
}

// ### HELP PAGE: FAQ ACCORDION ###
document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
        const answer = button.nextElementSibling;
        
        button.classList.toggle('active');
        
        if (answer.style.maxHeight) {
            answer.style.maxHeight = null;
        } else {
            answer.style.maxHeight = answer.scrollHeight + 'px';
        }
    });
});

// ### HELP PAGE: CONTACT FORM ###
const contactForm = document.getElementById('contact-form');
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const successEl = document.getElementById('contact-success');
        
        const message = {
            name: document.getElementById('contact-name').value,
            email: document.getElementById('contact-email').value,
            message: document.getElementById('contact-message').value,
            sentAt: serverTimestamp()
        };

        try {
            await push(ref(db, 'contactMessages'), message);
            contactForm.reset();
            successEl.textContent = 'Message sent successfully! We will get back to you soon.';
            successEl.style.display = 'block';
        } catch (error) {
            console.error("Error sending message:", error);
            alert('An error occurred. Please try again.');
        }
    });
}