from flask import Flask, render_template, request, jsonify, redirect, url_for, session
import sqlite3, os, bcrypt, requests, random
from functools import wraps

BASE_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE_DIR, 'database.db')


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY,
                    name TEXT,
                    email TEXT UNIQUE,
                    cpf TEXT,
                    password_hash TEXT
                )''')
    c.execute('''CREATE TABLE IF NOT EXISTS orders (
                    id INTEGER PRIMARY KEY,
                    user_id INTEGER,
                    items TEXT,
                    cep TEXT,
                    address TEXT,
                    city TEXT,
                    state TEXT,
                    payment TEXT,
                    total REAL,
                    time_min INTEGER,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )''')
    c.execute('''CREATE TABLE IF NOT EXISTS feedbacks (
                    id INTEGER PRIMARY KEY,
                    user_id INTEGER,
                    kind TEXT,
                    comment TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )''')
    conn.commit()
    conn.close()


app = Flask(__name__)
app.secret_key = os.environ.get('PIZZANET_SECRET', 'dev-secret')


# ✅ Substitui before_first_request (removido nas versões novas do Flask)
@app.before_request
def setup():
    if not getattr(app, '_db_initialized', False):
        init_db()
        app._db_initialized = True


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login', next=request.path))
        return f(*args, **kwargs)
    return decorated


@app.route('/')
def exibir():
    return render_template('exibir.html')


@app.route('/menu')
def menu():
    return render_template('menu.html')


@app.route('/compra')
def compra():
    return render_template('compra.html')


@app.route('/login')
def login():
    return render_template('login.html')


@app.route('/api/register', methods=['POST'])
def api_register():
    data = request.json or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    cpf = ''.join(ch for ch in data.get('cpf', '') if ch.isdigit())
    password = data.get('password', '')

    if not (name and email and cpf and password):
        return jsonify({'ok': False, 'error': 'missing'}), 400
    if len(cpf) != 11:
        return jsonify({'ok': False, 'error': 'invalid_cpf'}), 400

    pw_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    try:
        conn = get_db()
        c = conn.cursor()
        c.execute('INSERT INTO users (name, email, cpf, password_hash) VALUES (?, ?, ?, ?)',
                  (name, email, cpf, pw_hash))
        conn.commit()
        session['user_id'] = c.lastrowid
        return jsonify({'ok': True})
    except sqlite3.IntegrityError:
        return jsonify({'ok': False, 'error': 'email_exists'}), 400


@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.json or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password', '')

    conn = get_db()
    c = conn.cursor()
    c.execute('SELECT * FROM users WHERE email=?', (email,))
    row = c.fetchone()

    if not row:
        return jsonify({'ok': False, 'error': 'invalid'}), 400

    if bcrypt.checkpw(password.encode('utf-8'), row['password_hash'].encode('utf-8')):
        session['user_id'] = row['id']
        return jsonify({'ok': True})

    return jsonify({'ok': False, 'error': 'invalid'}), 400


@app.route('/api/cep/<cep>')
def api_cep(cep):
    cep_digits = ''.join(ch for ch in cep if ch.isdigit())
    if len(cep_digits) != 8:
        return jsonify({'ok': False, 'error': 'invalid'}), 400

    try:
        r = requests.get(f'https://viacep.com.br/ws/{cep_digits}/json/')
        data = r.json()
        if 'erro' in data:
            return jsonify({'ok': False, 'error': 'notfound'}), 404
        return jsonify({'ok': True, 'data': data})
    except Exception:
        return jsonify({'ok': False, 'error': 'service'}), 500


@app.route('/api/order', methods=['POST'])
@login_required
def api_order():
    data = request.json or {}
    items = data.get('items', [])
    cep = data.get('cep', '')
    address = data.get('address', '')
    city = data.get('city', '')
    state = data.get('state', '')
    payment = data.get('payment', '')
    total = float(data.get('total', 0))

    time_min = random.randint(18, 26)
    user_id = session['user_id']

    conn = get_db()
    c = conn.cursor()
    c.execute('INSERT INTO orders (user_id, items, cep, address, city, state, payment, total, time_min) VALUES (?,?,?,?,?,?,?,?,?)',
              (user_id, str(items), cep, address, city, state, payment, total, time_min))
    conn.commit()

    return jsonify({'ok': True, 'time_min': time_min})


@app.route('/api/feedback', methods=['POST'])
@login_required
def api_feedback():
    data = request.json or {}
    kind = data.get('kind', '')
    comment = data.get('comment', '')
    user_id = session['user_id']

    conn = get_db()
    c = conn.cursor()
    c.execute('INSERT INTO feedbacks (user_id, kind, comment) VALUES (?, ?, ?)',
              (user_id, kind, comment))
    conn.commit()

    return jsonify({'ok': True})


@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.pop('user_id', None)
    return jsonify({'ok': True})


if __name__ == '__main__':
    app.run(debug=True)
