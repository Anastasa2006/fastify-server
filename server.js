const fastify = require('fastify')({
    logger: true
});

fastify.register(require('@fastify/view'), {
    engine: {
        ejs: require('ejs')
    }
});

fastify.register(require('@fastify/static'), {
    root: __dirname + '/public',
    prefix: '/public/'
});

fastify.get('/', async (request, reply) => {
    return reply.view('/templates/index.ejs', {
        title: 'Fastify App'
    });
});

fastify.get('/api', async (request, reply) => {
    return reply.send({
        message: 'Запрос прошел успешно'
    });
});

const start = async () => {
    try {
        await fastify.listen({
            port: 3000
        });
        console.log('Сервер запущен на http://localhost:3000');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();