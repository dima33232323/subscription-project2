const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const nodemailer = require('nodemailer'); // НОВЕ: Бібліотека для відправки листів

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '1234', 
  database: 'subscriptions_db'
});

db.connect(err => {
  if (err) console.error('❌ Помилка підключення:', err.message);
  else {
    console.log('✅ MySQL підключено');
    initializeDB();
  }
});

function initializeDB() {
  db.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    role VARCHAR(50) DEFAULT 'user',
    wallet DECIMAL(10,2) DEFAULT 3000
  )`, () => {
    db.query(`SHOW COLUMNS FROM users LIKE 'wallet'`, (err, res) => {
      if (res && res.length === 0) {
        db.query(`ALTER TABLE users ADD COLUMN wallet DECIMAL(10,2) DEFAULT 3000`, () => insertAdmin());
      } else { insertAdmin(); }
    });
  });

  function insertAdmin() {
    db.query("INSERT IGNORE INTO users (username, password, role, wallet) VALUES ('Kroccus', '1234', 'admin', 5000)");
  }

  db.query(`CREATE TABLE IF NOT EXISTS subscription_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL, amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) NOT NULL, category VARCHAR(100) NOT NULL, 
    link TEXT, billing_cycle VARCHAR(20) DEFAULT 'month'
  )`);

  db.query(`CREATE TABLE IF NOT EXISTS subscriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    name VARCHAR(255) NOT NULL, amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) NOT NULL, category VARCHAR(100) NOT NULL,
    next_billing_date DATE NOT NULL, link TEXT, billing_cycle VARCHAR(20) DEFAULT 'month',
    status VARCHAR(20) DEFAULT 'active'
  )`);

  db.query(`CREATE TABLE IF NOT EXISTS savings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    amount_saved DECIMAL(10,2) NOT NULL,
    date_saved TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.query(`CREATE TABLE IF NOT EXISTS payment_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL DEFAULT 1,
    name VARCHAR(255) NOT NULL, amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) NOT NULL, payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  db.query(`CREATE TABLE IF NOT EXISTS price_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    sub_name VARCHAR(255) NOT NULL,
    old_amount DECIMAL(10,2) NOT NULL,
    new_amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    change_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);

  const fix = (t, col, def) => {
    db.query(`SHOW COLUMNS FROM ${t} LIKE '${col}'`, (err, res) => {
      if (res && res.length === 0) db.query(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
    });
  };
  
  fix('subscriptions', 'user_id', 'INT NOT NULL DEFAULT 1');
  fix('subscriptions', 'billing_cycle', "VARCHAR(20) DEFAULT 'month'");
  fix('subscriptions', 'link', "TEXT");
  fix('subscriptions', 'status', "VARCHAR(20) DEFAULT 'active'");
  fix('subscription_templates', 'billing_cycle', "VARCHAR(20) DEFAULT 'month'");
  fix('subscription_templates', 'link', "TEXT");
  fix('savings', 'user_id', 'INT NOT NULL DEFAULT 1');
  fix('payment_history', 'user_id', 'INT NOT NULL DEFAULT 1');
  fix('users', 'email', 'VARCHAR(255)'); // Поле для email
}

