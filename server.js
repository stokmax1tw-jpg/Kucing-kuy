require('dotenv').config();
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const TelegramBot = require('node-telegram-bot-api');

const PORT = process.env.PORT || 3000;
const PUBLIC_URL = process.env.PUBLIC_URL || `http://localhost:${PORT}`;
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const ADMIN_ID = process.env.ADMIN_ID ? String(process.env.ADMIN_ID) : '';

const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
const VIDEOS_FILE = path.join(DATA_DIR, 'videos.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const VISITORS_FILE = path.join(DATA_DIR, 'visitors.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const CATEGORIES = ['Douyin', 'Lokal', 'Cosplayer', 'Asia'];

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    const raw = fs.readFileSync(file, 'utf8');
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function getVideos() { return readJson(VIDEOS_FILE, []); }
function saveVideos(v) { writeJson(VIDEOS_FILE, v); }
function getUsers() { return readJson(USERS_FILE, []); }
function saveUsers(u) { writeJson(USERS_FILE, u); }
function getVisitors() { return readJson(VISITORS_FILE, { total: 0, ips: [], log: [] }); }
function saveVisitors(v) { writeJson(VISITORS_FILE, v); }

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  if (req.path === '/' || req.path.startsWith('/api/videos')) {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const v = getVisitors();
    v.total = (v.total || 0) + 1;
    if (!v.ips.includes(ip)) v.ips.push(ip);
    v.log = v.log || [];
    v.log.push({ ip, time: Date.now(), path: req.path });
    if (v.log.length > 500) v.log = v.log.slice(-500);
    saveVisitors(v);
  }
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/videos', (req, res) => {
  const cat = req.query.category;
  let videos = getVideos();
  if (cat && cat !== 'Semua') {
    videos = videos.filter(v => v.category === cat);
  }
  videos.sort((a, b) => b.uploadedAt - a.uploadedAt);
  res.json({ videos, categories: CATEGORIES });
});

app.get('/api/stats', (req, res) => {
  const visitors = getVisitors();
  const videos = getVideos();
  res.json({
    totalVisits: visitors.total || 0,
    uniqueVisitors: (visitors.ips || []).length,
    totalVideos: videos.length
  });
});

