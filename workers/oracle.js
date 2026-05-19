const http = require('http');
const crypto = require('crypto');

const pulse = () => {
    const amount = Math.random() * 10000;
    const hash = crypto.randomBytes(16).toString('hex');
    const options = {
        hostname: 'hades-gateway',
        port: 8080,
        path: `/analyze?amount=${amount}&hash=${hash}`,
        headers: { 'x-api-key': process.env.API_KEY }
    };

    http.get(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            const body = JSON.parse(data);
            if(body.verdict === 'BLOCK') console.log(`[⚡] AMENAZA NEUTRALIZADA: ${body.entropy_hash}`);
        });
    }).on('error', () => {});
};

setInterval(pulse, 800); // Frecuencia aumentada
console.log("[👁️] ORÁCULO KRONOZ ACTIVADO");
