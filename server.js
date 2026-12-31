const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const APP_PASSWORD = process.env.APP_PASSWORD || '';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

let accounts = fs.existsSync(DATA_FILE)
  ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  : [];

function save() {
  fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(accounts, null, 2));
  fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
}

const hash = s => crypto.createHash('sha256').update(s).digest();

function allowed(req) {
  if (!APP_PASSWORD) return true;

  const [type, value] = (req.headers.authorization || '').split(' ');
  if (type !== 'Basic' || !value) return false;

  const decoded = Buffer.from(value, 'base64').toString();
  const password = decoded.slice(decoded.indexOf(':') + 1);

  return crypto.timingSafeEqual(hash(password), hash(APP_PASSWORD));
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, {
    'Content-Type': type + '; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

const PAGE = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Quản lý</title>

<style>
:root {
  --bg: #111111;
  --surface: #191919;
  --surface-hover: #202020;
  --border: #303030;
  --text: #e5e5e5;
  --muted: #858585;
  --danger: #d16b6b;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: Arial, sans-serif;
  font-size: 13px;
}

button, input, textarea {
  font: inherit;
}

.container {
  max-width: 760px;
  margin: auto;
  padding: 24px 20px 40px;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 7px;
  margin-bottom: 23px;
}

.panel-header {
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
}

.panel-title {
  font-size: 13px;
  font-weight: 600;
}

.panel-body {
  padding: 12px 14px;
}

textarea,
.search-box input {
  width: 100%;
  background: #121212;
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 5px;
  outline: none;
  padding: 9px 11px;
  font: inherit;
  transition: border-color .2s;
}

textarea {
  min-height: 54px;
  height: 54px;
  resize: vertical;
  line-height: 1.5;
}

textarea:focus,
.search-box input:focus {
  border-color: #666;
}

.input-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 9px;
}

.primary-btn {
  background: #dedede;
  color: #171717;
  border: none;
  border-radius: 5px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.primary-btn:hover {
  background: #fff;
}

.primary-btn:disabled {
  opacity: .5;
  cursor: wait;
}

/* DANH SÁCH */

.list-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.list-title {
  font-size: 14px;
  font-weight: 600;
}

.list-count {
  color: var(--muted);
  font-size: 11px;
  margin-top: 5px;
}

.search-box {
  width: 210px;
  max-width: 50%;
}

.account-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 11px 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
  transition: background .2s;
}

.item:hover {
  background: var(--surface-hover);
}

.item-content {
  min-width: 0;
  flex: 1;
}

.item-text {
  color: #d4d4d4;
  font-family: Consolas, monospace;
  font-size: 11px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.item-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.action-btn {
  background: #252525;
  color: #c5c5c5;
  border: 1px solid #383838;
  border-radius: 5px;
  padding: 7px 10px;
  font-size: 11px;
  cursor: pointer;
}

.action-btn:hover {
  background: #333;
  color: white;
}

/* DONE */

.done-btn {
  background: #173b29;
  color: #7be0a2;
  border-color: #285b3d;
}

.done-btn:hover {
  background: #205238;
  color: #b5f2c9;
}

.sold-badge {
  display: inline-flex;
  align-items: center;
  margin-top: 7px;
  padding: 3px 7px;
  border: 1px solid #285b3d;
  border-radius: 4px;
  background: #173b29;
  color: #7be0a2;
  font: 600 10px Arial, sans-serif;
}

/* XÓA */

.delete-btn {
  background: transparent;
  color: var(--danger);
  border-color: #493030;
}

.delete-btn:hover {
  background: #352323;
}

/* TRỐNG */

.empty {
  padding: 28px 15px;
  text-align: center;
  border: 1px dashed #383838;
  border-radius: 6px;
  background: var(--surface);
}

.empty-title {
  font-size: 12px;
  font-weight: 600;
}

.empty-description {
  color: var(--muted);
  font-size: 11px;
  margin-top: 6px;
}

/* RESPONSIVE */

@media (max-width: 600px) {
  .container {
    padding: 16px 12px 30px;
  }

  .panel-body {
    padding: 10px;
  }

  .list-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
    max-width: 100%;
  }

  .item {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .item-actions {
    width: 100%;
  }

  .action-btn {
    flex: 1;
  }
}
</style>
</head>

<body>

<div class="container">

  <section class="panel">

    <div class="panel-header">
      <div class="panel-title">Thêm tài khoản</div>
    </div>

    <div class="panel-body">

      <textarea
        id="input"
        rows="2"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
      ></textarea>

      <div class="input-footer">
        <button class="primary-btn" id="add">
          + Thêm tài khoản
        </button>
      </div>

    </div>
  </section>

  <section class="list-section">

    <div class="list-heading">

      <div>
        <div class="list-title">Danh sách tài khoản</div>
        <div class="list-count" id="count">
          Đang tải dữ liệu...
        </div>
      </div>

      <div class="search-box">
        <input
          id="search"
          type="text"
          placeholder="Tìm kiếm..."
          autocomplete="off"
        >
      </div>

    </div>

    <div class="account-list" id="list"></div>

  </section>

</div>

<script>
let items = [];
let last = '';

const $ = id => document.getElementById(id);

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Có lỗi xảy ra');
  }

  return data;
}

