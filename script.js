/* 
   Frank Muller Investment Logic
   Handles State, Auth, Currency Calculations, and Admin Logic
*/

const STORAGE_KEY = 'fm_data';

// --- Toast Notification Logic ---
function showToast(message, type = 'normal') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '<i class="fa-solid fa-circle-info text-zinc-400"></i>';
    if (type === 'success') icon = '<i class="fa-solid fa-circle-check text-emerald-500"></i>';
    if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation text-red-500"></i>';

    toast.innerHTML = `
        <div class="text-lg">${icon}</div>
        <div class="text-sm font-medium">${message}</div>
    `;

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    // Remove after 3s
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 400);
    }, 3000);
}

// --- Auth Logic ---
function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    localStorage.setItem('fm_user', JSON.stringify({ name: email.split('@')[0] || 'Investor' }));
    window.location.href = 'dashboard.html';
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    localStorage.setItem('fm_user', JSON.stringify({ name: name }));
    
    // Initialize user financial data if not exists
    if (!localStorage.getItem(STORAGE_KEY)) {
        const initData = { balance: 0, deposits: [], withdrawals: [], plans: [] };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initData));
    }
    window.location.href = 'dashboard.html';
}

function logout() {
    localStorage.removeItem('fm_user');
    window.location.href = 'index.html';
}

// --- Core Logic (Dashboard/Deposit/Invest/Admin) ---
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;
    const user = JSON.parse(localStorage.getItem('fm_user'));
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { balance: 0, deposits: [], withdrawals: [], plans: [] };

    // Auth Guard
    // 'olisa12.html' is technically "public" here to allow access without normal user login, 
    // or you could require a specific admin login. For this demo, we treat it as accessible if you know the URL.
    const publicPages = ['index.html', 'login.html', 'register.html', 'privacy.html', 'terms.html', 'olisa12.html'];
    const isPublic = publicPages.some(page => path.includes(page) || path === '/' || path.endsWith('/'));

    if (!user && !isPublic) {
        window.location.href = 'login.html';
        return;
    }

    // Load User Data into DOM (Dashboard)
    if (document.getElementById('username-display') && user) {
        document.getElementById('username-display').innerText = user.name;
    }
    
    // Update Balance Everywhere with USD formatting
    const balanceDisplays = document.querySelectorAll('#balance-display');
    balanceDisplays.forEach(el => {
        el.innerText = formatUSD(data.balance);
    });

    // Populate Dashboard Active Plans
    if (document.getElementById('active-plans-container')) {
        const container = document.getElementById('active-plans-container');
        if (data.plans && data.plans.length > 0) {
            container.innerHTML = '';
            data.plans.forEach(plan => {
                container.innerHTML += `
                <div class="bg-white/5 border border-white/5 p-4 rounded-xl flex justify-between items-center">
                    <div>
                        <p class="text-white font-bold text-sm">${plan.name}</p>
                        <p class="text-zinc-500 text-xs">Invested: ${formatUSD(plan.amount)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-emerald-400 font-bold text-xs">Active</p>
                        <p class="text-zinc-600 text-[10px]">Ends in ${plan.days} days</p>
                    </div>
                </div>`;
            });
        }
    }

    // --- Admin Page Logic ---
    if (path.includes('olisa12.html')) {
        loadAdminData();
    }
});

// --- Helper Functions ---
function formatUSD(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Address copied securely.', 'success');
    }).catch(() => {
        showToast('Failed to copy. Please select manually.', 'error');
    });
}

