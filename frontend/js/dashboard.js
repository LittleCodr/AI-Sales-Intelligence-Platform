// Dashboard logic for Nexus Sales AI Platform

// State management
let currentUser = null;
let charts = {}; // Store chart instances to destroy/recreate correctly

// DOM Elements
const mainTitle = document.getElementById('main-title');
const mainSubtitle = document.getElementById('main-subtitle');

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Authenticate user
    const authenticated = await checkAuth();
    if (!authenticated) return;

    // 2. Fetch and render default tab (Overview)
    switchTab('overview');
});

// Check authentication
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/me');
        const data = await response.json();

        if (!data.user) {
            window.location.href = '/';
            return false;
        }

        currentUser = data.user;
        renderUserProfile();
        
        // Show Admin link if role is admin
        if (currentUser.role === 'admin') {
            document.getElementById('admin-nav-li').style.display = 'block';
        }

        return true;
    } catch (error) {
        console.error('Auth verification failed:', error);
        window.location.href = '/';
        return false;
    }
}

// Render User details in Sidebar
function renderUserProfile() {
    const avatar = document.getElementById('profile-avatar');
    const name = document.getElementById('profile-name');
    const role = document.getElementById('profile-role');

    if (currentUser) {
        name.textContent = currentUser.username;
        role.textContent = currentUser.role;
        avatar.textContent = currentUser.username.charAt(0).toUpperCase();
    }
}

// Tab switcher
function switchTab(tabId) {
    // 1. Toggle navbar highlight
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNav = document.getElementById(`nav-${tabId}`);
    if (activeNav) activeNav.classList.add('active');

    // 2. Toggle content panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    
    const activePanel = document.getElementById(`panel-${tabId}`);
    if (activePanel) activePanel.classList.add('active');

    // 3. Update titles & load data
    if (tabId === 'overview') {
        mainTitle.textContent = "Sales Overview";
        mainSubtitle.textContent = "AI-driven predictive deal analytics & metrics";
        fetchOverviewData();
    } else if (tabId === 'leads') {
        mainTitle.textContent = "Pipeline Leads";
        mainSubtitle.textContent = "Create, modify, and analyze customer leads";
        fetchLeads();
    } else if (tabId === 'simulator') {
        mainTitle.textContent = "Deal Simulator";
        mainSubtitle.textContent = "Evaluate custom deal combinations using the rule-based AI engine";
    } else if (tabId === 'analytics') {
        mainTitle.textContent = "Advanced Analytics";
        mainSubtitle.textContent = "Deep dive sales conversions, monthly velocity, and industry breakdowns";
        fetchAnalyticsData();
    } else if (tabId === 'admin') {
        mainTitle.textContent = "Platform Administration";
        mainSubtitle.textContent = "Manage system users, roles, and global records";
        fetchAdminData();
    }
}

// Global chart settings helper
function getChartThemeOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: '#9ca3af',
                    font: { family: 'Inter', size: 12 }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(11, 16, 30, 0.95)',
                titleColor: '#ffffff',
                bodyColor: '#e5e7eb',
                borderColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                titleFont: { family: 'Outfit', weight: 'bold' },
                bodyFont: { family: 'Inter' }
            }
        },
        scales: {
            x: {
                grid: { color: 'rgba(255, 255, 255, 0.04)' },
                ticks: { color: '#9ca3af', font: { family: 'Inter', size: 11 } }
            },
            y: {
                grid: { color: 'rgba(255, 255, 255, 0.04)' },
                ticks: { color: '#9ca3af', font: { family: 'Inter', size: 11 } }
            }
        }
    };
}

