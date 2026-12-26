/* The main backend express server file, responsible for:
    - Setting up the express server.
    - Attaching all available routes.
    - Launching the server to accept requests at a given port number.
*/

// IMPORTS
const express = require("express"); // The main library used for API routing and server management
const cors = require("cors"); // Library used for allowing browser communication with express server
const userRouter = require("./userRoutes"); // Importing the user private routes
const clubsRouter = require("./clubsRoutes"); // Importing the public routes (For public club data)
const testRouter = require("./testRoutes"); // Created only for tesing purposes (Does not ship to final product)
const { generalLimiter } = require("./middleware/rateLimits.js"); // For limiting how many requests a visitor can send
const { resetDemoIfOld } = require("./db/setup/loadSampleData.js"); // For resetting the hosted demo
const errorHandler = require("./helpers/errorHandler.js"); // For handling return errors
require("dotenv").config(); // For allowing access to environment variables

// Staring our express app
const app = express();
const port = process.env.PORT; // Extracting port number from ".env" file

// The URLs allowed to use this backend: any port on the user's own computer, and the hosted frontend
const allowedOrigins = [/^http:\/\/localhost:\d+$/];
if (process.env.FRONTEND_URL) allowedOrigins.push(process.env.FRONTEND_URL);

// Injecting cors
app.use(
  cors({
    origin: allowedOrigins, // Giving access to the browser at these URLs
    allowedHeaders: ["Content-Type", "Authorization"], // The only headers allowed
  }),
);

// Optional response to verify server communication (Also used by the host to check if the server is running)
app.get("/", (req, res) => {
  res.json("Hello There, it worked again & again!");
});

app.use(generalLimiter);
app.use(express.json()); // To be able to read the JSON data being sent by requests

app.use("/api", userRouter); // Use "/api" route for user private routes
app.use("/clubs", clubsRouter); // Use "/clubs" route for public club data routes

// Use "/test" route for testing routes (Only exists during development)
if (process.env.NODE_ENV === "development") app.use("/test", testRouter);

// Return errors that happen before a request reaches its handler (Like a logo file that is too big)
app.use((error, req, res, next) => {
  error.statusCode = error.statusCode || 400; // Return 400 (Bad request) status code
  errorHandler(res, error);
});

const startServer = async () => {
  // The hosted demo goes back to the sample data once a day, before it starts accepting requests
  if (process.env.DEMO_MODE === "true") {
    try {
      const wasReset = await resetDemoIfOld();
      if (wasReset) console.log("Sample data loaded.");
    } catch (error) {
      console.error("Could not load the sample data:", error.message);
    }
  }

  // Run the application on this specific port
  app.listen(port, () => {
    console.log(`Server running at port http://localhost:${port}`); // Log to the console the full server URL
  });
};

startServer();
