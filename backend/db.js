// db.js
// This file connects Node.js to MySQL using mysql2 "pool + promise".

const mysql = require("mysql2");

// Pool = keeps connections ready (faster than connecting every time)
const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "fullmovie" // ✅ YOUR DB NAME
});

// promise() lets us use async/await with db.query()
module.exports = pool.promise();
