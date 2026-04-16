const fastify = require('fastify')({
    logger: true
});

fastify.register(require('@fastify/formbody'));

fastify.register(require('@fastify/view'), {
    engine: {
        pug: require('pug')
    }
});

const path = require('path');
fastify.register(require('@fastify/static'), {
    root: path.join(__dirname, 'public'),
    prefix: '/public/'
});

let users = [{
        id: 1,
        name: 'Иван Петров',
        email: 'ivan@example.com'
    },
    {
        id: 2,
        name: 'Мария Сидорова',
        email: 'maria@example.com'
    },
    {
        id: 3,
        name: 'Алексей Иванов',
        email: 'alexey@example.com'
    }
];

let nextId = 4;

fastify.get('/users', async (request, reply) => {
    return reply.view('views/users.pug', {
        title: 'Список пользователей',
        users: users
    });
});

fastify.get('/users/create', async (request, reply) => {
    return reply.view('views/create-user.pug', {
        title: 'Создать пользователя'
    });
});

fastify.post('/users', async (request, reply) => {
    const {
        name,
        email
    } = request.body;

    if (!name || !email) {
        return reply.status(400).send({
            error: 'Имя и email обязательны для заполнения'
        });
    }

    const newUser = {
        id: nextId++,
        name: name,
        email: email
    };

    users.push(newUser);

    return reply.redirect('/users');
});

const start = async () => {
    try {
        await fastify.listen({
            port: 3000
        });
        console.log('Сервер запущен на http://localhost:3000');
        console.log('Список пользователей: http://localhost:3000/users');
        console.log('Форма создания: http://localhost:3000/users/create');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();