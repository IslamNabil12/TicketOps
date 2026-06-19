// Navigation Logic
document.querySelectorAll('.tab-btn').forEach(button => {
    button.addEventListener('click', () => {
        // Remove active class from all buttons and sections
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
        
        // Add active class to clicked button and target section
        button.classList.add('active');
        const targetId = button.getAttribute('data-target');
        document.getElementById(targetId).classList.add('active');

        // Load data based on tab
        if(targetId === 'customer-portal') fetchCustomerTickets();
        if(targetId === 'agent-portal') fetchAgentTickets();
        if(targetId === 'dashboard') fetchMetrics();
    });
});

// API Helpers
const API_TICKETS = '/api/tickets/tickets';
const API_SUPPORT = '/api/support';
const API_REPORTING = '/api/reporting/metrics';

// Show alerts
function showAlert(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = `alert ${type}`;
    el.classList.remove('hidden');
    setTimeout(() => {
        el.classList.add('hidden');
    }, 5000);
}

function getStatusBadgeClass(status) {
    const s = status.toLowerCase();
    if(s === 'open') return 'open';
    if(s === 'in progress') return 'in_progress';
    if(s === 'resolved') return 'resolved';
    return 'closed';
}

function getPriorityBadgeClass(priority) {
    const p = (priority || 'low').toLowerCase();
    if(p === 'high') return 'priority-high';
    if(p === 'medium') return 'priority-medium';
    return 'priority-low';
}

// --- Customer Portal ---

document.getElementById('create-ticket-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('ticket-title').value;
    const desc = document.getElementById('ticket-desc').value;
    const btn = e.target.querySelector('button');
    const ogText = btn.innerHTML;
    
    btn.innerHTML = 'Submitting...';
    btn.disabled = true;

    try {
        const response = await fetch(API_TICKETS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description: desc })
        });
        
        if(response.ok) {
            showAlert('customer-alert', 'Ticket submitted successfully!', 'success');
            document.getElementById('create-ticket-form').reset();
            fetchCustomerTickets();
        } else {
            showAlert('customer-alert', 'Failed to submit ticket.', 'error');
        }
    } catch (err) {
        showAlert('customer-alert', 'Network error. Make sure backend is running.', 'error');
    } finally {
        btn.innerHTML = ogText;
        btn.disabled = false;
    }
});

async function fetchCustomerTickets() {
    const container = document.getElementById('customer-ticket-list');
    container.innerHTML = '<div class="loading-state">Loading tickets...</div>';
    
    try {
        const response = await fetch(API_TICKETS);
        if(!response.ok) throw new Error('Failed to fetch');
        
        const tickets = await response.json();
        
        if(tickets.length === 0) {
            container.innerHTML = '<div class="loading-state">No tickets found.</div>';
            return;
        }

        // Fetch comments and assignments for all tickets in parallel
        const [commentsRes, assignmentsRes] = await Promise.all([
            Promise.all(tickets.map(t => fetch(`${API_TICKETS}/${t.id}/comments`).then(r => r.json()).catch(() => []))),
            fetch(`${API_SUPPORT}/assignments`).then(r => r.json()).catch(() => [])
        ]);

        const commentsMap = {};
        tickets.forEach((t, i) => commentsMap[t.id] = commentsRes[i]);
        
        const assignmentsMap = {};
        assignmentsRes.forEach(a => assignmentsMap[a.ticket_id] = a.agent_id);

        container.innerHTML = tickets.reverse().map(ticket => {
            const comments = commentsMap[ticket.id] || [];
            const assignedAgent = assignmentsMap[ticket.id];
            
            const agentHtml = assignedAgent 
                ? `<div class="assigned-agent-badge">👤 Assigned: <span>${assignedAgent}</span></div>` 
                : '';
            const commentsHtml = comments.length > 0
                ? `<div class="customer-comments">
                    <div class="customer-comments-title">💬 Agent Notes (${comments.length})</div>
                    ${comments.map(c => `
                        <div class="customer-comment-item">
                            <span class="customer-comment-agent">👤 ${c.agent_id}</span>
                            <p class="customer-comment-content">${c.content}</p>
                        </div>`).join('')}
                  </div>`
                : '';

            return `
            <div class="ticket-item">
                <div class="ticket-item-header">
                    <div>
                        <h3>#${ticket.id} - ${ticket.title}</h3>
                        ${agentHtml}
                    </div>
                    <div style="display:flex; gap:0.5rem; align-items:center;">
                        <span class="priority-badge ${getPriorityBadgeClass(ticket.priority)}">${ticket.priority || 'Low'}</span>
                        <span class="status-badge ${getStatusBadgeClass(ticket.status)}">${ticket.status}</span>
                    </div>
                </div>
                <p>${ticket.description}</p>
                ${commentsHtml}
            </div>`;
        }).join('');
    } catch (err) {
        container.innerHTML = '<div class="loading-state alert error">Failed to load tickets.</div>';
    }
}

// --- Agent Portal ---