app.get('/download/:filename', (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filePath)) return res.status(404).send('File tidak ditemukan');
  res.download(filePath);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Kucing Web] Server berjalan di ${PUBLIC_URL}`);
});

if (!TOKEN) {
  console.log('[Kucing Web] TELEGRAM_BOT_TOKEN belum di-set. Bot Telegram tidak aktif.');
  console.log('[Kucing Web] Edit file .env dan masukkan token bot Anda lalu restart.');
} else {
  startBot();
}

function startBot() {
  const bot = new TelegramBot(TOKEN, { polling: true });
  const session = {};

  function registerUser(msg) {
    const users = getUsers();
    const userId = String(msg.from.id);
    let u = users.find(x => x.id === userId);
    if (!u) {
      u = {
        id: userId,
        username: msg.from.username || '',
        firstName: msg.from.first_name || '',
        lastName: msg.from.last_name || '',
        joinedAt: Date.now(),
        uploads: 0
      };
      users.push(u);
    } else {
      u.username = msg.from.username || u.username;
      u.firstName = msg.from.first_name || u.firstName;
      u.lastName = msg.from.last_name || u.lastName;
    }
    saveUsers(users);
    return u;
  }

  function categoryKeyboard() {
    return {
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Douyin', callback_data: 'cat_Douyin' }, { text: 'Lokal', callback_data: 'cat_Lokal' }],
          [{ text: 'Cosplayer', callback_data: 'cat_Cosplayer' }, { text: 'Asia', callback_data: 'cat_Asia' }],
          [{ text: 'Batal', callback_data: 'cat_cancel' }]
        ]
      }
    };
  }

  bot.onText(/^\/start$/, (msg) => {
    registerUser(msg);
    const text =
      'Selamat datang di Kucing Web Bot.\n\n' +
      'Perintah yang tersedia:\n' +
      '/upload  - Upload video baru\n' +
      '/list    - Lihat video yang sudah Anda upload\n' +
      '/stats   - Statistik website\n' +
      '/users   - (Admin) Cek pengguna web\n' +
      '/help    - Bantuan';
    bot.sendMessage(msg.chat.id, text);
  });

  bot.onText(/^\/help$/, (msg) => {
    bot.sendMessage(msg.chat.id,
      'Cara upload:\n' +
      '1. Kirim perintah /upload\n' +
      '2. Pilih kategori (Douyin / Lokal / Cosplayer / Asia)\n' +
      '3. Kirim file video Anda\n' +
      '4. Selesai, video langsung tampil di website.');
  });

  bot.onText(/^\/upload$/, (msg) => {
    registerUser(msg);
    session[msg.chat.id] = { step: 'choose_category' };
    bot.sendMessage(msg.chat.id, 'Pilih kategori video:', categoryKeyboard());
  });

  bot.onText(/^\/list$/, (msg) => {
    const userId = String(msg.from.id);
    const mine = getVideos().filter(v => v.uploaderId === userId);
    if (mine.length === 0) return bot.sendMessage(msg.chat.id, 'Anda belum upload video.');
    const lines = mine.slice(0, 20).map((v, i) =>
      `${i + 1}. [${v.category}] ${v.title}\n   ${PUBLIC_URL}/uploads/${v.filename}`
    );
    bot.sendMessage(msg.chat.id, 'Video Anda:\n\n' + lines.join('\n\n'));
  });

  bot.onText(/^\/stats$/, (msg) => {
    const visitors = getVisitors();
    const videos = getVideos();
    const users = getUsers();
    bot.sendMessage(msg.chat.id,
      'Statistik Kucing Web:\n\n' +
      `Total kunjungan : ${visitors.total || 0}\n` +
      `Pengunjung unik : ${(visitors.ips || []).length}\n` +
      `Total video     : ${videos.length}\n` +
      `Total uploader  : ${users.length}`);
  });

  bot.onText(/^\/users$/, (msg) => {
    const userId = String(msg.from.id);
    if (ADMIN_ID && userId !== ADMIN_ID) {
      return bot.sendMessage(msg.chat.id, 'Perintah ini hanya untuk admin.');
    }
    const users = getUsers();
    const visitors = getVisitors();
    if (users.length === 0 && (!visitors.log || visitors.log.length === 0)) {
      return bot.sendMessage(msg.chat.id, 'Belum ada pengguna.');
    }
    let text = 'Daftar Uploader (' + users.length + '):\n\n';
    users.slice(0, 30).forEach((u, i) => {
      const name = u.username ? '@' + u.username : (u.firstName + ' ' + u.lastName).trim();
      text += `${i + 1}. ${name || u.id} - upload: ${u.uploads}\n`;
    });
    text += `\nTotal kunjungan website : ${visitors.total || 0}`;
    text += `\nPengunjung unik (IP)    : ${(visitors.ips || []).length}`;
    if (visitors.log && visitors.log.length > 0) {
      text += '\n\n5 kunjungan terakhir:\n';
      visitors.log.slice(-5).reverse().forEach((l, i) => {
        const t = new Date(l.time).toLocaleString('id-ID');
        text += `${i + 1}. ${l.ip} - ${t}\n`;
      });
    }
    bot.sendMessage(msg.chat.id, text);
  });

  bot.on('callback_query', (q) => {
    const chatId = q.message.chat.id;
    const data = q.data || '';
    if (data.startsWith('cat_')) {
      const cat = data.replace('cat_', '');
      if (cat === 'cancel') {
        delete session[chatId];
        bot.answerCallbackQuery(q.id, { text: 'Dibatalkan' });
        return bot.sendMessage(chatId, 'Upload dibatalkan.');
      }
      if (!CATEGORIES.includes(cat)) {
        return bot.answerCallbackQuery(q.id, { text: 'Kategori tidak valid' });
      }
      session[chatId] = { step: 'await_video', category: cat };
      bot.answerCallbackQuery(q.id, { text: 'Kategori: ' + cat });
      bot.sendMessage(chatId, `Kategori: ${cat}\n\nSekarang kirim file videonya.`);
    }
  });

  bot.on('video', (msg) => handleVideo(msg, msg.video, false));
  bot.on('document', (msg) => {
    if (msg.document && msg.document.mime_type && msg.document.mime_type.startsWith('video/')) {
      handleVideo(msg, msg.document, true);
    }
  });

  async function handleVideo(msg, fileObj, isDocument) {
    const chatId = msg.chat.id;
    const s = session[chatId];
    if (!s || s.step !== 'await_video') {
      return bot.sendMessage(chatId, 'Kirim /upload dulu lalu pilih kategori sebelum mengirim video.');
    }
    const user = registerUser(msg);
    try {
      bot.sendMessage(chatId, 'Memproses video, mohon tunggu...');
      const fileId = fileObj.file_id;
      const fileLink = await bot.getFileLink(fileId);
      const ext = path.extname(fileObj.file_name || '') || '.mp4';
      const filename = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
      const dest = path.join(UPLOAD_DIR, filename);

      const https = fileLink.startsWith('https') ? require('https') : require('http');
      await new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(fileLink, (response) => {
          response.pipe(file);
          file.on('finish', () => file.close(resolve));
        }).on('error', (err) => {
          fs.unlink(dest, () => {});
          reject(err);
        });
      });

      const videos = getVideos();
      const title = (msg.caption || fileObj.file_name || 'Video Tanpa Judul').slice(0, 80);
      videos.push({
        id: Date.now().toString(36),
        title,
        category: s.category,
        filename,
        size: fileObj.file_size || 0,
        duration: fileObj.duration || 0,
        uploaderId: String(msg.from.id),
        uploaderName: user.username ? '@' + user.username : (user.firstName || 'Anonim'),
        uploadedAt: Date.now()
      });
      saveVideos(videos);

      const users = getUsers();
      const u = users.find(x => x.id === String(msg.from.id));
      if (u) { u.uploads = (u.uploads || 0) + 1; saveUsers(users); }

      delete session[chatId];
      bot.sendMessage(chatId,
        'Video berhasil di-upload.\n\n' +
        `Kategori : ${s.category}\n` +
        `Judul    : ${title}\n` +
        `Link     : ${PUBLIC_URL}/uploads/${filename}`);
    } catch (e) {
      console.error(e);
      bot.sendMessage(chatId, 'Gagal upload: ' + (e.message || 'unknown error'));
    }
  }

  console.log('[Kucing Web] Bot Telegram aktif.');
}
