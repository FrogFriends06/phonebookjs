let contacts = [];
let isEditing = false;

document.addEventListener('DOMContentLoaded', function() {
    loadContacts();
    
    document.getElementById('contactForm').addEventListener('submit', handleSubmit);
    document.getElementById('cancelBtn').addEventListener('click', cancelEdit);
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    
    document.getElementById('phone').addEventListener('input', function(e) {
        let numbers = e.target.value.replace(/[^\d]/g, '');
        if (numbers.length === 11 && numbers.startsWith('010')) {
            e.target.value = `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7)}`;
        } else {
            e.target.value = numbers;
        }
    });
});

async function loadContacts() {
    try {
        const response = await fetch('/api/contacts');
        contacts = await response.json();
        renderContacts(contacts);
    } catch (error) {
        showMessage('연락처를 불러오는데 실패했습니다.', 'danger');
    }
}

function renderContacts(contactList) {
    const container = document.getElementById('contactList');
    const countElement = document.getElementById('contactCount');
    
    countElement.textContent = contactList.length;
    
    if (contactList.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">등록된 연락처가 없습니다.</p>';
        return;
    }
    
    const html = contactList.map(contact => `
        <div class="contact-item">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <strong>${contact.name}</strong><br>
                    <span class="text-muted">${contact.phone}</span>
                </div>
                <div>
                    <button class="btn btn-warning btn-sm" onclick="editContact(${contact.id})">수정</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteContact(${contact.id})">삭제</button>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

async function handleSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    
    if (!name || !phone) {
        showMessage('이름과 전화번호를 모두 입력해주세요.', 'warning');
        return;
    }
    
    try {
        let response;
        
        if (isEditing) {
            const id = document.getElementById('contactId').value;
            response = await fetch(`/api/contacts/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, phone })
            });
        } else {
            response = await fetch('/api/contacts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, phone })
            });
        }
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(isEditing ? '연락처가 수정되었습니다.' : '연락처가 추가되었습니다.', 'success');
            resetForm();
            loadContacts();
        } else {
            showMessage(result.error, 'danger');
        }
    } catch (error) {
        showMessage('오류가 발생했습니다.', 'danger');
    }
}

function editContact(id) {
    const contact = contacts.find(c => c.id === id);
    if (!contact) return;
    
    document.getElementById('contactId').value = contact.id;
    document.getElementById('name').value = contact.name;
    document.getElementById('phone').value = contact.phone;
    document.getElementById('submitBtn').textContent = '수정';
    document.getElementById('cancelBtn').style.display = 'inline-block';
    isEditing = true;
}

async function deleteContact(id) {
    if (!confirm('정말로 삭제하시겠습니까?')) return;
    
    try {
        const response = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
        
        if (response.ok) {
            showMessage('연락처가 삭제되었습니다.', 'success');
            loadContacts();
        } else {
            const result = await response.json();
            showMessage(result.error, 'danger');
        }
    } catch (error) {
        showMessage('삭제 중 오류가 발생했습니다.', 'danger');
    }
}

function cancelEdit() {
    resetForm();
}

function resetForm() {
    document.getElementById('contactForm').reset();
    document.getElementById('contactId').value = '';
    document.getElementById('submitBtn').textContent = '추가';
    document.getElementById('cancelBtn').style.display = 'none';
    isEditing = false;
}

async function handleSearch(e) {
    const query = e.target.value.trim();
    
    if (!query) {
        renderContacts(contacts);
        return;
    }
    
    try {
        const response = await fetch(`/api/contacts/search?q=${query}`);
        const results = await response.json();
        renderContacts(results);
    } catch (error) {
        showMessage('검색 중 오류가 발생했습니다.', 'danger');
    }
}

function showMessage(text, type) {
    const messageEl = document.getElementById('message');
    messageEl.className = `alert alert-${type}`;
    messageEl.textContent = text;
    messageEl.style.display = 'block';
    
    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 3000);
}