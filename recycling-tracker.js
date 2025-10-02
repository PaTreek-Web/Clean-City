// Recycling Tracker functionality
class RecyclingTracker {
    constructor() {
        this.entries = JSON.parse(localStorage.getItem('recyclingEntries') || '[]');
        this.badges = JSON.parse(localStorage.getItem('badges') || '[]');
        this.currentEditId = null;
        this.chart = null;
        
        this.categoryIcons = {
            plastic: 'bi-cup-straw',
            organic: 'bi-tree-fill',
            ewaste: 'bi-laptop',
            paper: 'bi-file-earmark-text',
            glass: 'bi-cup'
        };

        this.categoryColors = {
            plastic: '#dc3545',
            organic: '#198754',
            ewaste: '#ffc107',
            paper: '#0dcaf0',
            glass: '#6c757d'
        };

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderEntries();
        this.updateStatistics();
        this.initChart();
        this.checkAchievements();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('recyclingForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addEntry();
        });

        // Edit form submission
        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateEntry();
        });

        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterEntries(e.target.value);
        });

        // Sort functionality
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.sortEntries(e.target.value);
        });
    }

    addEntry() {
        const category = document.getElementById('category').value;
        const quantity = parseInt(document.getElementById('quantity').value);
        const description = document.getElementById('description').value;

        const entry = {
            id: Date.now(),
            date: new Date().toISOString().split('T')[0],
            category,
            quantity,
            description,
            timestamp: Date.now()
        };

        this.entries.push(entry);
        this.saveEntries();
        this.renderEntries();
        this.updateStatistics();
        this.updateChart();
        this.checkAchievements();

        // Reset form
        document.getElementById('recyclingForm').reset();

        // Show success message
        this.showToast('Entry added successfully!', 'success');
    }

    editEntry(id) {
        const entry = this.entries.find(e => e.id === id);
        if (!entry) return;

        this.currentEditId = id;
        
        document.getElementById('editCategory').value = entry.category;
        document.getElementById('editQuantity').value = entry.quantity;
        document.getElementById('editDescription').value = entry.description;

        const modal = new bootstrap.Modal(document.getElementById('editModal'));
        modal.show();
    }

    updateEntry() {
        if (!this.currentEditId) return;

        const entryIndex = this.entries.findIndex(e => e.id === this.currentEditId);
        if (entryIndex === -1) return;

        this.entries[entryIndex].category = document.getElementById('editCategory').value;
        this.entries[entryIndex].quantity = parseInt(document.getElementById('editQuantity').value);
        this.entries[entryIndex].description = document.getElementById('editDescription').value;

        this.saveEntries();
        this.renderEntries();
        this.updateStatistics();
        this.updateChart();

        // Hide modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('editModal'));
        modal.hide();

        this.showToast('Entry updated successfully!', 'success');
    }

    deleteEntry(id) {
        if (confirm('Are you sure you want to delete this entry?')) {
            this.entries = this.entries.filter(e => e.id !== id);
            this.saveEntries();
            this.renderEntries();
            this.updateStatistics();
            this.updateChart();
            
            this.showToast('Entry deleted successfully!', 'success');
        }
    }

    renderEntries(entriesToRender = this.entries) {
        const tbody = document.getElementById('entriesTable');
        const emptyState = document.getElementById('emptyState');

        if (entriesToRender.length === 0) {
            emptyState.style.display = 'table-row';
            tbody.querySelectorAll('tr:not(#emptyState)').forEach(row => row.remove());
            return;
        }

        emptyState.style.display = 'none';
        
        // Clear existing entries except empty state
        tbody.querySelectorAll('tr:not(#emptyState)').forEach(row => row.remove());

        entriesToRender.forEach(entry => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${entry.date}</td>
                <td>
                    <span class="badge bg-secondary">
                        <i class="${this.categoryIcons[entry.category]} me-1"></i>
                        ${entry.category.charAt(0).toUpperCase() + entry.category.slice(1)}
                    </span>
                </td>
                <td><span class="fw-bold">${entry.quantity}</span></td>
                <td>${entry.description || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="tracker.editEntry(${entry.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="tracker.deleteEntry(${entry.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    filterEntries(searchTerm) {
        const filtered = this.entries.filter(entry => 
            entry.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
            entry.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            entry.date.includes(searchTerm)
        );
        this.renderEntries(filtered);
    }

    sortEntries(sortBy) {
        let sorted = [...this.entries];
        
        switch(sortBy) {
            case 'date':
                sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
                break;
            case 'category':
                sorted.sort((a, b) => a.category.localeCompare(b.category));
                break;
            case 'quantity':
                sorted.sort((a, b) => b.quantity - a.quantity);
                break;
        }
        
        this.renderEntries(sorted);
    }

    updateStatistics() {
        const totalItems = this.entries.reduce((sum, entry) => sum + entry.quantity, 0);
        const uniqueDates = [...new Set(this.entries.map(entry => entry.date))].length;
        const totalBadges = this.badges.length;

        document.getElementById('totalItems').textContent = totalItems;
        document.getElementById('daysActive').textContent = uniqueDates;
        document.getElementById('totalBadges').textContent = totalBadges;
    }

    initChart() {
        const ctx = document.getElementById('recyclingChart').getContext('2d');
        
        this.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.label}: ${context.parsed} items`;
                            }
                        }
                    }
                }
            }
        });

        this.updateChart();
    }

    updateChart() {
        if (!this.chart) return;

        const categoryTotals = {};
        this.entries.forEach(entry => {
            categoryTotals[entry.category] = (categoryTotals[entry.category] || 0) + entry.quantity;
        });

        const categories = Object.keys(categoryTotals);
        const values = Object.values(categoryTotals);
        const colors = categories.map(cat => this.categoryColors[cat]);

        this.chart.data.labels = categories.map(cat => 
            cat.charAt(0).toUpperCase() + cat.slice(1)
        );
        this.chart.data.datasets[0].data = values;
        this.chart.data.datasets[0].backgroundColor = colors;
        
        this.chart.update();
    }

    checkAchievements() {
        const categoryTotals = {};
        this.entries.forEach(entry => {
            categoryTotals[entry.category] = (categoryTotals[entry.category] || 0) + entry.quantity;
        });

        Object.keys(categoryTotals).forEach(category => {
            if (categoryTotals[category] >= 10) {
                const badgeId = `${category}_recycler`;
                if (!this.badges.includes(badgeId)) {
                    this.badges.push(badgeId);
                    this.saveAchievements();
                    this.showAchievementToast(category);
                }
            }
        });

        this.updateStatistics();
    }

    showAchievementToast(category) {
        const toastContainer = document.getElementById('achievementToast');
        const toastId = `toast_${Date.now()}`;
        
        const toast = document.createElement('div');
        toast.id = toastId;
        toast.className = 'toast toast-achievement';
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="toast-header">
                <i class="bi bi-award-fill text-warning me-2"></i>
                <strong class="me-auto">Achievement Unlocked!</strong>
                <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                <strong>🎉 ${category.charAt(0).toUpperCase() + category.slice(1)} Recycler Badge!</strong><br>
                You've recycled 10+ items in this category!
            </div>
        `;
        
        toastContainer.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast, { delay: 5000 });
        bsToast.show();
        
        // Remove toast element after it's hidden
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }

    showToast(message, type = 'success') {
        const toastContainer = document.getElementById('achievementToast');
        const toastId = `toast_${Date.now()}`;
        
        const toast = document.createElement('div');
        toast.id = toastId;
        toast.className = `toast toast-${type}`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="toast-header">
                <i class="bi bi-check-circle-fill text-${type} me-2"></i>
                <strong class="me-auto">Success</strong>
                <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">${message}</div>
        `;
        
        toastContainer.appendChild(toast);
        
        const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
        bsToast.show();
        
        toast.addEventListener('hidden.bs.toast', () => {
            toast.remove();
        });
    }

    saveEntries() {
        localStorage.setItem('recyclingEntries', JSON.stringify(this.entries));
    }

    saveAchievements() {
        localStorage.setItem('badges', JSON.stringify(this.badges));
    }
}

// Global instance for onclick handlers
let tracker;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    tracker = new RecyclingTracker();
});