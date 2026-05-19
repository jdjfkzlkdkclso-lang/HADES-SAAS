const fastify = require('fastify')({ 
    logger: false,
    bodyLimit: 1048576 // 1MB Limit
});
const cluster = require('node:cluster');
const os = require('node:os');
const fs = require('node:fs');
const crypto = require('node:crypto');

const DB_PATH = '../data/ledger.json';
const MASTER_KEY = process.env.HADES_KEY;

if (cluster.isPrimary) {
    const cores = Math.min(os.cpus().length, 2);
    console.log(`\x1b[1;35m[Ω] HADES CLUSTER:\x1b[0m Desplegando ${cores} Nodos de Élite...`);
    for (let i = 0; i < cores; i++) cluster.fork();
    cluster.on('exit', () => cluster.fork());
} else {
    // 4. MIDDLEWARE DE SEGURIDAD X90
    fastify.addHook('preHandler', async (req, reply) => {
        const auth = req.headers['authorization'];
        if (!auth || auth !== `Bearer ${MASTER_KEY}`) {
            return reply.code(401).send({ status: 'ERR_AUTH', msg: 'ACCESS_DENIED' });
        }
    });

    // 5. SERVICIO DE AUDITORÍA (Monetizable)
    fastify.post('/v1/audit', async (req, reply) => {
        const { payload } = req.body;
        const txHash = crypto.createHash('sha256').update(payload + Date.now()).digest('hex');
        
        // Log Atómico
        fs.appendFileSync('../logs/tx.log', `${Date.now()}|${txHash}\n`);
        
        return {
            status: 'SUCCESS',
            hash: txHash,
            node: process.pid,
            cost: "0.0001_HDS"
        };
    });

    fastify.get('/health', async () => ({ status: 'ONLINE', mem: process.memoryUsage().rss }));

    fastify.listen({ port: 8080, host: '0.0.0.0' });
}
