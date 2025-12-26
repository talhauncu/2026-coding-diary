// Data Management
class DiaryData {
    constructor() {
        this.data = this.loadData();
    }

    loadData() {
        const saved = localStorage.getItem('codingDiary2026');
        return saved ? JSON.parse(saved) : {};
    }

    saveData() {
        localStorage.setItem('codingDiary2026', JSON.stringify(this.data));
    }

    getEntry(dateKey) {
        return this.data[dateKey] || null;
    }

    setEntry(dateKey, status, note = '') {
        this.data[dateKey] = { status, note, timestamp: Date.now() };
        this.saveData();
    }

    deleteEntry(dateKey) {
        delete this.data[dateKey];
        this.saveData();
    }

    getMonthEntries(year, month) {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const entries = [];
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            entries.push({
                day,
                dateKey,
                entry: this.getEntry(dateKey)
            });
        }
        
        return entries;
    }

    calculateStreak(dateKey) {
        const date = new Date(dateKey);
        let streak = 0;
        let currentDate = new Date(date);
        
        // Count backwards from current date
        while (true) {
            const key = currentDate.toISOString().split('T')[0];
            const entry = this.getEntry(key);
            
            if (entry && entry.status === 'worked') {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else {
                break;
            }
        }
        
        return streak;
    }

    getMonthStats(year, month) {
        const entries = this.getMonthEntries(year, month);
        const worked = entries.filter(e => e.entry && e.entry.status === 'worked').length;
        const notWorked = entries.filter(e => e.entry && e.entry.status === 'not-worked').length;
        const total = entries.length;
        const filled = worked + notWorked;
        
        // Calculate longest streak in month
        let longestStreak = 0;
        let currentStreak = 0;
        
        entries.forEach(e => {
            if (e.entry && e.entry.status === 'worked') {
                currentStreak++;
                longestStreak = Math.max(longestStreak, currentStreak);
            } else {
                currentStreak = 0;
            }
        });
        
        return {
            worked,
            notWorked,
            total,
            filled,
            longestStreak,
            isComplete: filled === total
        };
    }
}

// App State
class CodingDiary {
    constructor() {
        this.data = new DiaryData();
        this.currentMonth = null;
        this.currentDateKey = null;
        this.selectedStatus = null;
        
        this.initializeElements();
        this.attachEventListeners();
        this.renderMonthGrid();
    }

    initializeElements() {
        this.monthGrid = document.getElementById('monthGrid');
        this.monthDetail = document.getElementById('monthDetail');
        this.dayModal = document.getElementById('dayModal');
        this.monthTitle = document.getElementById('monthTitle');
        this.daysGrid = document.getElementById('daysGrid');
        this.dayDate = document.getElementById('dayDate');
        this.noteSection = document.getElementById('noteSection');
        this.noteLabel = document.getElementById('noteLabel');
        this.noteInput = document.getElementById('noteInput');
        this.monthSummary = document.getElementById('monthSummary');
    }