function button(label, onClick, cls) {
  const b = document.createElement('button');

  b.textContent = label;
  b.className = cls || 'action-btn';
  b.onclick = () => onClick(b);

  return b;
}

async function copy(text, b) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const t = document.createElement('textarea');

    t.value = text;
    document.body.appendChild(t);
    t.select();

    const ok = document.execCommand('copy');
    t.remove();

    if (!ok) {
      return alert('Không sao chép được');
    }
  }

  b.textContent = 'Đã chép ✓';

  setTimeout(() => {
    b.textContent = 'Sao chép';
  }, 1500);
}

function render() {
  const q = $('search').value.toLowerCase().trim();

  const filtered = items.filter(item =>
    item.text.toLowerCase().includes(q)
  );

  $('list').textContent = '';

  $('count').textContent =
    'Hiển thị ' + filtered.length +
    ' / ' + items.length + ' tài khoản';

  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';

    const title = document.createElement('div');
    title.className = 'empty-title';

    title.textContent = items.length
      ? 'Không tìm thấy tài khoản'
      : 'Chưa có tài khoản nào';

    const desc = document.createElement('div');
    desc.className = 'empty-description';

    desc.textContent = items.length
      ? 'Thử từ khóa khác.'
      : 'Danh sách hiện đang trống.';

    empty.append(title, desc);
    $('list').appendChild(empty);

    return;
  }

  for (const item of filtered) {
    const div = document.createElement('div');
    div.className = 'item';

    const content = document.createElement('div');
    content.className = 'item-content';

    const text = document.createElement('div');
    text.className = 'item-text';
    text.textContent = item.text;

    content.appendChild(text);

    if (item.sold) {
      const badge = document.createElement('div');
      badge.className = 'sold-badge';
      badge.textContent = 'ĐÃ BÁN';
      content.appendChild(badge);
    }

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    actions.append(
      button('Sao chép', b => copy(item.text, b)),

      button(
        item.sold ? 'Hoàn tác' : 'Done',
        async () => {
          try {
            await api(
              'PATCH',
              '/api/accounts/' + encodeURIComponent(item.id),
              { sold: !item.sold }
            );

            last = '';
            await load();

          } catch (e) {
            alert(e.message);
          }
        },
        item.sold ? 'action-btn' : 'action-btn done-btn'
      ),

      button('Xóa', async () => {
        if (!confirm('Bạn có chắc chắn muốn xóa tài khoản này?')) {
          return;
        }

        try {
          await api(
            'DELETE',
            '/api/accounts/' + encodeURIComponent(item.id)
          );

          last = '';
          await load();

        } catch (e) {
          alert(e.message);
        }
      }, 'action-btn delete-btn')
    );

    div.append(content, actions);
    $('list').appendChild(div);
  }
}

async function load() {
  try {
    const data = await api('GET', '/api/accounts');
    const json = JSON.stringify(data);

    if (json === last) return;

    last = json;
    items = data;

    render();

  } catch (e) {
    $('count').textContent = 'Không thể tải dữ liệu';
  }
}