// --- Feature Actions ---
function submitDeposit(e) {
    e.preventDefault();
    const amount = document.getElementById('dep-amount').value;
    if(!amount) return;

    let data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { balance: 0, deposits: [], withdrawals: [], plans: [] };
    
    data.deposits.push({
        amount: amount,
        date: new Date().toISOString(),
        status: 'pending'
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    showToast('Deposit proof submitted. Pending approval.', 'success');
    
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 2000);
}

function submitWithdrawal(e) {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('with-amount').value);
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (amount > data.balance) {
        showToast('Insufficient balance.', 'error');
        return;
    }

    data.balance -= amount;
    data.withdrawals.push({
        amount: amount,
        details: 'User Request',
        status: 'pending'
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    showToast('Withdrawal request placed successfully.', 'success');
    
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 2000);
}

function invest(planName, minAmount, duration) {
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    
    if(!duration) duration = 10; 

    if (data.balance < minAmount) {
        showToast(`Insufficient funds for ${planName}.`, 'error');
        setTimeout(() => {
            window.location.href = 'deposit.html';
        }, 1500);
        return;
    }

    if (confirm(`Confirm investment of ${formatUSD(minAmount)} in ${planName} Plan?`)) {
        data.balance -= minAmount; // Deduct immediately in simulation
        if (!data.plans) data.plans = [];
        data.plans.push({
            name: planName,
            amount: minAmount,
            days: duration
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showToast('Investment active. Returns started.', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
    }
}

function copyReferral() {
    const user = JSON.parse(localStorage.getItem('fm_user'));
    const username = user ? user.name.replace(/\s+/g, '') : 'investor';
    
    // Construct the actual hosted URL logic
    // Gets the current protocol+host+path, then replaces dashboard.html with register.html
    let path = window.location.pathname;
    // Remove filename if present
    let directory = path.substring(0, path.lastIndexOf('/'));
    // If we are at root, directory is empty string, which is fine
    
    // Full constructed link
    const link = `${window.location.origin}${directory}/register.html?ref=${username}`;
    
    navigator.clipboard.writeText(link).then(() => {
        showToast('Referral link copied to clipboard.', 'success');
    }).catch(() => {
        showToast('Failed to copy link.', 'error');
    });
}

// --- Support Page Logic ---
function toggleFaq(element) {
    const item = element.parentElement;
    item.classList.toggle('active');
}

// --- Admin Functions ---
function loadAdminData() {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { deposits: [], withdrawals: [] };
    
    // Deposits
    const depContainer = document.getElementById('admin-deposits');
    const pendingDeposits = data.deposits.filter(d => d.status === 'pending');

    if(pendingDeposits.length > 0) {
        depContainer.innerHTML = '';
        data.deposits.forEach((d, index) => {
            if(d.status === 'pending') {
                depContainer.innerHTML += `
                    <div class="glass-card p-4 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                                <i class="fa-solid fa-arrow-down"></i>
                            </div>
                            <div>
                                <p class="font-bold text-white text-lg">${formatUSD(d.amount)}</p>
                                <p class="text-xs text-zinc-500">${new Date(d.date).toLocaleString()}</p>
                            </div>
                        </div>
                        <button onclick="approveDeposit(${index})" class="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-emerald-900/20 transition-all">Approve Funds</button>
                    </div>
                `;
            }
        });
    } else {
         depContainer.innerHTML = `<p class="text-zinc-500 text-sm italic text-center py-4 bg-white/5 rounded-xl">System scanning: No pending deposits found.</p>`;
    }

    // Withdrawals
    const withContainer = document.getElementById('admin-withdrawals');
    const pendingWithdrawals = data.withdrawals.filter(w => w.status === 'pending');

    if(pendingWithdrawals.length > 0) {
        withContainer.innerHTML = '';
        data.withdrawals.forEach((w, index) => {
            if(w.status === 'pending') {
                withContainer.innerHTML += `
                    <div class="glass-card p-4 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                                <i class="fa-solid fa-arrow-up"></i>
                            </div>
                            <div>
                                <p class="font-bold text-white text-lg">${formatUSD(w.amount)}</p>
                                <p class="text-xs text-zinc-500">${w.details}</p>
                            </div>
                        </div>
                        <button onclick="approveWithdrawal(${index})" class="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-900/20 transition-all">Mark Paid</button>
                    </div>
                `;
            }
        });
    } else {
        withContainer.innerHTML = `<p class="text-zinc-500 text-sm italic text-center py-4 bg-white/5 rounded-xl">System scanning: No pending withdrawals found.</p>`;
    }
}

function approveDeposit(index) {
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    data.deposits[index].status = 'approved';
    data.balance = (data.balance || 0) + parseFloat(data.deposits[index].amount);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    loadAdminData();
    showToast('Deposit Approved & Balance Credited', 'success');
}

function approveWithdrawal(index) {
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    data.withdrawals[index].status = 'paid';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    loadAdminData();
    showToast('Withdrawal Marked as Paid', 'success');
}

// Expose admin functions to window for onclick attributes
window.approveDeposit = approveDeposit;
window.approveWithdrawal = approveWithdrawal;
window.toggleFaq = toggleFaq;
window.showToast = showToast;