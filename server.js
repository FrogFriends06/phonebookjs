const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = 'data.json';

app.use(express.json());
app.use(express.static('public'));

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]');
}

function readData() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.get('/api/contacts', (req, res) => {
  const contacts = readData();
  res.json(contacts);
});

app.get('/api/contacts/search', (req, res) => {
  const { q } = req.query;
  const contacts = readData();
  const filtered = contacts.filter(contact => 
    contact.name.includes(q) || contact.phone.includes(q)
  );
  res.json(filtered);
});

function normalizePhone(phone) {
  const numbers = phone.replace(/[^\d]/g, '');
  if (numbers.length === 11 && numbers.startsWith('010')) {
    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7)}`;
  }
  return phone;
}

app.post('/api/contacts', (req, res) => {
  const { name, phone } = req.body;
  const contacts = readData();
  
  const normalizedPhone = normalizePhone(phone);
  const duplicate = contacts.find(contact => contact.phone === normalizedPhone);
  if (duplicate) {
    return res.status(400).json({ error: '이미 등록된 전화번호입니다' });
  }

  const newContact = {
    id: Date.now(),
    name: name,
    phone: normalizedPhone
  };
  
  contacts.push(newContact);
  writeData(contacts);
  res.json(newContact);
});

app.put('/api/contacts/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, phone } = req.body;
  const contacts = readData();
  
  const index = contacts.findIndex(contact => contact.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '연락처를 찾을 수 없습니다' });
  }

  const normalizedPhone = normalizePhone(phone);
  const duplicate = contacts.find(contact => 
    contact.phone === normalizedPhone && contact.id !== id
  );
  if (duplicate) {
    return res.status(400).json({ error: '이미 등록된 전화번호입니다' });
  }

  contacts[index] = { id, name, phone: normalizedPhone };
  writeData(contacts);
  res.json(contacts[index]);
});

app.delete('/api/contacts/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const contacts = readData();
  
  const index = contacts.findIndex(contact => contact.id === id);
  if (index === -1) {
    return res.status(404).json({ error: '연락처를 찾을 수 없습니다' });
  }

  const deleted = contacts.splice(index, 1)[0];
  writeData(contacts);
  res.json(deleted);
});

app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT}에서 실행중입니다`);
});