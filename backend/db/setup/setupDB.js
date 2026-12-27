/* This file sets up the database chosen in the ".env" file: it creates the tables and loads the sample
    data. Run it from the "backend" folder using "npm run setup-db".

  IMPORTANT: This deletes everything that was in the tables before it.
*/

const { setupDatabase } = require("./loadSampleData.js");

setupDatabase()
  .then(() => {
    console.log("Database is ready, and the sample data is loaded.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Setup failed, nothing was changed:", error);
    process.exit(1);
  });