app.post('/api/register', (req, res) => {
  const { username, password, email } = req.body;
  if(!username || !password) return res.status(400).json({message: 'Порожні дані'});
  db.query('INSERT INTO users (username, password, email, role, wallet) VALUES (?, ?, ?, "user", 3000)', [username, password, email || null], (err) => {
    if (err) return res.status(400).json({ message: 'Логін вже зайнятий' });
    res.json({ success: true });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.query('SELECT id, username, role, wallet FROM users WHERE username = ? AND password = ?', [username, password], (err, results) => {
    if (err || results.length === 0) return res.status(401).json({ message: 'Невірний логін або пароль' });
    res.json({ success: true, user: results[0] });
  });
});

app.put('/api/wallet', (req, res) => {
  const { userId, wallet } = req.body;
  db.query('UPDATE users SET wallet = ? WHERE id = ?', [wallet, userId], () => res.json({success: true}));
});

app.get('/api/templates', (req, res) => {
  db.query('SELECT * FROM subscription_templates', (err, results) => res.json(results || []));
});

app.post('/api/templates', (req, res) => {
  const { name, amount, currency, category, link, billing_cycle } = req.body;
  db.query('INSERT INTO subscription_templates (name, amount, currency, category, link, billing_cycle) VALUES (?,?,?,?,?,?)', 
  [name, amount, currency, category, link || '', billing_cycle || 'month'], () => res.json({success: true}));
});

app.delete('/api/templates/:id', (req, res) => {
  db.query('DELETE FROM subscription_templates WHERE id = ?', [req.params.id], () => res.json({success: true}));
});

app.put('/api/templates/:id', (req, res) => {
  const { name, amount, currency, category, link, billing_cycle } = req.body;
  db.query('UPDATE subscription_templates SET name=?, amount=?, currency=?, category=?, link=?, billing_cycle=? WHERE id=?', 
  [name, amount, currency, category, link || '', billing_cycle, req.params.id], () => res.json({success: true}));
});

app.get('/api/subscriptions', (req, res) => {
  db.query('SELECT * FROM subscriptions WHERE user_id = ?', [req.query.userId], (err, results) => res.json(results || []));
});

app.post('/api/subscriptions', (req, res) => {
  const { userId, name, amount, currency, category, next_billing_date, link, billing_cycle } = req.body;
  db.query('INSERT INTO subscriptions (user_id, name, amount, currency, category, next_billing_date, link, billing_cycle) VALUES (?,?,?,?,?,?,?,?)', 
  [userId, name, amount, currency, category, next_billing_date, link || '', billing_cycle || 'month'], () => res.json({success: true}));
});

app.put('/api/user-subscriptions/:id', (req, res) => {
  const { name, amount, currency, category, next_billing_date, link, billing_cycle, userId } = req.body;
  const subId = req.params.id;
  db.query('SELECT amount FROM subscriptions WHERE id = ? AND user_id = ?', [subId, userId], (err, results) => {
    if (results && results.length > 0) {
      const oldAmount = results[0].amount;
      if (parseFloat(oldAmount) !== parseFloat(amount)) {
        db.query('INSERT INTO price_history (user_id, sub_name, old_amount, new_amount, currency) VALUES (?,?,?,?,?)', 
        [userId, name, oldAmount, amount, currency]);
      }
    }
    db.query('UPDATE subscriptions SET name=?, amount=?, currency=?, category=?, next_billing_date=?, link=?, billing_cycle=? WHERE id=? AND user_id=?', 
    [name, amount, currency, category, next_billing_date, link || '', billing_cycle, subId, userId], () => res.json({success: true}));
  });
});

app.put('/api/subscriptions/:id/toggle', (req, res) => {
  const { status, userId } = req.body;
  db.query('UPDATE subscriptions SET status=? WHERE id=? AND user_id=?', [status, req.params.id, userId], () => res.json({success: true}));
});

app.put('/api/subscriptions/:id/pay', (req, res) => {
  const { billing_cycle, userId, name, amount, currency } = req.body;
  const interval = billing_cycle === 'year' ? '1 YEAR' : '1 MONTH';
  db.query(`UPDATE subscriptions SET next_billing_date = DATE_ADD(next_billing_date, INTERVAL ${interval}) WHERE id = ? AND user_id = ?`, [req.params.id, userId], () => {
    db.query('INSERT INTO payment_history (user_id, name, amount, currency) VALUES (?,?,?,?)', [userId, name, amount, currency]);
    res.json({success: true});
  });
});

app.delete('/api/subscriptions/:id', (req, res) => {
  const { amount_uah, userId } = req.query;
  db.query('DELETE FROM subscriptions WHERE id = ? AND user_id = ?', [req.params.id, userId], () => {
    if (amount_uah > 0) db.query('INSERT INTO savings (user_id, amount_saved) VALUES (?, ?)', [userId, amount_uah]);
    res.json({success: true});
  });
});

app.get('/api/savings', (req, res) => {
  db.query('SELECT SUM(amount_saved) as total FROM savings WHERE user_id = ?', [req.query.userId], (err, results) => res.json({ total: results[0]?.total || 0 }));
});

app.get('/api/history', (req, res) => {
  db.query('SELECT * FROM payment_history WHERE user_id = ? ORDER BY payment_date DESC LIMIT 50', [req.query.userId], (err, results) => res.json(results || []));
});

app.delete('/api/history/clear', (req, res) => {
  db.query('DELETE FROM payment_history WHERE user_id = ?', [req.query.userId], () => res.json({success: true}));
});

app.get('/api/price-history', (req, res) => {
  db.query('SELECT * FROM price_history WHERE user_id = ? ORDER BY change_date DESC', [req.query.userId], (err, results) => res.json(results || []));
});

const checkSubscriptionsAndSendEmails = () => {
  db.query(`
    SELECT s.*, u.email, u.username 
    FROM subscriptions s
    JOIN users u ON s.user_id = u.id
    WHERE s.status = 'active' AND u.email IS NOT NULL AND u.email != ''
  `, (err, results) => {
    if (err) return console.error('Помилка читання для email:', err);
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    results.forEach(sub => {
      const nextDate = new Date(sub.next_billing_date);
      nextDate.setHours(0,0,0,0);
      const diffDays = Math.round((nextDate - today) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 7 || diffDays === 3 || diffDays === 1) {
        let periodText = diffDays === 7 ? 'тиждень' : diffDays === 3 ? '3 дні' : '1 день';
        
        const mailOptions = {
          from: '"SubManager Pro" <noreply@submanager.pro>',
          to: sub.email,
          subject: `Увага! Оплата підписки ${sub.name} за ${periodText}`,
          text: `Привіт, ${sub.username}!\n\nНагадуємо, що через ${periodText} (${nextDate.toLocaleDateString()}) відбудеться автоматичне списання коштів за підписку "${sub.name}".\n\nСума до списання: ${sub.amount} ${sub.currency}.\n\nБудь ласка, перевір наявність коштів на картці.\n\nЗ повагою,\nТвій фінансовий помічник SubManager Pro.`
        };
        
        transporter.sendMail(mailOptions, (error, info) => {
          if (error) console.log('❌ Помилка відправки листа для', sub.username, error);
          else console.log('📧 Лист успішно відправлено для', sub.username, 'на', sub.email);
        });
      }
    });
  });
};

// Запускаємо перевірку раз на добу (кожні 24 години)
setInterval(checkSubscriptionsAndSendEmails, 86400000);
// Запускаємо перевірку відразу при старті сервера для тесту
setTimeout(checkSubscriptionsAndSendEmails, 3000);

app.listen(5000, () => console.log('🚀 Сервер на порту 5000'));