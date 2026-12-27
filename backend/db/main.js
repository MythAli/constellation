/* A file containing the methods needed for database access and queries */

// GENERAL IMPORTS
const { Pool, types } = require("pg"); // Pool Class for accessing the database
require("dotenv").config(); // For allowing access to environment variables

// Dates are saved in UTC time, so read them back as UTC no matter where the server is running
//    (1114 is PostgreSQL's ID for the "TIMESTAMP" type)
types.setTypeParser(1114, (value) => new Date(`${value.replace(" ", "T")}Z`));

// CREATE DATABASE POOL INSTANCE USING THE DATABASE_URL (Used when hosting), OR THE DB_CONFIG DATA STORED IN
//    THE ENVIRONMENT FILE ".env"
const pool = new Pool({
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : JSON.parse(process.env.DB_CONFIG)),
  max: 5, // The most connections to keep open at once
  connectionTimeoutMillis: 15000, // A hosted database can take a few seconds to wake up
});

// Hosted databases close connections that are not being used. Without this, that would crash the server
pool.on("error", (error) => {
  console.error("Database connection closed:", error.message);
});

// THE MAIN METHOD USED FOR SIMPLE DATBASE QUERIES
module.exports.dbQuery = async (cmd, values) => {
  const res = await pool.query(cmd, values);
  return res;
};

// A SECONDARY METHOD FOR EXECUTING LONGER DATABASE TRANSACTIONS AND CONDUCTING MULTIPLE CHANGES CONSECUTIVELY
module.exports.executeTransaction = async (callback) => {
  const client = await pool.connect(); // Open DB connection
  try {
    await client.query("BEGIN");
    // "callback" function to pass the active client
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release(); // Close DB connection
  }
};
