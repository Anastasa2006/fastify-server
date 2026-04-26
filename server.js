const fastify = require("fastify")({ logger: true });
const path = require("path");
const Database = require("better-sqlite3");

const db = new Database("users.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

fastify.register(require("@fastify/formbody"));
fastify.register(require("@fastify/view"), {
  engine: {
    pug: require("pug"),
  },
});
fastify.register(require("@fastify/static"), {
  root: path.join(__dirname, "public"),
  prefix: "/public/",
});

function getAllUsers() {
  const stmt = db.prepare("SELECT * FROM users ORDER BY id");
  return stmt.all();
}

function getUserById(id) {
  const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
  return stmt.get(id);
}

function createUser(name, email) {
  const stmt = db.prepare("INSERT INTO users (name, email) VALUES (?, ?)");
  return stmt.run(name, email);
}

function updateUser(id, name, email) {
  const stmt = db.prepare("UPDATE users SET name = ?, email = ? WHERE id = ?");
  return stmt.run(name, email, id);
}

function deleteUser(id) {
  const stmt = db.prepare("DELETE FROM users WHERE id = ?");
  return stmt.run(id);
}

function isEmailExists(email, excludeId = null) {
  let stmt;
  if (excludeId) {
    stmt = db.prepare("SELECT id FROM users WHERE email = ? AND id != ?");
    return stmt.get(email, excludeId) !== undefined;
  } else {
    stmt = db.prepare("SELECT id FROM users WHERE email = ?");
    return stmt.get(email) !== undefined;
  }
}

fastify.get("/", async (request, reply) => {
  return reply.redirect("/users");
});

fastify.get("/users", async (request, reply) => {
  const users = getAllUsers();
  return reply.view("views/users.pug", {
    title: "Список пользователей",
    users: users,
  });
});

fastify.get("/users/create", async (request, reply) => {
  return reply.view("views/create-user.pug", {
    title: "Создать пользователя",
  });
});

fastify.post("/users", async (request, reply) => {
  const { name, email } = request.body;

  if (!name || !email) {
    return reply.status(400).send("Имя и email обязательны");
  }

  if (isEmailExists(email)) {
    return reply.status(400).send("Пользователь с таким email уже существует");
  }

  try {
    createUser(name, email);
    return reply.redirect("/users");
  } catch (err) {
    fastify.log.error(err);
    return reply.status(500).send("Ошибка при создании пользователя");
  }
});

fastify.get("/users/edit/:id", async (request, reply) => {
  const { id } = request.params;
  const user = getUserById(id);

  if (!user) {
    return reply.status(404).send("Пользователь не найден");
  }

  return reply.view("views/edit-user.pug", {
    title: "Редактировать пользователя",
    user: user,
  });
});

fastify.post("/users/edit/:id", async (request, reply) => {
  const { id } = request.params;
  const { name, email } = request.body;

  if (!name || !email) {
    return reply.status(400).send("Имя и email обязательны");
  }

  const user = getUserById(id);
  if (!user) {
    return reply.status(404).send("Пользователь не найден");
  }

  if (isEmailExists(email, parseInt(id))) {
    return reply.status(400).send("Пользователь с таким email уже существует");
  }

  try {
    updateUser(id, name, email);
    return reply.redirect("/users");
  } catch (err) {
    fastify.log.error(err);
    return reply.status(500).send("Ошибка при обновлении пользователя");
  }
});

fastify.post("/users/delete/:id", async (request, reply) => {
  const { id } = request.params;

  const user = getUserById(id);
  if (!user) {
    return reply.status(404).send("Пользователь не найден");
  }

  try {
    deleteUser(id);
    return reply.redirect("/users");
  } catch (err) {
    fastify.log.error(err);
    return reply.status(500).send("Ошибка при удалении пользователя");
  }
});

const start = async () => {
  try {
    const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get();
    if (userCount.count === 0) {
      const insertStmt = db.prepare(
        "INSERT INTO users (name, email) VALUES (?, ?)",
      );
      insertStmt.run("Иван Петров", "ivan@example.com");
      insertStmt.run("Мария Сидорова", "maria@example.com");
      insertStmt.run("Алексей Иванов", "alexey@example.com");
      console.log("✅ Добавлены тестовые пользователи");
    }

    await fastify.listen({ port: 3000 });
    console.log("🚀 Сервер запущен на http://localhost:3000");
    console.log("📋 Список пользователей: http://localhost:3000/users");
    console.log("➕ Создать пользователя: http://localhost:3000/users/create");
    console.log("🗄️  База данных: users.db");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
