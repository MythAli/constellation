/* This file fills the database with the sample data stored in "sampleData.json". It is used by:
    - setupDB.js (For setting up a new database by hand)
    - app.js (For resetting the hosted demo once a day, only when DEMO_MODE is "true")

  IMPORTANT: Loading the sample data deletes everything that was in the tables before it.
*/

// GENERAL IMPORTS
const fs = require("fs");
const path = require("path");
const sha256 = require("js-sha256").sha256; // For hashing passwords

// DATABASE ACCESS HELPERS
const { executeTransaction } = require("../main.js");

// SAMPLE DATA
const { clubs, tags, events, students } = require("./sampleData.json");

// CONSTANTS
const DAY = 24 * 60 * 60 * 1000; // One day in milliseconds
const CLUB_PASSWORD = "Password123!"; // Shared by all the sample club accounts
const FIRST_NEW_ID = 1000; // Sample rows use the IDs below this number, new rows use the ones above
const LOCK_ID = 7236; // Any fixed number, stops two servers from loading the data at the same time

// THE METHOD FOR CREATING THE TABLES (Does nothing if they already exist)
const createTables = (client) =>
  client.query(fs.readFileSync(path.join(__dirname, "tables.sql"), "utf8"));

// A METHOD FOR INSERTING AN ARRAY OF OBJECTS INTO A TABLE USING ONE QUERY
const insertRows = (client, table, rows) => {
  const columns = Object.keys(rows[0]).join(", ");
  return client.query(
    `INSERT INTO ${table} (${columns})
     SELECT ${columns} FROM json_populate_recordset(NULL::${table}, $1)`,
    [JSON.stringify(rows)],
  );
};

// A METHOD FOR MOVING THE SAMPLE EVENTS' DATES, SO THEY RUN FROM LAST WEEK TO ABOUT 12 WEEKS FROM NOW
const prepareEvents = (now) => {
  const toTime = (date) => new Date(`${date}Z`).getTime();
  const firstEvent = Math.min(...events.map((e) => toTime(e.start_time)));
  const daysToMove = Math.floor((now - firstEvent) / DAY) - 7;

  // Event times in the JSON file are written in Dallas time, the database stores UTC time.
  const dallasToUTC = 6 * 60 * 60 * 1000;
  const move = (date) =>
    new Date(toTime(date) + daysToMove * DAY + dallasToUTC).toISOString();

  return events.map((event, index) => ({
    id: index + 1,
    club_id: event.club_id,
    title: event.title,
    start_time: move(event.start_time),
    end_time: move(event.end_time),
    description: event.description,
  }));
};

// THE METHOD FOR REPLACING EVERYTHING IN THE TABLES WITH THE SAMPLE DATA
const loadSampleData = async (client) => {
  const now = Date.now();
  const sampleEvents = prepareEvents(now);

  // Empty all tables
  await client.query(`
    TRUNCATE student_event_attendance, student_favorite_clubs, club_tags, events,
      tags, clubs, club_users, student_users, sample_data_loads;
  `);

  // Every club gets an account that owns it: "The Dialogue Society" => "the.dialogue.society@utdallas.edu"
  const clubPassword = sha256(CLUB_PASSWORD);
  await insertRows(
    client,
    "club_users",
    clubs.map(({ id, name }) => ({
      id,
      club_name: name,
      email: `${name.toLowerCase().replace(/[^a-z0-9]/g, ".")}@utdallas.edu`,
      password: clubPassword,
    })),
  );
  await insertRows(
    client,
    "clubs",
    clubs.map(({ tags, ...club }) => ({ ...club, owner_id: club.id })),
  );

  // Tags, and the tags of every club
  const tagNames = [...new Set(tags)];
  await insertRows(
    client,
    "tags",
    tagNames.map((tag_name, index) => ({ id: index + 1, tag_name })),
  );
  await insertRows(
    client,
    "club_tags",
    clubs.flatMap((club) =>
      [...new Set(club.tags)]
        .filter((tag) => tagNames.includes(tag))
        .map((tag) => ({ club_id: club.id, tag_id: tagNames.indexOf(tag) + 1 })),
    ),
  );

  await insertRows(client, "events", sampleEvents);

  // Students, with a schedule that covers the next 3 weeks
  await insertRows(
    client,
    "student_users",
    students.map((student, index) => ({
      id: index + 1,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      password: sha256(student.password_raw),
      calendar_start: new Date(now).toISOString(),
      calendar_end: new Date(now + 21 * DAY).toISOString(),
    })),
  );

  // Every student gets up to 8 favorite clubs, half of them with an event during the next 3 weeks (So the
  //    "Matching Events" page has something to show), and attends the first upcoming event of 4 of them
  const clubsWithEventsSoon = [
    ...new Set(
      sampleEvents
        .filter(({ start_time }) => {
          const start = new Date(start_time).getTime();
          return start > now && start < now + 21 * DAY;
        })
        .map((event) => event.club_id),
    ),
  ];
  const favorites = students.flatMap((_, index) => {
    const clubIds = new Set();
    for (let i = 0; i < 4; i++) {
      const soon = clubsWithEventsSoon[(index + i * 5) % clubsWithEventsSoon.length];
      if (soon) clubIds.add(soon);
      clubIds.add(((index + i * 9) % clubs.length) + 1);
    }
    return [...clubIds].map((club_id) => ({ student_id: index + 1, club_id }));
  });
  await insertRows(client, "student_favorite_clubs", favorites);

  const attendance = students.flatMap((_, index) => {
    const favoriteIds = favorites
      .filter((favorite) => favorite.student_id === index + 1)
      .map((favorite) => favorite.club_id);

    return favoriteIds
      .map((clubId) =>
        sampleEvents.find(
          (event) =>
            event.club_id === clubId && new Date(event.start_time) > now,
        ),
      )
      .filter(Boolean)
      .slice(0, 4)
      .map((event) => ({ student_id: index + 1, event_id: event.id }));
  });
  await insertRows(client, "student_event_attendance", attendance);

  // Make new rows start from FIRST_NEW_ID. The counters never go back, so the login token of a deleted
  //    account can never end up belonging to a newer account
  for (const table of ["student_users", "club_users", "clubs", "events"]) {
    await client.query(
      `SELECT setval('${table}_id_seq', GREATEST(nextval('${table}_id_seq'), $1))`,
      [FIRST_NEW_ID],
    );
  }

  await client.query("INSERT INTO sample_data_loads DEFAULT VALUES");
};

// THE METHOD FOR SETTING UP THE DATABASE BY HAND
module.exports.setupDatabase = () =>
  executeTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ID]);
    await createTables(client);
    await loadSampleData(client);
  });

// THE METHOD FOR RESETTING THE HOSTED DEMO, IF ITS SAMPLE DATA IS MORE THAN A DAY OLD
module.exports.resetDemoIfOld = () =>
  executeTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ID]);
    await createTables(client);

    const recentLoad = await client.query(
      "SELECT 1 FROM sample_data_loads WHERE loaded_at > CURRENT_TIMESTAMP - INTERVAL '1 day'",
    );
    if (recentLoad.rows.length) return false;

    await loadSampleData(client);
    return true;
  });
