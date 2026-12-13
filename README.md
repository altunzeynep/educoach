# EduCoach

## Project Overview

EduCoach is a multi-role mobile education platform designed
to support students, teachers, parents and educational coaches.

The application combines academic progress tracking,
educational communication and interactive learning tools
within a single mobile platform.

## Problem Definition

Students often use separate applications for study planning,
academic tracking, communication and learning activities.

EduCoach aims to bring these tools together and improve
communication between students, teachers and parents.

## Target Users

- Students
- Teachers
- Parents
- Educational coaches
- Platform administrators

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Supabase PostgreSQL
- Supabase Authentication
- Supabase Storage
- Capacitor 6
- Android Studio
- Git and GitHub
- Node.js Test Runner

## Key Features

- Role-based authentication and dashboards
- Student task management
- Academic result tracking
- Student, teacher and parent connections
- Classroom management
- Question-solving platform
- Messaging
- Private tutoring platform
- Digital notebooks
- EduStats: Study statistics
- EduVoice: Text-to-speech and voice recordings
- EduWorld: Study environments and focus timer
- EduArena: Quiz and competition system
- English learning activities
- EduMentor: Educational mentoring
- EduCareer: Career exploration
- EduBuddy: Contextual study assistant
- Admin Studio: Educational content management

## Architecture

EduCoach uses a modular client-server architecture.

The frontend is implemented using HTML, CSS and
Vanilla JavaScript.

Supabase provides authentication, persistent data storage,
database functions and file storage.

PostgreSQL Row Level Security policies and server-side
functions enforce application data access rules.

Capacitor packages the web application as an Android app.

## Project Structure

- app.js: Main application logic and navigation
- storage.js: Authentication and data management
- js/: Feature-specific JavaScript modules
- www/: Mobile application web assets
- supabase/migrations/: Database schema and security changes
- tests/: Automated project integrity tests
- docs/: Project documentation and test reports

## Setup and Run

### Requirements

- Node.js and npm
- Git
- Internet connection
- Android Studio for Android builds
- Access to the configured Supabase project

### Installation

Clone the repository:

    git clone -b feature/educoach-v2 https://github.com/altunzeynep/educoach.git

    cd educoach

Install dependencies:

    npm ci

### Browser Demo

    npx --yes http-server www -a 127.0.0.1 -p 5500 -c-1

Open http://127.0.0.1:5500 in a browser.

### Android Setup

If the Android platform directory is absent:

    npx cap add android

Synchronize application assets:

    npx cap sync android

Open Android Studio:

    npx cap open android

Use Android Studio to build and run the application.

The original local Android project may contain additional
platform-specific configuration that must be preserved or
reapplied when recreating the platform.

### Automated Tests

    npm test

## Testing

The project includes:

- 29 reported manual browser tests
- 10 reported Android device tests
- 6 automated project integrity tests

Detailed results are available in docs/TEST-REPORT.md.

## Security

- Supabase Authentication
- Role-based authorization
- Row Level Security
- Private file storage
- Server-side competition scoring
- Database constraints

The application is an academic prototype and has not
undergone a complete production security assessment.

## Future Improvements

- Automated global competitions
- Teacher-controlled classroom competitions
- Advanced difficulty levels
- AI-assisted educational content
- Expanded accessibility and localization
- Professional educator verification
- Production-level account and data management

Financial reward features are demonstrations and do not
represent a real payment processing service.

EduBuddy currently provides contextual guidance rather
than generative AI services.

## Development

Developed as a Mobile Application Development final project.

Developer: Zeynep Altun

University: Istanbul University

Department: Management Information Systems

AI-assisted development tools were used during the project.
Their use must be disclosed in accordance with the
course instructor's academic integrity requirements.
