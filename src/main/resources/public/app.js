// State 
let currentAccount = {
    id: null,
    pin: null,
    name: null,
    balance: 0
};

// --- DOM Elements ---
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const balanceDisplay = document.getElementById('balance-display');
const historyBody = document.getElementById('history-body');
const noHistoryMsg = document.getElementById('no-history-msg');
const toastContainer = document.getElementById('toast-container');

// --- UI Logic ---
function switchAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));

    if (tab === 'login') {
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
        loginForm.classList.add('active');
    } else {
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
        signupForm.classList.add('active');
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    // Simple SVG icons
    const icon = type === 'success' ?
        `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>` :
        `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`;

    toast.innerHTML = `${icon} <span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
        if (toast.parentElement) toastContainer.removeChild(toast);
    }, 3000);
}

function showDashboard() {
    authScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    document.getElementById('user-id').textContent = currentAccount.id;
    refreshDashboard();
}

function logout() {
    currentAccount = { id: null, pin: null, name: null, balance: 0 };
    dashboardScreen.classList.remove('active');
    authScreen.classList.add('active');
    loginForm.reset();
    signupForm.reset();
    showToast('Logged out successfully');
}

// --- API Logic ---
async function apiCall(endpoint, method, bodyContext = null, queryParams = null) {
    let url = `/api/${endpoint}`;
    if (queryParams) {
        const params = new URLSearchParams(queryParams);
        url += `?${params.toString()}`;
    }

    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };

    if (bodyContext) {
        options.body = JSON.stringify(bodyContext);
    }

    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'API Error Request Failed');
    }

    return data;
}

// --- Event Handlers ---
async function handleLogin(e) {
    e.preventDefault();
    const id = document.getElementById('login-id').value;
    const pin = document.getElementById('login-pin').value;

    try {
        await apiCall(`accounts/${id}/auth`, 'POST', { pin });
        currentAccount.id = id;
        currentAccount.pin = pin;
        showToast('Login successful!');
        showDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const initialBalance = document.getElementById('signup-balance').value;
    const pin = document.getElementById('signup-pin').value;

    try {
        const data = await apiCall('accounts', 'POST', { name, initialBalance, pin });
        currentAccount.id = data.id;
        currentAccount.pin = pin;
        document.getElementById('user-name').textContent = name;
        showToast(`Account created! Your ID is: ${data.id}`);
        showDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function handleDeposit(e) {
    e.preventDefault();
    const amountInput = document.getElementById('deposit-amount');
    const amount = amountInput.value;

    try {
        await apiCall(`accounts/${currentAccount.id}/deposit`, 'POST', {
            pin: currentAccount.pin,
            amount: amount
        });
        showToast(`Successfully deposited ₹${amount}`);
        amountInput.value = '';
        refreshDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function handleWithdraw(e) {
    e.preventDefault();
    const amountInput = document.getElementById('withdraw-amount');
    const amount = amountInput.value;

    try {
        await apiCall(`accounts/${currentAccount.id}/withdraw`, 'POST', {
            pin: currentAccount.pin,
            amount: amount
        });
        showToast(`Successfully withdrew ₹${amount}`);
        amountInput.value = '';
        refreshDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function refreshDashboard() {
    try {
        // Fetch Balance
        const balanceData = await apiCall(`accounts/${currentAccount.id}/balance`, 'GET', null, { pin: currentAccount.pin });
        document.getElementById('user-name').textContent = balanceData.accountHolderName;
        // Format to 2 decimal places
        const formattedBalance = parseFloat(balanceData.balance).toFixed(2);
        balanceDisplay.textContent = formattedBalance;

        // Fetch History
        const historyData = await apiCall(`accounts/${currentAccount.id}/history`, 'GET', null, { pin: currentAccount.pin });

        historyBody.innerHTML = '';
        if (historyData.length === 0) {
            noHistoryMsg.style.display = 'block';
            historyTable.style.display = 'none';
        } else {
            noHistoryMsg.style.display = 'none';
            document.getElementById('history-table').style.display = 'table';

            // Reverse to show newest first!
            historyData.reverse().forEach(t => {
                const tr = document.createElement('tr');
                const tDate = new Date(t.timestamp).toLocaleString();
                const typeClass = t.type === 'DEPOSIT' ? 'type-deposit' : 'type-withdraw';
                const sign = t.type === 'DEPOSIT' ? '+' : '-';

                tr.innerHTML = `
                    <td>#${t.transactionId}</td>
                    <td class="${typeClass}">${t.type}</td>
                    <td class="${typeClass}">${sign}₹${parseFloat(t.amount).toFixed(2)}</td>
                    <td>${tDate}</td>
                `;
                historyBody.appendChild(tr);
            });
        }
    } catch (error) {
        showToast('Session expired or error fetching data', 'error');
        logout();
    }
}
