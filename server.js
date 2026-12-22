const http = require('node:http');
const fs = require('node:fs');
const { Pool } = require('pg');
const pool = new Pool({connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 3000});
const port = Number(process.env.PORT || 3000);
const page = fs.readFileSync(__dirname + '/public/index.html');
async function init() {
  await pool.query('CREATE TABLE IF NOT EXISTS tasks (id SERIAL PRIMARY KEY, title TEXT NOT NULL, done BOOLEAN NOT NULL DEFAULT FALSE)');
}
function json(res, status, data) { res.writeHead(status, {'Content-Type':'application/json'}); res.end(JSON.stringify(data)); }
async function body(req) { let text = ''; for await (const chunk of req) { text += chunk; if (text.length > 10000) throw new Error('Body too large'); } return JSON.parse(text); }
const server = http.createServer(async (req,res) => {
  const path = new URL(req.url,'http://localhost').pathname;
  try {
    if (req.method === 'GET' && path === '/') { res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}); return res.end(page); }
    if (req.method === 'GET' && path === '/health') { await pool.query('SELECT 1'); return json(res,200,{status:'ok',database:'connected'}); }
    if (req.method === 'GET' && path === '/api/tasks') return json(res,200,(await pool.query('SELECT * FROM tasks ORDER BY id DESC')).rows);
    if (req.method === 'POST' && path === '/api/tasks') {
      let data; try { data = await body(req); } catch { return json(res,400,{error:'Invalid JSON'}); }
      if (typeof data?.title !== 'string' || !data.title.trim() || data.title.length > 200) return json(res,400,{error:'Title must have 1–200 characters'});
      return json(res,201,(await pool.query('INSERT INTO tasks(title) VALUES($1) RETURNING *',[data.title.trim()])).rows[0]);
    }
    const match = path.match(/^\/api\/tasks\/(\d+)$/);
    if (match && ['PATCH','DELETE'].includes(req.method)) {
      const result = await pool.query(req.method === 'PATCH' ? 'UPDATE tasks SET done=NOT done WHERE id=$1 RETURNING *' : 'DELETE FROM tasks WHERE id=$1 RETURNING *',[match[1]]);
      return json(res,result.rowCount ? 200 : 404,result.rows[0] || {error:'Task not found'});
    }
    return json(res,404,{error:'Not found'});
  } catch (err) { console.error(err.message); return json(res,503,{error:'Service unavailable'}); }
});
(async () => { if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required'); await init(); server.listen(port,'0.0.0.0',()=>console.log(`Taskboard listening on ${port}`)); })().catch(err=>{console.error(err.message);process.exit(1)});
