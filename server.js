
const fastify = require('fastify')({ logger: { transport: { target: 'pino-pretty' } } });
const cluster = require('node:cluster');
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'data', 'ledger.json');
const MAX_MEM = 128 * 1024 * 1024; // 128MB Limit para evitar Signal 9

if (cluster.isPrimary) {
    const numCPUs = Math.max(1, Math.max(1, Math.min(os.cpus().length, 4)));
    console.log(`\x1b[1;35m[Ω] HADES OMEGA:\x1b[0m Desplegando Enjambre de ${numCPUs} Nodes...`);
    
    for (let i = 0; i < numCPUs; i++) cluster.fork();

    cluster.on('exit', (worker) => {
        console.log(`[!] Nodo ${worker.process.pid} neutralizado. Re-inyectando...`);
        cluster.fork();
    });
} else {
    // PROTECCIÓN DE RECURSOS (Anti-Crash)
    fastify.register(require('@fastify/under-pressure'), {
        maxEventLoopDelay: 1000,
        maxHeapUsedBytes: MAX_MEM,
        exposeStatusRoute: true
    });

    fastify.register(require('@fastify/helmet'));
    fastify.register(require('@fastify/rate-limit'), {
        max: (req) => req.tier === 'GOD_MODE' ? 99999 : 100,
        timeWindow: '1 minute'
    });

    // SISTEMA DE AUTENTICACIÓN POR TIER
    fastify.addHook('preHandler', async (req, reply) => {
        const auth = req.headers['x-hades-key'];
        const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
        const user = Object.values(db.vault).find(u => u.key === auth);

        if (!user) return reply.code(401).send({ status: 'ERR', msg: 'ACCESO DENEGADO' });
        req.tier = user.tier;
        req.user_id = auth;
    });

    // API: AUDITORÍA DE ENTROPÍA (CORE)
    fastify.post('/v3/audit', async (req, reply) => {
        const { data } = req.body;
        const hash = crypto.createHmac('sha256', req.user_id).update(JSON.stringify(data)).digest('hex');
        return { status: 'COMMITTED', node: process.pid, tx_hash: hash, ts: Date.now() };
    });

    // API: GENERACIÓN DE LLAVES (MONETIZACIÓN)
    fastify.post('/v3/admin/mint', async (req, reply) => {
        if (req.tier !== 'GOD_MODE') return reply.code(403).send({ status: 'FORBIDDEN' });
        
        const newKey = crypto.randomBytes(16).toString('hex');
        const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
        const id = 'ID_' + Date.now();
        
        db.vault[id] = { key: newKey, tier: req.body.tier || 'PRO', quota: 5000 };
        fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
        
        return { status: 'SUCCESS', client_id: id, key: newKey };
    });

    fastify.listen({ port: 8080, host: '0.0.0.0' }, (err) => {
        if (err) { console.error(err); process.exit(1); }
    });
}
