const fastify = require('fastify')({ logger: false });
const crypto = require('crypto');

fastify.addHook('onSend', async (req, reply, payload) => {
    reply.header('X-Resonance-Freq', '110Hz');
    return payload;
});

fastify.get('/analyze', async (request, reply) => {
    const { amount, hash } = request.query;
    const score = parseFloat(amount);
    if (request.headers['x-api-key'] !== process.env.ADMIN_KEY) {
        return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
    return {
        id: crypto.randomUUID(),
        verdict: score > 9250 ? 'BLOCK' : 'ALLOW',
        risk: (score / 10000).toFixed(4),
        entropy_hash: hash,
        timestamp: Date.now()
    };
});

fastify.listen({ port: 8080, host: '0.0.0.0' }, (err) => {
    if (err) process.exit(1);
    console.log(`[🚀] HADES CORE OPERATIVO`);
});
