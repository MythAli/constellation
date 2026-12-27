/* The tables used by the application. "IF NOT EXISTS" makes this file safe to run more than once */

CREATE TABLE IF NOT EXISTS student_users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    calendar_start TIMESTAMP,
    calendar_end TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS club_users (
    id SERIAL PRIMARY KEY,
    club_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clubs (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    about TEXT,
    logo_url TEXT,
    contact_email VARCHAR(255),
    officers JSONB DEFAULT '[]',
    instagram_url TEXT,
    website_url TEXT,
    twitter_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    owner_id INTEGER REFERENCES club_users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    club_id INTEGER REFERENCES clubs(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tags (
    id SERIAL PRIMARY KEY,
    tag_name VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS club_tags (
    club_id INTEGER REFERENCES clubs(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (club_id, tag_id)
);

CREATE TABLE IF NOT EXISTS student_favorite_clubs (
    student_id INTEGER REFERENCES student_users(id) ON DELETE CASCADE,
    club_id INTEGER REFERENCES clubs(id) ON DELETE CASCADE,
    PRIMARY KEY (student_id, club_id)
);

CREATE TABLE IF NOT EXISTS student_event_attendance (
    student_id INTEGER REFERENCES student_users(id) ON DELETE CASCADE,
    event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
    PRIMARY KEY (student_id, event_id)
);

/* Remembers when the sample data was last loaded, so the hosted demo knows when to reset itself */
CREATE TABLE IF NOT EXISTS sample_data_loads (
    loaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