// Fetch Overview dashboard metrics & activities
async function fetchOverviewData() {
    try {
        const response = await fetch('/api/analytics');
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Failed to load analytics.');

        const m = data.metrics;

        // Render metrics
        document.getElementById('ov-total-leads').textContent = m.total_leads;
        document.getElementById('ov-active-deals').textContent = m.active_deals;
        document.getElementById('ov-conversion-rate').textContent = `${m.conversion_rate}%`;
        document.getElementById('ov-pipeline-value').textContent = formatCurrency(m.pipeline_value);

        // Render charts
        renderFunnelChart(data.funnel);
        renderRiskMixChart(m.risk_distribution);
        renderIndustryAllocationChart(data.industry_distribution);

        // Render activities
        renderActivities(data.recent_activities, 'overview-activities');

    } catch (error) {
        console.error('Error loading overview analytics:', error);
    }
}

// Render Funnel chart (Vertical bar chart)
function renderFunnelChart(funnelData) {
    const ctx = document.getElementById('funnelChart').getContext('2d');
    
    if (charts.funnel) charts.funnel.destroy();

    const labels = Object.keys(funnelData);
    const values = Object.values(funnelData);

    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, '#00f2fe');
    gradient.addColorStop(1, 'rgba(79, 172, 254, 0.2)');

    charts.funnel = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Deals in Stage',
                data: values,
                backgroundColor: gradient,
                borderColor: '#00f2fe',
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            ...getChartThemeOptions(),
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Render Risk Distribution Mix chart (Pie Chart)
function renderRiskMixChart(riskData) {
    const ctx = document.getElementById('riskMixChart').getContext('2d');
    
    if (charts.risk) charts.risk.destroy();

    const labels = Object.keys(riskData);
    const values = Object.values(riskData);

    charts.risk = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: ['#00e676', '#ff9100', '#ff1744'],
                borderColor: 'rgba(7, 10, 19, 0.8)',
                borderWidth: 2
            }]
        },
        options: {
            ...getChartThemeOptions(),
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#9ca3af', boxWidth: 12, padding: 15 }
                }
            }
        }
    });
}

