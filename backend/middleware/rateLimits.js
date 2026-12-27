/* Middleware methods for limiting how many requests can be sent to the backend, to protect the hosted
    version's free database and image storage. The limits are turned off during development. */

// GENERAL IMPORTS
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
require("dotenv").config(); // For allowing access to environment variables

const MINUTE = 60 * 1000; // One minute in milliseconds

// A METHOD FOR FINDING THE VISITOR'S IP ADDRESS
// The host (Render) passes requests through Cloudflare, which puts the visitor's address in this header
const findVisitor = (req) =>
  ipKeyGenerator(req.headers["cf-connecting-ip"] || req.ip);

// A METHOD FOR CREATING LIMITS
const createLimiter = (minutes, limit, keyGenerator = findVisitor) =>
  rateLimit({
    windowMs: minutes * MINUTE,
    limit,
    keyGenerator,
    skip: () => process.env.NODE_ENV === "development",
    validate: { xForwardedForHeader: false }, // Not needed, since "findVisitor" is used instead
    handler: (_, res) =>
      res
        .status(429) // Return 429 (Too many requests) status code
        .json({ error: "Too many requests. Please try again later." }),
  });

const everyone = () => "everyone"; // For limits shared by all visitors

module.exports = {
  generalLimiter: createLimiter(5, 300), // All requests
  loginLimiter: createLimiter(15, 20),
  registerLimiter: [createLimiter(60, 5), createLimiter(24 * 60, 100, everyone)],
  uploadLimiter: [createLimiter(60, 20), createLimiter(24 * 60, 200, everyone)],
};