$('add').onclick = async () => {
  const input = $('input').value.trim();

  if (!input) {
    alert('Vui lòng nhập thông tin tài khoản');
    return;
  }

  const b = $('add');

  b.disabled = true;
  b.textContent = 'Đang thêm...';

  try {
    await api('POST', '/api/accounts', {
      text: input
    });

    $('input').value = '';
    last = '';

    await load();

  } catch (e) {
    alert(e.message);

  } finally {
    b.disabled = false;
    b.textContent = '+ Thêm tài khoản';
  }
};

$('search').oninput = render;

load();

setInterval(load, 5000);
</script>

</body>
</html>`;

const server = http.createServer((req, res) => {
  if (!allowed(req)) {
    res.writeHead(401, {
      'WWW-Authenticate': 'Basic realm="Account Manager"'
    });

    return res.end('Can mat khau');
  }

  const url = req.url.split('?')[0];

  if (req.method === 'GET' && url === '/') {
    return send(res, 200, PAGE, 'text/html');
  }

  if (req.method === 'GET' && url === '/api/accounts') {
    return send(res, 200, accounts);
  }

  if (req.method === 'POST' && url === '/api/accounts') {
    if (!(req.headers['content-type'] || '').startsWith('application/json')) {
      return send(res, 415, {
        error: 'Sai định dạng'
      });
    }

    let body = '';

    req.setEncoding('utf8');

    req.on('data', chunk => {
      body += chunk;

      if (body.length > 100000) {
        req.destroy();
      }
    });

    req.on('end', () => {
      let lines;

      try {
        const parsed = JSON.parse(body);

        if (!parsed || typeof parsed.text !== 'string') {
          throw new Error();
        }

        lines = parsed.text
          .split('\\n')
          .map(l => l.trim())
          .filter(Boolean);

      } catch (e) {
        return send(res, 400, {
          error: 'Dữ liệu không hợp lệ'
        });
      }

      if (
        !lines.length ||
        lines.some(l => l.split('|').length < 3)
      ) {
        return send(res, 400, {
          error: 'Mỗi dòng phải có dạng EMAIL|PASSWORD|2FA'
        });
      }

      accounts.unshift(
        ...lines.map(text => ({
          id: crypto.randomBytes(8).toString('hex'),
          text
        }))
      );

      save();

      send(res, 201, {
        added: lines.length
      });
    });

    return;
  }

  // CẬP NHẬT TRẠNG THÁI ĐÃ BÁN
  if (
    req.method === 'PATCH' &&
    url.startsWith('/api/accounts/')
  ) {
    const id = url.slice('/api/accounts/'.length);
    let body = '';

    req.setEncoding('utf8');

    req.on('data', chunk => {
      body += chunk;
    });

    req.on('end', () => {
      let parsed;

      try {
        parsed = JSON.parse(body);
      } catch (e) {
        return send(res, 400, {
          error: 'Dữ liệu không hợp lệ'
        });
      }

      if (typeof parsed.sold !== 'boolean') {
        return send(res, 400, {
          error: 'Trạng thái không hợp lệ'
        });
      }

      const account = accounts.find(a => a.id === id);

      if (!account) {
        return send(res, 404, {
          error: 'Không tìm thấy tài khoản'
        });
      }

      account.sold = parsed.sold;
      save();

      return send(res, 200, {
        ok: true,
        sold: account.sold
      });
    });

    return;
  }

  // XÓA TÀI KHOẢN
  if (
    req.method === 'DELETE' &&
    url.startsWith('/api/accounts/')
  ) {
    const id = url.slice('/api/accounts/'.length);

    accounts = accounts.filter(a => a.id !== id);

    save();

    return send(res, 200, {
      ok: true
    });
  }

  send(res, 404, {
    error: 'Không tìm thấy'
  });
});

server.listen(PORT, () => {
  console.log('WEB RUN AT http://localhost:' + PORT);

  if (!APP_PASSWORD) {
    console.log('CẢNH BÁO: CHƯA ĐẶT APP_PASSWORD.');
  }
});