// Render Industry allocation horizontal bar chart
function renderIndustryAllocationChart(industryData) {
    const ctx = document.getElementById('industryAllocationChart').getContext('2d');
    
    if (charts.industry) charts.industry.destroy();

    // Limit to top 5 industries
    const sorted = [...industryData].slice(0, 5);
    const labels = sorted.map(i => i.industry);
    const values = sorted.map(i => i.value);

    const gradient = ctx.createLinearGradient(0, 0, 400, 0);
    gradient.addColorStop(0, '#4facfe');
    gradient.addColorStop(1, 'rgba(156, 39, 176, 0.4)');

    charts.industry = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Pipeline Value ($)',
                data: values,
                backgroundColor: gradient,
                borderColor: '#4facfe',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            ...getChartThemeOptions(),
            indexAxis: 'y',
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Render recent activities list
function renderActivities(activities, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (activities.length === 0) {
        container.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 20px;">No recent activities found.</div>`;
        return;
    }

    container.innerHTML = activities.map(act => {
        let iconClass = 'fa-solid fa-bell';
        let actClass = 'create';
        
        if (act.action.includes('Create') || act.action === 'Signup') {
            iconClass = 'fa-solid fa-plus';
            actClass = 'create';
        } else if (act.action.includes('Update') || act.action.includes('Change') || act.action === 'Login') {
            iconClass = 'fa-solid fa-pen';
            actClass = 'update';
        } else if (act.action.includes('Delete') || act.action === 'Logout') {
            iconClass = 'fa-solid fa-trash-can';
            actClass = 'delete';
        } else if (act.action.includes('Prediction') || act.action.includes('Predict')) {
            iconClass = 'fa-solid fa-brain';
            actClass = 'predict';
        }

        const dateStr = formatDate(act.created_at);

        return `
            <div class="activity-item">
                <div class="activity-icon ${actClass}"><i class="${iconClass}"></i></div>
                <div class="activity-body">
                    <div class="activity-desc">${act.description}</div>
                    <div class="activity-meta">
                        <span>by <strong>${act.username}</strong></span>
                        <span>${dateStr}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Fetch Leads list with search & filters
async function fetchLeads() {
    const tbody = document.getElementById('leads-table-body');
    const search = document.getElementById('leads-search').value;
    const industry = document.getElementById('leads-filter-industry').value;
    const status = document.getElementById('leads-filter-status').value;
    const source = document.getElementById('leads-filter-source').value;

    let url = `/api/leads?search=${encodeURIComponent(search)}`;
    if (industry) url += `&industry=${encodeURIComponent(industry)}`;
    if (status) url += `&status=${encodeURIComponent(status)}`;
    if (source) url += `&source=${encodeURIComponent(source)}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Failed to fetch leads.');

        if (data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        <i class="fa-solid fa-folder-open fa-2x" style="margin-bottom: 12px;"></i>
                        <p>No leads found matching criteria.</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(lead => {
            const statusClass = lead.status.toLowerCase();
            const prob = lead.prediction ? `${lead.prediction.prediction_score}%` : 'N/A';
            const riskLevel = lead.prediction ? lead.prediction.risk_level : 'Medium';
            let riskClass = 'badge-risk-medium';
            if (riskLevel === 'Low') riskClass = 'badge-risk-low';
            if (riskLevel === 'High') riskClass = 'badge-risk-high';

            return `
                <tr>
                    <td>
                        <div style="font-weight: 600; color: #ffffff;">${escapeHTML(lead.name)}</div>
                        <div style="font-size: 0.8rem; color: var(--text-secondary);">${escapeHTML(lead.email || 'No email')}</div>
                    </td>
                    <td>${escapeHTML(lead.company)}</td>
                    <td>${escapeHTML(lead.industry)}</td>
                    <td style="font-family: var(--font-heading); font-weight: 600;">${formatCurrency(lead.deal_value)}</td>
                    <td>${escapeHTML(lead.source)}</td>
                    <td><span class="badge badge-${statusClass}">${lead.status}</span></td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span class="badge ${riskClass}" style="padding: 2px 8px; font-size: 0.7rem;">${prob}</span>
                        </div>
                    </td>
                    <td>
                        <div class="actions-cell">
                            <button class="btn btn-secondary btn-icon" onclick="openAnalysisModal(${lead.id})" title="Analyze Deal Win probability">
                                <i class="fa-solid fa-brain" style="color: var(--color-primary);"></i>
                            </button>
                            <button class="btn btn-secondary btn-icon" onclick="openLeadModal(${lead.id})" title="Edit Lead Details">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button class="btn btn-danger btn-icon" onclick="handleDeleteLead(${lead.id})" title="Delete Lead">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

    } catch (error) {
        console.error('Leads fetching error:', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: var(--color-danger);">
                    <i class="fa-solid fa-circle-xmark fa-2x" style="margin-bottom: 12px;"></i>
                    <p>Failed to retrieve leads. Server connection error.</p>
                </td>
            </tr>
        `;
    }
}

// Reset Leads search/filter dropdowns
function resetLeadsFilters() {
    document.getElementById('leads-search').value = '';
    document.getElementById('leads-filter-industry').value = '';
    document.getElementById('leads-filter-status').value = '';
    document.getElementById('leads-filter-source').value = '';
    fetchLeads();
}

// Open Add/Edit Lead Modal
async function openLeadModal(leadId = null) {
    const modal = document.getElementById('lead-modal');
    const title = document.getElementById('lead-modal-title');
    const form = document.getElementById('lead-form');
    const alertBox = document.getElementById('modal-alert');
    const saveBtn = document.getElementById('save-lead-btn');
    
    alertBox.style.display = 'none';
    form.reset();

    if (leadId) {
        title.textContent = "Modify Sales Lead";
        saveBtn.textContent = "Save Changes";
        document.getElementById('lead-id-input').value = leadId;

        // Fetch lead data
        try {
            const response = await fetch(`/api/leads/${leadId}`);
            const lead = await response.json();
            
            if (response.ok) {
                document.getElementById('lead-name').value = lead.name;
                document.getElementById('lead-company').value = lead.company;
                document.getElementById('lead-email').value = lead.email || '';
                document.getElementById('lead-phone').value = lead.phone || '';
                document.getElementById('lead-value').value = lead.deal_value;
                document.getElementById('lead-engagement').value = lead.engagement_score;
                document.getElementById('lead-industry').value = lead.industry;
                document.getElementById('lead-source').value = lead.source;
                document.getElementById('lead-status').value = lead.status;
                document.getElementById('lead-notes').value = lead.notes || '';
            } else {
                throw new Error(lead.error || 'Failed to fetch lead info');
            }
        } catch (error) {
            console.error('Error fetching lead data:', error);
            alertBox.querySelector('span').textContent = error.message;
            alertBox.style.display = 'flex';
            return;
        }
    } else {
        title.textContent = "Create Sales Lead";
        saveBtn.textContent = "Save Lead & Analyze";
        document.getElementById('lead-id-input').value = '';
    }

    modal.classList.add('active');
}

// Close Lead Modal
function closeLeadModal() {
    document.getElementById('lead-modal').classList.remove('active');
}

// Create or update Lead submission handler
async function handleSaveLead(event) {
    event.preventDefault();
    const leadId = document.getElementById('lead-id-input').value;
    const name = document.getElementById('lead-name').value.trim();
    const company = document.getElementById('lead-company').value.trim();
    const email = document.getElementById('lead-email').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();
    const deal_value = document.getElementById('lead-value').value;
    const engagement_score = document.getElementById('lead-engagement').value;
    const industry = document.getElementById('lead-industry').value;
    const source = document.getElementById('lead-source').value;
    const status = document.getElementById('lead-status').value;
    const notes = document.getElementById('lead-notes').value.trim();
    
    const alertBox = document.getElementById('modal-alert');
    const submitBtn = document.getElementById('save-lead-btn');

    const payload = { name, company, email, phone, deal_value, engagement_score, industry, source, status, notes };

    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Saving... <i class="fa-solid fa-spinner fa-spin"></i>';

    let url = '/api/leads';
    let method = 'POST';

    if (leadId) {
        url = `/api/leads/${leadId}`;
        method = 'PUT';
    }

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (response.ok) {
            closeLeadModal();
            fetchLeads(); // Refresh Table
            
            // Automatically open analysis report for the lead (either new or updated)
            openAnalysisModal(data.id);
        } else {
            alertBox.querySelector('span').textContent = data.error || 'Failed to save lead.';
            alertBox.style.display = 'flex';
        }
    } catch (error) {
        console.error('Error saving lead:', error);
        alertBox.querySelector('span').textContent = 'Network connection failed.';
        alertBox.style.display = 'flex';
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = leadId ? "Save Changes" : "Save Lead & Analyze";
    }
}

// Delete Lead handler
async function handleDeleteLead(leadId) {
    if (!confirm('Are you sure you want to delete this lead? This action will permanently remove associated AI predictions.')) {
        return;
    }

    try {
        const response = await fetch(`/api/leads/${leadId}`, {
            method: 'DELETE'
        });
        const data = await response.json();

        if (response.ok) {
            fetchLeads();
        } else {
            alert(data.error || 'Failed to delete lead.');
        }
    } catch (error) {
        console.error('Error deleting lead:', error);
    }
}

// Open AI Analysis Modal for a lead
async function openAnalysisModal(leadId) {
    const modal = document.getElementById('analysis-modal');
    const loading = document.getElementById('analysis-modal-loading');
    const body = document.getElementById('analysis-modal-body');

    modal.classList.add('active');
    loading.style.display = 'flex';
    body.style.display = 'none';

    try {
        // We trigger a fresh re-run prediction API
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lead_id: leadId })
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'AI prediction run failed.');

        // Render details
        document.getElementById('modal-lead-name').innerHTML = `${escapeHTML(data.lead.name)} <span style="font-size:0.9rem; font-weight:normal; color:var(--text-secondary);">(${escapeHTML(data.lead.company)})</span>`;
        document.getElementById('modal-recommendation').textContent = data.recommendation;
        
        // Gauge percent
        const percent = data.success_probability;
        document.getElementById('modal-win-rate').textContent = `${percent}%`;
        
        // Animating SVG dash offset: Max circumference is 2 * PI * r = 2 * 3.14159 * 60 = ~377
        const fill = document.getElementById('modal-gauge-fill');
        const circumference = 377;
        const offset = circumference - (percent / 100) * circumference;
        fill.style.strokeDashoffset = offset;

        // Risk badge
        const badge = document.getElementById('modal-risk-badge');
        badge.textContent = data.risk_level;
        badge.className = 'badge';
        if (data.risk_level === 'Low') badge.classList.add('badge-risk-low');
        if (data.risk_level === 'Medium') badge.classList.add('badge-risk-medium');
        if (data.risk_level === 'High') badge.classList.add('badge-risk-high');

        // Factors lists
        const posList = document.getElementById('modal-positive-factors');
        const negList = document.getElementById('modal-negative-factors');

        if (data.factors.positive.length === 0) {
            posList.innerHTML = `<li class="factor-item text-muted">No major positive drivers identified.</li>`;
        } else {
            posList.innerHTML = data.factors.positive.map(f => `
                <li class="factor-item positive"><i class="fa-solid fa-circle-check"></i> ${escapeHTML(f)}</li>
            `).join('');
        }

        if (data.factors.negative.length === 0) {
            negList.innerHTML = `<li class="factor-item text-muted">No outstanding risks identified.</li>`;
        } else {
            negList.innerHTML = data.factors.negative.map(f => `
                <li class="factor-item negative"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHTML(f)}</li>
            `).join('');
        }

        // Hide loader, show body with small artificial delay for high-tech feeling
        setTimeout(() => {
            loading.style.display = 'none';
            body.style.display = 'block';
        }, 600);

    } catch (error) {
        console.error('AI Analysis failed:', error);
        loading.innerHTML = `
            <i class="fa-solid fa-circle-xmark fa-3x text-danger" style="margin-bottom:16px;"></i>
            <div class="loader-status text-danger">AI Engine Error</div>
            <div class="loader-progress">${escapeHTML(error.message)}</div>
            <button class="btn btn-secondary" onclick="closeAnalysisModal()" style="margin-top:20px;">Close</button>
        `;
    }
}

// Close Analysis Modal
function closeAnalysisModal() {
    document.getElementById('analysis-modal').classList.remove('active');
}

// Run Deal Simulator prediction (Simulator tab)
async function runSimulation(event) {
    event.preventDefault();
    const name = document.getElementById('sim-name').value.trim();
    const company = document.getElementById('sim-company').value.trim();
    const deal_value = document.getElementById('sim-value').value;
    const engagement_score = document.getElementById('sim-engagement').value;
    const industry = document.getElementById('sim-industry').value;
    const source = document.getElementById('sim-source').value;
    const status = document.getElementById('sim-status').value;
    const notes = document.getElementById('sim-notes').value.trim();

    const placeholder = document.getElementById('sim-placeholder');
    const results = document.getElementById('sim-results');
    const outputCard = document.getElementById('sim-output-card');

    // Show dynamic loader within output card
    placeholder.style.display = 'none';
    results.style.display = 'none';
    
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'prediction-loader';
    loaderDiv.id = 'sim-active-loader';
    loaderDiv.innerHTML = `
        <div class="loader-ring"></div>
        <div class="loader-status">Running AI Simulator...</div>
        <div class="loader-progress">Weighting engagement ratios and keyword metrics</div>
    `;
    outputCard.appendChild(loaderDiv);

    const payload = { name, company, deal_value, engagement_score, industry, source, status, notes };

    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        
        // Remove temporary loader
        const activeLoader = document.getElementById('sim-active-loader');
        if (activeLoader) activeLoader.remove();

        if (!response.ok) throw new Error(data.error || 'Simulation calculation failed.');

        // Render results
        const percent = data.success_probability;
        document.getElementById('sim-win-rate').textContent = `${percent}%`;
        
        // Animating SVG dash offset: Max circumference is 377
        const fill = document.getElementById('sim-gauge-fill');
        const circumference = 377;
        const offset = circumference - (percent / 100) * circumference;
        fill.style.strokeDashoffset = offset;

        // Risk badge
        const badge = document.getElementById('sim-risk-badge');
        badge.textContent = data.risk_level;
        badge.className = 'badge';
        if (data.risk_level === 'Low') badge.classList.add('badge-risk-low');
        if (data.risk_level === 'Medium') badge.classList.add('badge-risk-medium');
        if (data.risk_level === 'High') badge.classList.add('badge-risk-high');

        document.getElementById('sim-recommendation').textContent = data.recommendation;

        // Populate lists
        const posList = document.getElementById('sim-positive-factors');
        const negList = document.getElementById('sim-negative-factors');

        if (data.factors.positive.length === 0) {
            posList.innerHTML = `<li class="factor-item text-muted">No positive indicators.</li>`;
        } else {
            posList.innerHTML = data.factors.positive.map(f => `
                <li class="factor-item positive"><i class="fa-solid fa-circle-check"></i> ${escapeHTML(f)}</li>
            `).join('');
        }

        if (data.factors.negative.length === 0) {
            negList.innerHTML = `<li class="factor-item text-muted">No outstanding risks.</li>`;
        } else {
            negList.innerHTML = data.factors.negative.map(f => `
                <li class="factor-item negative"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHTML(f)}</li>
            `).join('');
        }

        results.style.display = 'block';

    } catch (error) {
        console.error('Simulation error:', error);
        const activeLoader = document.getElementById('sim-active-loader');
        if (activeLoader) activeLoader.remove();
        
        placeholder.style.display = 'block';
        alert(`Error running simulation: ${error.message}`);
    }
}

