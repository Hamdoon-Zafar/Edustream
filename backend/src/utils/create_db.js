const { Client } = require('pg');

async function createDb() {
  const passwords = ['postgres', 'admin', 'root', 'password', ''];
  let connected = false;
  let successPassword = null;
  let client;

  for (const pwd of passwords) {
    console.log(`Trying password: "${pwd}"`);
    client = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: pwd,
      database: 'postgres'
    });
    try {
      await client.connect();
      connected = true;
      successPassword = pwd;
      console.log(`Successfully connected with password: "${pwd}"`);
      break;
    } catch (err) {
      console.log(`Failed with "${pwd}": ${err.message}`);
    }
  }

  if (!connected) {
    console.error('Could not connect to PostgreSQL with any default password.');
    process.exit(1);
  }

  try {
    const res = await client.query("SELECT datname FROM pg_database WHERE datname = 'edustream_db'");
    if (res.rows.length === 0) {
      console.log("Database 'edustream_db' does not exist. Creating...");
      await client.query('CREATE DATABASE edustream_db');
      console.log('Database created successfully.');
    } else {
      console.log("Database 'edustream_db' already exists.");
    }
  } catch (err) {
    console.error('Error creating database:', err.message);
  } finally {
    await client.end();
  }

  console.log(`SUCCESS_PASSWORD=${successPassword}`);
}

createDb();
