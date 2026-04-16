const existingUser = users.find(u => u.email === email);
if (existingUser) {
    return reply.status(400).send({
        error: 'Пользователь с таким email уже существует'
    });
}