// Authentication script for Nexus Sales AI Platform

// Check if user is already logged in
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();
        if (data.user) {
            window.location.href = '/dashboard';
        }
    } catch (error) {
        console.error('Failed to check auth status:', error);
    }
});

// Switch between Login and Signup tabs
function switchAuthTab(tab) {
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const panelLogin = document.getElementById('panel-login');
    const panelSignup = document.getElementById('panel-signup');
    const alertBox = document.getElementById('auth-alert');

    // Hide any showing alerts
    alertBox.style.display = 'none';

    if (tab === 'login') {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        panelLogin.classList.add('active');
        panelSignup.classList.remove('active');
        document.title = "Login | Nexus Sales AI Platform";
    } else {
        tabLogin.classList.remove('active');
        tabSignup.classList.add('active');
        panelLogin.classList.remove('active');
        panelSignup.classList.add('active');
        document.title = "Sign Up | Nexus Sales AI Platform";
    }
}

// Show Alert Banner
function showAlert(message, type = 'danger') {
    const alertBox = document.getElementById('auth-alert');
    const alertMessage = document.getElementById('alert-message');
    const alertIcon = document.getElementById('alert-icon');

    alertBox.className = `alert-box ${type}`;
    alertMessage.textContent = message;

    if (type === 'success') {
        alertIcon.className = 'fa-solid fa-circle-check';
    } else {
        alertIcon.className = 'fa-solid fa-circle-exclamation';
    }

    alertBox.style.display = 'flex';
}

// Handle login submissions
async function handleLogin(event) {
    event.preventDefault();
    const email_or_username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!email_or_username || !password) {
        showAlert('Please fill in all fields.');
        return;
    }

    // Disable button & show spinner
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Signing In... <i class="fa-solid fa-spinner fa-spin"></i>';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email_or_username, password })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1000);
        } else {
            showAlert(data.error || 'Invalid credentials. Please try again.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Sign In <i class="fa-solid fa-arrow-right-to-bracket"></i>';
        }
    } catch (error) {
        console.error('Login request failed:', error);
        showAlert('Network error. Please try again later.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Sign In <i class="fa-solid fa-arrow-right-to-bracket"></i>';
    }
}

// Handle signup submissions
async function handleSignup(event) {
    event.preventDefault();
    const username = document.getElementById('signup-username').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const submitBtn = event.target.querySelector('button[type="submit"]');

    if (!username || !email || !password || !confirmPassword) {
        showAlert('Please fill in all fields.');
        return;
    }

    if (password.length < 6) {
        showAlert('Password must be at least 6 characters.');
        return;
    }

    if (password !== confirmPassword) {
        showAlert('Passwords do not match.');
        return;
    }

    // Disable button & show spinner
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Creating Account... <i class="fa-solid fa-spinner fa-spin"></i>';

    try {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            showAlert('Account created! Welcome aboard...', 'success');
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 1200);
        } else {
            showAlert(data.error || 'Signup failed. Please try again.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Create Account <i class="fa-solid fa-user-plus"></i>';
        }
    } catch (error) {
        console.error('Signup request failed:', error);
        showAlert('Network error. Please try again later.');
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Create Account <i class="fa-solid fa-user-plus"></i>';
    }
}
