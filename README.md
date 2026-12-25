<div align="center">

<img src="assets/images/buddy/edu-buddy-cherry.webp" alt="EduBuddy — EduCoach learning companion" width="150">

# EduCoach

### Learn with purpose. Grow with confidence.

**A connected mobile learning environment for students, families, teachers and education coaches.**

<p>
  <img alt="Platform: Android" src="https://img.shields.io/badge/Platform-Android-27734F?style=flat-square&logo=android&logoColor=white">
  <img alt="Capacitor 6" src="https://img.shields.io/badge/Capacitor-6-315EEB?style=flat-square&logo=capacitor&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES6%2B-F2C94C?style=flat-square&logo=javascript&logoColor=202020">
  <img alt="Supabase" src="https://img.shields.io/badge/Backend-Supabase-167D5A?style=flat-square&logo=supabase&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/Database-PostgreSQL-35668C?style=flat-square&logo=postgresql&logoColor=white">
</p>

**Mobile Application Development · Final Project**  
Istanbul University · Management Information Systems  
Developed by **Zeynep Altun**

[Overview](#overview) · [Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started) · [Testing](#testing-and-validation)

</div>

---

## Overview

Learning is rarely confined to a single place. Students use separate tools to plan their day, record their notes, revise for examinations, ask for help and communicate with educators. Parents and teachers often face a similar problem: understanding a student's progress without a consistent view of their learning journey.

**EduCoach brings these experiences together.**

The application combines personal study management, academic progress tracking, educational communication, focused study rooms, practice exercises and question support in a role-based mobile experience.

EduCoach is designed around a simple idea: students should spend less time organizing the tools they use to learn and more time actually learning.

### Who is it for?

| User | Purpose |
| --- | --- |
| Students | Organize learning, track academic progress, practise and ask for support. |
| Parents | Follow the progress of linked students and communicate with their educators. |
| School teachers | Manage classes, assignments, announcements, assessments and student feedback. |
| Private lesson learners and tutors | Discover or publish lesson listings and communicate about lesson requests. |
| Question-solving students and coaches | Share questions and receive subject-specific explanations through a dedicated learning area. |

> EduCoach is a course project, not an accredited educational institution or a commercial tutoring/payment service.

## Features

### A personal academic workspace

- **Student dashboard:** Study history, daily motivation, study streaks, completed tasks and progress indicators.
- **Study planner:** Organize academic tasks and follow daily and weekly learning goals.
- **Lessons and curriculum:** Explore subjects, track topic progress and identify areas that need revision.
- **Exam tracking:** Record practice-exam results, review performance and follow academic development.
- **Digital notebooks:** Create subject notebooks, write notes, draw on digital pages and manage supported media.

### Learn in your own way

<table>
<tr>
<td width="50%" valign="top">

**EduWorld — Focused study**

Choose a virtual study room, use an elapsed-time stopwatch or a Pomodoro timer, and record focused study time. The module also includes 21 bundled background audio tracks, with playback, volume, shuffle and repeat controls.

</td>
<td width="50%" valign="top">

**EduVoice — Listen and revise**

Turn supported notes, documents and images into a listening experience using text extraction and speech synthesis. Supported file types and device capabilities determine what can be read.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**EduArena — Challenge yourself**

Individual knowledge practice, subject-based questions and revision-oriented activities. Teacher-created class assessments are a separate learning flow.

</td>
<td width="50%" valign="top">

**EduEnglish — Vocabulary practice**

Practise English words through interactive activities, level-based content and feedback.

</td>
</tr>
<tr>
<td width="50%" valign="top">

**Learning Memory — Make knowledge stick**

Create information cards, record difficult questions and revisit material through active recall.

</td>
<td width="50%" valign="top">

**EduBuddy — A friendly study companion**

A distinctive crow mascot with contextual encouragement, greetings and in-app reminders designed to make learning feel less solitary.

</td>
</tr>
</table>

<div align="center">
<img src="assets/images/ortam1.png" alt="EduWorld study room artwork" width="46%">
<img src="assets/images/ortam2.png" alt="EduWorld alternative study room artwork" width="46%">
<p><sub>EduWorld room artwork — two examples of the application's immersive study environments.</sub></p>
</div>

### Connected learning

- **Parent–student linking:** A relationship-based workflow allows families to follow authorized student information.
- **Parent Academy (Veli Akademisi):** Browse short educational guidance on communication, study routines, exam periods and technology use.
- **Class management:** Teachers can organize classes, communicate announcements, assign work and provide feedback.
- **Class assessments:** A teacher-created assessment flow is supported by the class-exam database migration.
- **Educational messaging:** Students, families and educators can communicate within the permitted account relationships.
- **Private tutoring:** Search lesson listings, apply filters, submit requests and communicate with tutors.
- **Question-solving centre:** Submit a written or photo-based question, review a coach's explanation, continue a question-specific conversation and save selected questions to an archive.
- **Coach profiles:** A coach can manage their introduction, education information and subject branches.

The application separates private school communication from the shared question-solving pool. The two flows are not treated as interchangeable sources of personal student data.

## Design philosophy

EduCoach aims to make a complex educational workspace approachable through a clear visual hierarchy, consistent interaction patterns and responsive layouts.

- **Warm academic identity:** Burgundy, cream, gold and warm neutrals form the main brand palette.
- **Purposeful module themes:** The question-solving centre uses mint, sky blue and soft yellow to establish a calm, distinct learning experience.
- **Readability:** DM Sans and Plus Jakarta Sans, clear labels, generous spacing and visible interaction states.
- **Responsive design:** Layouts are adapted for desktop previews and mobile portrait screens.
- **Personal character:** EduBuddy and themed study rooms create a recognizable identity rather than a generic dashboard.

## Technology stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Interface | HTML5, CSS3 | Semantic UI, responsive layouts, themes and visual states |
| Application logic | Vanilla JavaScript (ES6+) | State, navigation, validation, rendering and module interactions |
| Mobile runtime | Capacitor 6 | Packaging the web application in an Android native container |
| Android build | Android SDK, Gradle, JDK | Android project compilation and APK generation |
| Backend | Supabase | Authentication, data access, storage and realtime services |
| Database | PostgreSQL | Relational education data and server-side functions |
| Data security | PostgreSQL RLS | Restricting data access according to identity and relationships |
| Testing | Node.js built-in test runner | Automated project-integrity and source checks |
| Version control | Git and GitHub | Development history, feature branches and backups |

## Architecture

EduCoach follows a modular, hybrid architecture. Rather than introducing a heavyweight frontend framework, the project uses JavaScript modules and shared rendering functions to keep application logic understandable. Capacitor hosts the same web assets inside the Android application.

The application uses a centralized in-memory state for navigation and interface data. Supabase is the source of truth for cloud-backed educational records; device storage is used for selected local preferences and features.

```mermaid
flowchart TD
    A["Student · Parent · Teacher · Coach"] --> B["EduCoach UI<br/>HTML + CSS + JavaScript"]
    B --> C["Application State<br/>Navigation and Render Functions"]
    C --> D["Learning Modules<br/>Planner · Notes · Practice · Communication"]
    D --> E["Supabase Client"]
    E --> F["Authentication"]
    E --> G["PostgreSQL<br/>RLS + Server-side Functions"]
    E --> H["Private Media Storage"]
    E <--> I["Realtime Updates"]
    J["Capacitor Android Runtime"] --- B
    G --> K["Authorized Educational Records"]
```

### Project organization

```text
educoach-app/
├── android/                 # Capacitor Android project and Gradle build
├── assets/                  # Brand identity, images, fonts and supporting assets
├── css/                     # Feature-specific stylesheets and UI themes
├── js/                      # Educational modules and UI behavior
├── supabase/
│   └── migrations/          # PostgreSQL schema, security and feature migrations
├── tests/                   # Automated project checks
├── www/                     # Mobile runtime web assets
├── index.html               # Web application entry
├── app.js                   # Core application, navigation and state
├── storage.js               # Supabase client and data management
├── config.js                # Client configuration
├── capacitor.config.json    # Mobile app configuration
└── package.json              # Node dependencies and test command
```

The root sources and the corresponding mobile assets in `www/` should remain synchronized. Capacitor packages `www/`, not the source root.

### Data model

The database organizes the relationships needed for an educational platform instead of storing everything as a single unstructured collection.

| Domain | Representative tables |
| --- | --- |
| Accounts | `profiles` |
| Academic progress | `tasks`, `exam_results`, `study_sessions` |
| Notebooks | `notebooks`, `notebook_pages` |
| School and family relationships | `parent_student_links`, `student_teachers`, `classes`, `class_members` |
| Assignments and communication | `assignments`, `messages`, `class_announcements`, `coach_notes` |
| Private tutoring | `tutoring_listings`, `tutoring_requests` |
| Question solving | `questions`, `question_threads`; private teacher questions remain in `questions_pool` |

### Security and privacy

- Supabase Auth provides authenticated user identity.
- Row-level security policies are designed to restrict database reads and writes by role, ownership and approved relationships.
- Sensitive operations use server-side validation rather than relying exclusively on interface restrictions.
- Question images use private storage and authorized access.
- Production database credentials and service-role keys must never be distributed in application code.

The repository contains schema and security migrations, not a dump of private student records. A thorough production security audit remains outside the scope of this academic project.

## Getting started

### Prerequisites

- Git
- Node.js and npm
- Python 3 for the local browser preview
- An Android SDK and Android Studio for the native Android build
- A compatible JDK (typically JDK 17 for the Capacitor 6 / Android Gradle Plugin 8 toolchain)
- A configured Supabase project, or access to the development backend

### 1. Clone the project

The current version is on the `main` branch.

```bash
git clone https://github.com/altunzeynep/educoach.git
cd educoach
npm ci
```

If using the downloaded source ZIP, extract it, open the extracted project directory and start from `npm ci`. If the dependency lockfile is unavailable, use `npm install` instead.

### 2. Configure the backend

An existing, valid configuration can be reused if it is provided and authorized. For a separate development backend, create a Supabase project and configure the application with that project's URL and client-safe public/anon key.

The client configuration in `config.js` follows this structure:

```javascript
window.EDUCOACH_CONFIG = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  key: "YOUR_ANON_KEY"
};
```

Keep the corresponding `www/config.js` synchronized. Never place a Supabase service-role key, database password or other privileged credentials in either file.

Apply the migrations under `supabase/migrations/` in timestamp order to a new backend, using the project's database prerequisites. For an existing backend, apply only migrations that have not already been deployed. Configure Auth and private storage according to the project requirements.

### 3. Run the browser preview

```bash
py -3 -m http.server 5513 --bind 127.0.0.1 --directory www
```

Open the following address in your browser:

```text
http://127.0.0.1:5513/index.html?app-preview=1
```

> On Windows, the command above requires Python 3. On macOS/Linux, use `python3 -m http.server 5513 --bind 127.0.0.1 --directory www`. The `app-preview=1` parameter is important: it selects the application experience rather than the older promotional web entry. Opening `index.html` directly from the file system is not the recommended way to run the project. The browser preview is not an installed native iOS application.

### 4. Build the Android APK

From the project root:

```bash
npx cap sync android
```

On Windows (PowerShell):

```powershell
cd android
.\gradlew.bat --no-daemon assembleDebug
```

On macOS or Linux:

```bash
cd android
./gradlew assembleDebug
```

The generated debug APK is located at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Alternatively, open the native project in Android Studio:

```bash
npx cap open android
```

You can install the debug APK on a compatible Android device or use an Android emulator. An APK is not installable on an iPhone. App Store and Google Play publication are not part of this project's current delivery scope.

## Testing and validation

The project includes a Node.js automated test script:

```bash
npm test
```

The following checks passed on **25 December 2026** (commit `77a1d7c`):

| Automated check | Result |
| --- | --- |
| Core application files exist | Passed |
| Application JavaScript syntax | Passed |
| Source modules match mobile application modules | Passed |
| Local JavaScript references exist in mobile HTML | Passed |
| Required Capacitor dependencies are declared | Passed |
| Android manifest exists | Passed |
| Application entry card images exist | Passed |

**Result: 7 tests passed, 0 failed.**

Manual browser and Android device results from **14 December 2026** are recorded in [docs/TEST-REPORT.md](docs/TEST-REPORT.md). They predate later changes to the application.

Android asset synchronization and debug APK generation succeeded on **25 December 2026** following the inclusion of the new audio assets. Local HTTP checks returned status 200 for two sample audio files; playback across all 21 tracks has not been independently verified. The app-preview entry was also successfully opened in an iPhone browser for a mobile layout check. This browser preview does not constitute a native iOS build or comprehensive Android device testing.

The automated checks confirm project integrity; they do **not** establish that every user flow, database policy or native device feature has been fully tested.

### Functional validation checklist for the current version

- [ ] Sign up, sign in and sign out using each relevant account type.
- [ ] Create a task and verify the change persists after reopening.
- [ ] Create or reopen a notebook.
- [ ] Confirm authorized parent–student and teacher–student relationships.
- [ ] Test teacher-created class assessments.
- [ ] Submit a question as a student and complete the answer flow as a coach.
- [ ] Check empty states, invalid inputs and network error messages.
- [ ] Verify EduArena and EduEnglish practice flows.
- [ ] Check EduWorld timer modes, audio playback, volume, shuffle and repeat on the current build.
- [ ] Install and exercise the current APK on an Android device or emulator.
- [ ] Rebuild and repeat tests after final delivery changes.

This checklist tracks remaining end-to-end verification rather than claiming unrecorded results.

## Development workflow

EduCoach was developed incrementally through feature work, interface revisions, backend improvements and testing.

At commit **`77a1d7c`** (25 December 2026), the `main` branch contained **75 commits**.

| Branch | Role |
| --- | --- |
| `main` | Current version of the application |
| `feature/educoach-v2` | Application development and UI improvements, merged into `main` or superseded by it |
| `feature/backend-security` | Backend security work |
| `backup/v1.0-before-refactor` | Earlier version backup |
| `backup/v2-before-redesign` | Redesign checkpoint |

To obtain the current commit count of the version you are reviewing:

```bash
git rev-list --count HEAD
```

The count above is a dated checkpoint, not a live counter. It may increase as documentation and final delivery changes are committed.

## Roadmap and limitations

EduCoach's future development could include:

- Broader, reviewed question banks and improved revision recommendations.
- Additional device testing, accessibility improvements and internationalization.
- More comprehensive automated end-to-end tests and backend security validation.
- Improved document extraction and native speech capabilities.
- Production readiness, signed release builds and wider distribution.

Some interactions are local or use demonstration data. In particular, the question-solving module includes simulated TRY-denominated coach earnings, difficulty-based rates, peak-hour bonuses, and student ratings. No real funds are transferred, no bank details are collected, and actual payouts are disabled. EduBuddy is an in-app companion; it is not presented as a fully integrated general-purpose AI assistant.

## Academic context and credits

**EduCoach** is a Mobile Application Development final project by **Zeynep Altun**, a Management Information Systems student at Istanbul University.

The project emphasizes mobile development, modular architecture, relational data management, secure role-based workflows, iteration and Git-based project management.

AI assistance was used during implementation, visual development, troubleshooting and documentation. The student is responsible for reviewing, understanding, testing and explaining the submitted code and for complying with the course's academic-integrity and AI-use rules.

### Technologies and reference documentation

- [Capacitor](https://capacitorjs.com/) — hybrid mobile runtime and Android tooling.
- [Supabase](https://supabase.com/docs) — authentication, data access, storage and realtime services.
- [PostgreSQL](https://www.postgresql.org/docs/) — relational database documentation.
- [Android Developers](https://developer.android.com/) — Android build and platform documentation.
- [Node.js](https://nodejs.org/) — development and testing runtime.
- [Fontsource](https://fontsource.org/) — DM Sans and Plus Jakarta Sans fonts.

The project uses openly distributed dependencies and original EduCoach branding. Product screenshots and presentation materials are prepared separately for the course submission.

---

<div align="center">

**Small steps. Real progress. A stronger learning journey.**

EduCoach · Zeynep Altun · 2026

</div>