// Fetch Analytics page statistics & graph inputs
async function fetchAnalyticsData() {
    try {
        const response = await fetch('/api/analytics');
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Failed to fetch advanced analytics.');

        const m = data.metrics;

        // Render metrics
        document.getElementById('an-won-revenue').textContent = formatCurrency(m.won_revenue);
        document.getElementById('an-avg-probability').textContent = `${m.average_win_probability}%`;
        document.getElementById('an-active-leads').textContent = m.active_deals;

        // Render industry table
        const indBody = document.getElementById('industry-table-body');
        if (data.industry_distribution.length === 0) {
            indBody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted)">No industry data compiled yet.</td></tr>`;
        } else {
            indBody.innerHTML = data.industry_distribution.map(ind => {
                const avgSize = ind.count > 0 ? ind.value / ind.count : 0.0;
                return `
                    <tr>
                        <td style="font-weight: 600; color: #ffffff;">${escapeHTML(ind.industry)}</td>
                        <td>${ind.count}</td>
                        <td style="font-family: var(--font-heading);">${formatCurrency(ind.value)}</td>
                        <td style="font-family: var(--font-heading); color: var(--text-secondary);">${formatCurrency(avgSize)}</td>
                    </tr>
                `;
            }).join('');
        }

        // Render charts
        renderMonthlySalesChart(data.monthly_sales);
        renderSourceDistributionChart(data.source_distribution);

    } catch (error) {
        console.error('Analytics fetching error:', error);
    }
}

