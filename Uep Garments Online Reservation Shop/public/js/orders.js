import { db, auth } from './firebase-config.js';
import { ref, onValue, query, orderByChild, equalTo, remove } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";

const ordersList = document.getElementById('orders-list');
const summaryModal = document.getElementById('summary-modal');

onAuthStateChanged(auth, (user) => {
    if (user) {
        loadUserOrders(user.uid);
    } else {
        // This is double-covered by auth.js, but good for safety
        if (ordersList) ordersList.innerHTML = '<p>Please <a href="login.html">log in</a> to see your orders.</p>';
    }
});

function loadUserOrders(userId) {
    const ordersRef = ref(db, 'orders');
    const userOrdersQuery = query(ordersRef, orderByChild('userId'), equalTo(userId));

    onValue(userOrdersQuery, (snapshot) => {
        if (!ordersList) return;
        ordersList.innerHTML = ''; // Clear loader or old content
        
        if (snapshot.exists()) {
            let totalPayable = 0;
            let summaryItemsHtml = '';
            
            snapshot.forEach((childSnapshot) => {
                const orderKey = childSnapshot.key;
                const order = childSnapshot.val();

                const orderCard = document.createElement('div');
                orderCard.className = 'order-card';
                orderCard.innerHTML = `
                    <img src="${order.imageUrl || 'https://via.placeholder.com/100x100.png?text=No+Image'}" alt="${order.garmentName}" class="order-card-img">
                    <div class="order-card-info">
                        <h3>${order.garmentName}</h3>
                        <p>Order ID: <strong>${orderKey.slice(-6)}</strong></p>
                        <p>Size: ${order.size} | Quantity: ${order.quantity}</p>
                        <p>Price: ₱${(order.price * order.quantity).toFixed(2)}</p>
                    </div>
                    <div class="order-card-status">
                        <span class="status status-${order.status}">${order.status}</span>
                        <div class="order-card-actions">
                            ${order.status === 'Pending' ? `<button class="btn btn-danger btn-sm cancel-btn" data-key="${orderKey}">Cancel</button>` : ''}
                            ${order.status === 'Approved' ? `<button class="btn btn-primary btn-sm summary-btn" data-key="${orderKey}">View Pickup Info</button>` : ''}
                        </div>
                    </div>
                `;
                ordersList.prepend(orderCard); // Show newest first
                
                // For summary
                if(order.status === 'Approved' || order.status === 'Completed') {
                    totalPayable += (order.price * order.quantity);
                    summaryItemsHtml += `<p>${order.garmentName} (x${order.quantity}) - ₱${(order.price * order.quantity).toFixed(2)}</p>`;
                }
            });
            
            // Add summary data if it exists
            if (document.getElementById('summary-items')) {
                document.getElementById('summary-items').innerHTML = summaryItemsHtml;
                document.getElementById('summary-total').innerHTML = `Total Payable at Counter: <strong>₱${totalPayable.toFixed(2)}</strong>`;
            }

        } else {
            ordersList.innerHTML = '<p>You have no reservations yet.</p>';
        }

        // Add event listeners for new buttons
        attachOrderButtonListeners();
    });
}

function attachOrderButtonListeners() {
    // Cancel Button
    document.querySelectorAll('.cancel-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const orderKey = btn.dataset.key;
            if (confirm('Are you sure you want to cancel this reservation?')) {
                try {
                    await remove(ref(db, `orders/${orderKey}`));
                    alert('Reservation cancelled.');
                } catch (error) {
                    console.error('Cancel error:', error);
                    alert('Could not cancel reservation. Please try again.');
                }
            }
        });
    });

    // Summary Button
    document.querySelectorAll('.summary-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (summaryModal) {
                summaryModal.style.display = 'block';
            }
        });
    });
}

// Summary Modal Close
if (summaryModal) {
    const closeBtn = summaryModal.querySelector('.close-btn');
    closeBtn.onclick = () => summaryModal.style.display = 'none';
    window.onclick = (event) => {
        if (event.target == summaryModal) {
            summaryModal.style.display = 'none';
        }
    };
}