    attachEventListeners() {
        // Month cards
        document.querySelectorAll('.month-card').forEach(card => {
            card.addEventListener('click', () => {
                const month = parseInt(card.dataset.month);
                this.showMonthDetail(month);
            });
        });

        // Back button
        document.getElementById('backToMonths').addEventListener('click', () => {
            this.showMonthGrid();
        });

        // Modal close
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        // Status buttons
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.selectStatus(btn.dataset.status);
            });
        });

        // Save button
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveEntry();
        });

        // Delete button
        document.getElementById('deleteBtn').addEventListener('click', () => {
            this.deleteEntry();
        });

        // Go to today button
        document.getElementById('goToTodayBtn').addEventListener('click', () => {
            this.goToToday();
        });

        // Export button
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        // Import button
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        // Import file handler
        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });

        // Click outside modal to close
        this.dayModal.addEventListener('click', (e) => {
            if (e.target === this.dayModal) {
                this.closeModal();
            }
        });
    }

    renderMonthGrid() {
        const months = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
        
        document.querySelectorAll('.month-card').forEach((card, index) => {
            const preview = card.querySelector('.month-preview');
            preview.innerHTML = '';
            
            const entries = this.data.getMonthEntries(2026, index);
            const maxDots = 12;
            
            entries.slice(0, maxDots).forEach(e => {
                const dot = document.createElement('div');
                dot.className = 'preview-dot';
                if (e.entry) {
                    dot.classList.add(e.entry.status);
                }
                preview.appendChild(dot);
            });
        });
    }

    showMonthDetail(month) {
        this.currentMonth = month;
        const months = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
        
        this.monthTitle.textContent = `${months[month]} 2026`;
        this.monthGrid.classList.add('hidden');
        this.monthDetail.classList.remove('hidden');
        
        this.renderDaysGrid(month);
        this.renderMonthSummary(month);
    }

    renderDaysGrid(month) {
        const entries = this.data.getMonthEntries(2026, month);
        const today = new Date().toISOString().split('T')[0];
        
        this.daysGrid.innerHTML = '';
        
        entries.forEach(e => {
            const dayCard = document.createElement('div');
            dayCard.className = 'day-card';
            
            if (e.entry) {
                dayCard.classList.add(e.entry.status);
            }
            
            if (e.dateKey === today) {
                dayCard.classList.add('today');
            }
            
            const dayNumber = document.createElement('div');
            dayNumber.className = 'day-number';
            dayNumber.textContent = e.day;
            
            const dayStatus = document.createElement('div');
            dayStatus.className = 'day-status';
            if (e.entry) {
                dayStatus.textContent = e.entry.status === 'worked' ? 'Worked' : 'Did Not Work';
            }
            
            dayCard.appendChild(dayNumber);
            dayCard.appendChild(dayStatus);
            
            // Add streak indicator if worked
            if (e.entry && e.entry.status === 'worked') {
                const streak = this.data.calculateStreak(e.dateKey);
                if (streak > 1) {
                    const streakIndicator = document.createElement('div');
                    streakIndicator.className = 'streak-indicator';
                    streakIndicator.textContent = `🔥 ${streak}`;
                    dayCard.appendChild(streakIndicator);
                }
            }
            
            dayCard.addEventListener('click', () => {
                this.openDayModal(e.dateKey);
            });
            
            this.daysGrid.appendChild(dayCard);
        });
    }

    renderMonthSummary(month) {
        const stats = this.data.getMonthStats(2026, month);
        
        if (stats.filled > 0) {
            this.monthSummary.classList.add('visible');
            this.monthSummary.innerHTML = `
                <div class="summary-stats">
                    <div class="stat-item">
                        <span class="stat-label">Worked:</span>
                        <span class="stat-value" style="color: #22C55E;">${stats.worked} days</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Did Not Work:</span>
                        <span class="stat-value" style="color: #EF4444;">${stats.notWorked} days</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Longest Streak:</span>
                        <span class="stat-value">🔥 ${stats.longestStreak}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Filled:</span>
                        <span class="stat-value">${stats.filled}/${stats.total}</span>
                    </div>
                </div>
                ${stats.isComplete ? '<p style="margin-top: 1rem; color: #22C55E; font-weight: 500;">✓ Month Complete!</p>' : ''}
            `;
        } else {
            this.monthSummary.classList.remove('visible');
        }
    }

    showMonthGrid() {
        this.monthDetail.classList.add('hidden');
        this.monthGrid.classList.remove('hidden');
        this.renderMonthGrid();
    }

    openDayModal(dateKey) {
        this.currentDateKey = dateKey;
        const entry = this.data.getEntry(dateKey);
        
        // Format date
        const date = new Date(dateKey);
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        this.dayDate.textContent = date.toLocaleDateString('en-US', options);
        
        // Reset state
        this.selectedStatus = entry ? entry.status : null;
        this.noteInput.value = entry ? entry.note : '';
        
        // Update button states
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.classList.remove('active');
            if (entry && btn.dataset.status === entry.status) {
                btn.classList.add('active');
            }
        });
        
        // Show/hide note section
        if (this.selectedStatus) {
            this.showNoteSection(this.selectedStatus);
        } else {
            this.noteSection.classList.add('hidden');
        }
        
        this.dayModal.classList.remove('hidden');
    }

    closeModal() {
        this.dayModal.classList.add('hidden');
        this.selectedStatus = null;
    }

    selectStatus(status) {
        this.selectedStatus = status;
        
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.status === status) {
                btn.classList.add('active');
            }
        });
        
        this.showNoteSection(status);
    }

    showNoteSection(status) {
        this.noteSection.classList.remove('hidden');
        
        if (status === 'worked') {
            this.noteLabel.textContent = 'What did you work on?';
        } else {
            this.noteLabel.textContent = "Why didn't you work?";
        }
    }

    saveEntry() {
        if (!this.selectedStatus) {
            alert('Please select a status first.');
            return;
        }
        
        const note = this.noteInput.value.trim();
        this.data.setEntry(this.currentDateKey, this.selectedStatus, note);
        
        this.closeModal();
        this.renderDaysGrid(this.currentMonth);
        this.renderMonthSummary(this.currentMonth);
        this.renderMonthGrid();
    }

    deleteEntry() {
        if (confirm('Are you sure you want to delete this entry?')) {
            this.data.deleteEntry(this.currentDateKey);
            this.closeModal();
            this.renderDaysGrid(this.currentMonth);
            this.renderMonthSummary(this.currentMonth);
            this.renderMonthGrid();
        }
    }

    goToToday() {
        const today = new Date();
        const month = today.getMonth();
        const dateKey = today.toISOString().split('T')[0];
        
        this.showMonthDetail(month);
        
        // Scroll to today's card
        setTimeout(() => {
            const todayCard = document.querySelector('.day-card.today');
            if (todayCard) {
                todayCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }

    exportData() {
        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            data: this.data.data
        };

        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `coding-diary-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        // Show success message
        this.showNotification('Data exported successfully!', 'success');
    }

    importData(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                
                // Validate import data
                if (!imported.data || typeof imported.data !== 'object') {
                    throw new Error('Invalid data format');
                }

                // Confirm before overwriting
                const entryCount = Object.keys(imported.data).length;
                const currentCount = Object.keys(this.data.data).length;
                
                const confirmMsg = `Import ${entryCount} entries?\n\n` +
                    `Current data: ${currentCount} entries\n` +
                    `This will ${currentCount > 0 ? 'MERGE with' : 'replace'} your existing data.\n\n` +
                    `Backup date: ${imported.exportDate ? new Date(imported.exportDate).toLocaleString() : 'Unknown'}`;
                
                if (confirm(confirmMsg)) {
                    // Merge data (imported data takes priority)
                    this.data.data = { ...this.data.data, ...imported.data };
                    this.data.saveData();
                    
                    // Refresh views
                    if (this.currentMonth !== null) {
                        this.renderDaysGrid(this.currentMonth);
                        this.renderMonthSummary(this.currentMonth);
                    }
                    this.renderMonthGrid();
                    
                    this.showNotification(`Successfully imported ${entryCount} entries!`, 'success');
                }
            } catch (error) {
                this.showNotification('Import failed: Invalid file format', 'error');
                console.error('Import error:', error);
            }
            
            // Reset file input
            document.getElementById('importFile').value = '';
        };
        
        reader.readAsText(file);
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    new CodingDiary();
});