// Render Monthly Sales velocity line chart
function renderMonthlySalesChart(monthlyData) {
    const ctx = document.getElementById('monthlySalesChart').getContext('2d');
    
    if (charts.monthly) charts.monthly.destroy();

    const labels = monthlyData.map(d => d.month);
    const values = monthlyData.map(d => d.revenue);

    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(0, 230, 118, 0.35)');
    gradient.addColorStop(1, 'rgba(0, 230, 118, 0.01)');

    charts.monthly = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Won Revenue ($)',
                data: values,
                borderColor: '#00e676',
                borderWidth: 3,
                backgroundColor: gradient,
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#00e676',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 1,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            ...getChartThemeOptions(),
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Render Lead Source donut chart
function renderSourceDistributionChart(sourceData) {
    const ctx = document.getElementById('sourceDistributionChart').getContext('2d');
    
    if (charts.source) charts.source.destroy();

    const labels = Object.keys(sourceData);
    const values = Object.values(sourceData);

    const colors = ['#00f2fe', '#4facfe', '#d500f9', '#ff9100', '#00e676'];

    charts.source = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors.slice(0, labels.length),
                borderColor: 'rgba(7, 10, 19, 0.8)',
                borderWidth: 2
            }]
        },
        options: {
            ...getChartThemeOptions(),
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#9ca3af', boxWidth: 10, padding: 12 }
                }
            }
        }
    });
}

