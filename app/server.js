const express = require('express');
const os = require('os');
const client = require('prom-client');
const { MongoClient } = require('mongodb');

const PORT = process.env.PORT || 3000;
const APP_TITLE = process.env.APP_TITLE || 'Cats vs Dogs';
const APP_VERSION = process.env.APP_VERSION || 'v1';
const THEME_COLOR = process.env.THEME_COLOR || '#4a6fa5';
const DB_USER = process.env.DB_USER || '';
const DB_PASSWORD = process.env.DB_PASSWORD || '';

// Prometheus metrics
client.collectDefaultMetrics();
const httpRequests = new client.Counter({
  name: 'http_requests_total', help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
});
const votesTotal = new client.Counter({
  name: 'catsdogs_votes_total', help: 'Total votes cast', labelNames: ['animal'],
});

// Storage: MongoDB when MONGO_URL is set, in-memory otherwise
const memory = { cat: 0, dog: 0 };
let collection = null;
async function connectDb() {
  if (!process.env.MONGO_URL) return;
  const mongo = new MongoClient(process.env.MONGO_URL);
  await mongo.connect();
  collection = mongo.db('catsdogs').collection('votes');
  console.log('Connected to MongoDB');
}
async function getVotes() {
  if (!collection) return { ...memory };
  const docs = await collection.find().toArray();
  const v = { cat: 0, dog: 0 };
  docs.forEach(d => { v[d._id] = d.count; });
  return v;
}
async function addVote(animal) {
  if (!collection) { memory[animal]++; return; }
  await collection.updateOne({ _id: animal }, { $inc: { count: 1 } }, { upsert: true });
}
async function resetVotes() {
  if (!collection) { memory.cat = 0; memory.dog = 0; return; }
  await collection.deleteMany({});
}

const app = express();
app.use((req, res, next) => {
  res.on('finish', () => httpRequests.inc({ method: req.method, route: req.route ? req.route.path : 'other', status: res.statusCode }));
  next();
});

app.get('/', async (req, res) => {
  const v = await getVotes();
  res.send(`<!DOCTYPE html><html><head><title>${APP_TITLE}</title>
<style>body{font-family:Arial,sans-serif;text-align:center;background:#f4f4f4;margin:0}
header{background:${THEME_COLOR};color:#fff;padding:24px}
.row{display:flex;justify-content:center;gap:40px;margin:40px}
.card{background:#fff;padding:30px 50px;border-radius:10px;box-shadow:0 2px 8px #0002}
.emoji{font-size:90px}.count{font-size:40px;font-weight:bold}
button{font-size:20px;padding:10px 30px;cursor:pointer}
footer{color:#555;margin-top:20px}</style></head><body>
<header><h1>${APP_TITLE}</h1><p>Vote for your favourite pet!</p><p>Version: <b>${APP_VERSION}</b></p></header>
<div class="row">
 <div class="card"><div class="emoji">🐱</div><div class="count">${v.cat}</div>
  <form method="post" action="/vote/cat"><button>Vote Cat</button></form></div>
 <div class="card"><div class="emoji">🐶</div><div class="count">${v.dog}</div>
  <form method="post" action="/vote/dog"><button>Vote Dog</button></form></div>
</div>
<h2>Total votes: ${v.cat + v.dog} | Leader: ${v.cat === v.dog ? 'Tie' : (v.cat > v.dog ? 'Cats 🐱' : 'Dogs 🐶')}</h2>
<footer><p>Served by pod/host: <b>${os.hostname()}</b></p>
<p>Database user: <b>${DB_USER || 'not configured'}</b> | Database password: <b>${DB_PASSWORD ? 'configured (hidden)' : 'not configured'}</b></p>
<p>Storage: <b>${collection ? 'MongoDB' : 'in-memory'}</b></p></footer>
</body></html>`);
});

app.post('/vote/:animal', async (req, res) => {
  const { animal } = req.params;
  if (!['cat', 'dog'].includes(animal)) return res.status(400).send('Unknown animal');
  await addVote(animal);
  votesTotal.inc({ animal });
  res.redirect('/');
});

app.get('/api/votes', async (req, res) => res.json(await getVotes()));
app.post('/api/cleanup', async (req, res) => { await resetVotes(); res.json({ status: 'votes reset', at: new Date().toISOString() }); });
app.get('/health', (req, res) => res.json({ status: 'ok', version: APP_VERSION, host: os.hostname() }));
app.get('/metrics', async (req, res) => { res.set('Content-Type', client.register.contentType); res.end(await client.register.metrics()); });

if (require.main === module) {
  connectDb()
    .catch(err => console.error('MongoDB connection failed, using in-memory storage:', err.message))
    .finally(() => app.listen(PORT, () => console.log(`${APP_TITLE} ${APP_VERSION} listening on port ${PORT}`)));
}

module.exports = app;