async function fetchAgentTickets() {
    const tbody = document.getElementById('agent-ticket-tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">Loading tickets...</td></tr>';
    
    try {
        const [ticketsRes, assignmentsRes] = await Promise.all([
            fetch(API_TICKETS).then(r => r.json()),
            fetch(`${API_SUPPORT}/assignments`).then(r => r.json()).catch(() => [])
        ]);
        
        const tickets = ticketsRes;
        const assignmentsMap = {};
        assignmentsRes.forEach(a => assignmentsMap[a.ticket_id] = a.agent_id);
        
        if(tickets.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4">No tickets found.</td></tr>';
            return;
        }

        tbody.innerHTML = tickets.reverse().map(ticket => {
            const assignedAgent = assignmentsMap[ticket.id];
            
            // Quick action buttons
            let actions = '';
            const currentAgentSelection = document.getElementById('agent-id-input')?.value || 'Agent';
            
            if (!assignedAgent) {
                actions = `<button class="btn-small btn-assign-dynamic" onclick="assignTicket(${ticket.id})">Assign to ${currentAgentSelection}</button>`;
            }

            const agentLabel = assignedAgent 
                ? `<div class="agent-working-badge">${assignedAgent}</div>` 
                : '<div class="agent-working-badge unassigned">Unassigned</div>';

            // Priority dropdown
            const currentPriority = ticket.priority || 'Low';
            const priorityDropdown = `
                <select class="priority-select ${getPriorityBadgeClass(currentPriority)}" onchange="updatePriority(${ticket.id}, this.value, this)">
                    <option value="Low" ${currentPriority === 'Low' ? 'selected' : ''}>🟢 Low</option>
                    <option value="Medium" ${currentPriority === 'Medium' ? 'selected' : ''}>🟠 Medium</option>
                    <option value="High" ${currentPriority === 'High' ? 'selected' : ''}>🔴 High</option>
                </select>`;

            // Status change dropdown (supports rollback)
            const statusDropdown = `
                <select class="status-select" onchange="changeStatus(${ticket.id}, this.value, this)">
                    <option value="Open" ${ticket.status === 'Open' ? 'selected' : ''}>🔵 Open</option>
                    <option value="In Progress" ${ticket.status === 'In Progress' ? 'selected' : ''}>🟡 In Progress</option>
                    <option value="Resolved" ${ticket.status === 'Resolved' ? 'selected' : ''}>🟢 Resolved</option>
                </select>`;

            return `
            <tr id="ticket-row-${ticket.id}">
                <td>#${ticket.id}</td>
                <td>
                    <div class="ticket-title-cell">
                        ${ticket.title}
                        ${agentLabel}
                    </div>
                </td>
                <td><span class="status-badge ${getStatusBadgeClass(ticket.status)}" id="status-badge-${ticket.id}">${ticket.status}</span></td>
                <td>${priorityDropdown}</td>
                <td>${statusDropdown}</td>
                <td class="actions-cell">
                    ${actions}
                    <button class="btn-comment" onclick="toggleComments(${ticket.id})" title="View / Add Comments">💬 Comment</button>
                </td>
            </tr>
            <tr id="comments-row-${ticket.id}" class="comments-row">
                <td colspan="6">
                    <div class="comments-panel">
                        <div class="comments-list" id="comments-list-${ticket.id}"><span class="comment-loading">Loading comments...</span></div>
                        <div class="add-comment-form">
                            <input type="text" id="comment-input-${ticket.id}" class="comment-input" placeholder="Write a comment...">
                            <button class="btn-post-comment" onclick="addComment(${ticket.id})">Post</button>
                        </div>
                    </div>
                </td>
            </tr>
        `}).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 alert error">Failed to load tickets.</td></tr>';
    }
}

async function assignTicket(ticketId) {
    const agentId = document.getElementById('agent-id-input').value;
    if(!agentId) return alert('Please enter an Agent ID');

    try {
        const res = await fetch(`${API_SUPPORT}/assign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticket_id: ticketId, agent_id: agentId })
        });
        if(res.ok) fetchAgentTickets();
        else alert('Failed to assign ticket.');
    } catch(e) {
        alert('Network error.');
    }
}

async function resolveTicket(ticketId) {
    try {
        const res = await fetch(`${API_SUPPORT}/resolve/${ticketId}`, { method: 'POST' });
        if(res.ok) fetchAgentTickets();
        else alert('Failed to resolve ticket.');
    } catch(e) {
        alert('Network error.');
    }
}

async function changeStatus(ticketId, newStatus, selectEl) {
    const oldValue = selectEl.dataset.prev || selectEl.value;
    selectEl.dataset.prev = newStatus;
    try {
        const res = await fetch(`${API_TICKETS}/${ticketId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if(res.ok) {
            // Update the status badge inline without full reload
            const badge = document.getElementById(`status-badge-${ticketId}`);
            if(badge) {
                badge.textContent = newStatus;
                badge.className = `status-badge ${getStatusBadgeClass(newStatus)}`;
            }
        } else {
            alert('Failed to update status.');
            selectEl.value = oldValue;
        }
    } catch(e) {
        alert('Network error.');
        selectEl.value = oldValue;
    }
}

function toggleComments(ticketId) {
    const row = document.getElementById(`comments-row-${ticketId}`);
    const isOpen = row.classList.contains('active');
    row.classList.toggle('active');
    if(!isOpen) fetchComments(ticketId);
}

async function fetchComments(ticketId) {
    const list = document.getElementById(`comments-list-${ticketId}`);
    try {
        const res = await fetch(`${API_TICKETS}/${ticketId}/comments`);
        const comments = await res.json();
        if(comments.length === 0) {
            list.innerHTML = '<span class="comment-empty">No comments yet. Be the first to add one!</span>';
        } else {
            list.innerHTML = comments.map(c => {
                const date = new Date(c.created_at).toLocaleString();
                return `
                <div class="comment-item">
                    <div class="comment-header">
                        <span class="comment-agent">👤 ${c.agent_id}</span>
                        <span class="comment-time">${date}</span>
                    </div>
                    <p class="comment-content">${c.content}</p>
                </div>`;
            }).join('');
        }
    } catch(e) {
        list.innerHTML = '<span class="comment-empty">Failed to load comments.</span>';
    }
}

async function addComment(ticketId) {
    const agentId = document.getElementById('agent-id-input').value || 'agent_007';
    const input = document.getElementById(`comment-input-${ticketId}`);
    const content = input.value.trim();
    if(!content) return;

    try {
        const res = await fetch(`${API_TICKETS}/${ticketId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ agent_id: agentId, content })
        });
        if(res.ok) {
            input.value = '';
            fetchComments(ticketId);
        } else {
            alert('Failed to post comment.');
        }
    } catch(e) {
        alert('Network error.');
    }
}

async function updatePriority(ticketId, priority, selectEl) {
    // Update the select's class to reflect new priority immediately
    selectEl.className = `priority-select priority-${priority.toLowerCase()}`;
    try {
        const res = await fetch(`${API_TICKETS}/${ticketId}/priority`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ priority })
        });
        if(!res.ok) {
            alert('Failed to update priority.');
            fetchAgentTickets(); // revert
        }
    } catch(e) {
        alert('Network error.');
        fetchAgentTickets();
    }
}

// --- Dashboard ---

async function fetchMetrics() {
    try {
        // Fetch tickets directly for rich dashboard data
        const res = await fetch(API_TICKETS);
        if(!res.ok) throw new Error('Failed to fetch');
        const tickets = await res.json();

        const open     = tickets.filter(t => t.status === 'Open').length;
        const progress = tickets.filter(t => t.status === 'In Progress').length;
        const resolved = tickets.filter(t => t.status === 'Resolved').length;
        const total    = tickets.length;

        // Update stat cards
        document.getElementById('stat-open').innerText     = open;
        document.getElementById('stat-progress').innerText = progress;
        document.getElementById('stat-resolved').innerText = resolved;
        document.getElementById('stat-total').innerText    = total;

        // Update distribution bar
        const pOpen     = total ? (open     / total * 100).toFixed(1) : 0;
        const pProgress = total ? (progress / total * 100).toFixed(1) : 0;
        const pResolved = total ? (resolved / total * 100).toFixed(1) : 0;

        const dOpen     = document.getElementById('dist-open');
        const dProgress = document.getElementById('dist-progress');
        const dResolved = document.getElementById('dist-resolved');

        dOpen.style.width     = `${pOpen}%`;
        dProgress.style.width = `${pProgress}%`;
        dResolved.style.width = `${pResolved}%`;
        dOpen.title     = `Open: ${open} (${pOpen}%)`;
        dProgress.title = `In Progress: ${progress} (${pProgress}%)`;
        dResolved.title = `Resolved: ${resolved} (${pResolved}%)`;

        // Populate recent tickets table (last 10)
        const tbody = document.getElementById('analytics-ticket-tbody');
        const recent = [...tickets].reverse().slice(0, 10);
        if(recent.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4">No tickets yet.</td></tr>';
        } else {
            tbody.innerHTML = recent.map(t => `
                <tr>
                    <td>#${t.id}</td>
                    <td>${t.title}</td>
                    <td><span class="priority-badge ${getPriorityBadgeClass(t.priority)}">${t.priority || 'Low'}</span></td>
                    <td><span class="status-badge ${getStatusBadgeClass(t.status)}">${t.status}</span></td>
                </tr>`).join('');
        }

    } catch (err) {
        document.getElementById('stat-open').innerText = 'Err';
    }
}

// Initial load
document.addEventListener('DOMContentLoaded', () => {
    fetchCustomerTickets();

    // Listen for agent selection changes to update button labels dynamically
    const agentSelect = document.getElementById('agent-id-input');
    if (agentSelect) {
        agentSelect.addEventListener('change', () => {
            const selectedName = agentSelect.value;
            document.querySelectorAll('.btn-assign-dynamic').forEach(btn => {
                btn.textContent = `Assign to ${selectedName}`;
            });
        });
    }
});