// Fetch Admin Panel statistics & platform users list
async function fetchAdminData() {
    try {
        const response = await fetch('/api/admin/stats');
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Failed to fetch admin statistics.');

        // Render Stats KPIs
        document.getElementById('adm-total-users').textContent = data.total_users;
        document.getElementById('adm-total-leads').textContent = data.total_leads;
        document.getElementById('adm-global-pipeline').textContent = formatCurrency(data.global_pipeline);

        // Fetch and Render Users Table
        const userRes = await fetch('/api/admin/users');
        const users = await userRes.json();

        if (!userRes.ok) throw new Error(users.error || 'Failed to list user accounts.');

        const tbody = document.getElementById('admin-users-tbody');
        tbody.innerHTML = users.map(user => {
            const isSelf = user.id === currentUser.id;
            const regDate = formatDate(user.created_at);
            
            // Toggle options
            let roleToggleBtn = '';
            if (!isSelf) {
                const targetRole = user.role === 'admin' ? 'user' : 'admin';
                const buttonText = user.role === 'admin' ? 'Demote to User' : 'Promote to Admin';
                roleToggleBtn = `<button class="btn btn-secondary" style="padding: 4px 10px; font-size:0.75rem" onclick="toggleUserRole(${user.id}, '${targetRole}')">${buttonText}</button>`;
            }

            const deleteBtn = isSelf ? '' : `
                <button class="btn btn-danger btn-icon" onclick="deleteUserAccount(${user.id}, '${escapeHTML(user.username)}')" title="Delete Account">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;

            const roleBadge = user.role === 'admin' ? '<span class="badge badge-contacted" style="font-size:0.7rem">ADMIN</span>' : '<span class="badge badge-new" style="font-size:0.7rem">USER</span>';

            return `
                <tr>
                    <td style="font-weight: 600; color: #ffffff;">${escapeHTML(user.username)} ${isSelf ? '<span class="text-success" style="font-size: 0.8rem; font-weight: normal;">(You)</span>' : ''}</td>
                    <td>${escapeHTML(user.email)}</td>
                    <td>${regDate}</td>
                    <td>${roleBadge}</td>
                    <td><strong>${user.leads_count}</strong> leads</td>
                    <td>
                        <div style="display: flex; gap: 8px; align-items: center;">
                            ${roleToggleBtn}
                            ${deleteBtn}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

    } catch (error) {
        console.error('Admin panel loading error:', error);
    }
}

// Toggle user privileges (Admin only)
async function toggleUserRole(userId, newRole) {
    if (!confirm(`Are you sure you want to change this user's privileges to '${newRole}'?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}/role`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: newRole })
        });
        const data = await response.json();

        if (response.ok) {
            fetchAdminData();
        } else {
            alert(data.error || 'Failed to modify role.');
        }
    } catch (error) {
        console.error('Error toggling role:', error);
    }
}

// Prune/delete User accounts (Admin only)
async function deleteUserAccount(userId, username) {
    if (!confirm(`WARNING: Are you sure you want to delete the user account '${username}'? This will permanently wipe all leads and calculations created by this user.`)) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });
        const data = await response.json();

        if (response.ok) {
            fetchAdminData();
        } else {
            alert(data.error || 'Failed to delete user.');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
    }
}

// Handle session logout
async function handleLogout() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });
        if (response.ok) {
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Failed to log out:', error);
        // Force client side redirection anyway
        window.location.href = '/';
    }
}

// Helpers
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0
    }).format(amount);
}

function formatDate(isoString) {
    if (!isoString) return 'N/A';
    try {
        const d = new Date(isoString);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (e) {
        return isoString;
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
