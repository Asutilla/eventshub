<img src="public/images/eventshub-mark.svg" alt="EventsHub logo" width="64">

# EventsHub

EventsHub is a **full-stack, server-rendered web application for campus event management**. Student organizers plan events, campus admins review them, and attendees register and check in against the same event record.

## How it works

1. **Create a private event.** Start manually or describe an event to the AI assistant. For example, “Photography workshop for 30 students, ₱8,000” can produce a draft with requirements, unassigned tasks, and estimated costs. The organizer can revise the draft and fill in missing details before saving.
2. **Get campus approval.** The organizer submits the event when ready. A reviewer can approve it or request changes with feedback. The organizer can revise and resubmit the same event. Approval and opening registration are separate decisions; events created by verified campus admins are exempt from review.
3. **Coordinate the work.** Assign tasks, set deadlines, track allocations against the budget, and follow progress in the event workspace.
4. **Check attendees in.** When Checker opens, the organizer scans a ticket with a phone camera or USB webcam, verifies the attendee’s name, and confirms attendance. Name search is also available. Scanning a confirmed ticket again shows **Already checked in**.
5. **Report the results.** Review registrations and attendance, download a Word event report, or use the admin panel to examine attendance across campus events.

## Technology stack

| Layer | Technology | What it does |
|---|---|---|
| **Frontend** | HTML rendered from PHP views, CSS, vanilla JavaScript | Displays the calendar, planning wizard, task lists, assistant, and camera controls |
| **Backend** | PHP with CodeIgniter 4 (MVC) | Serves pages and JSON endpoints; enforces account permissions, review rules, and check-in validation |
| **Database** | MySQL via MySQLi | Stores accounts, events, budgets, tasks, review decisions, registrations, and attendance |
| **AI assistant** | OpenAI Responses API | Generates editable plans and answers planning questions. The API key stays on the server. |
| **QR scanning** | Browser camera API and ZXing | Decodes a ticket in the browser, then looks up its registration and attendance status on the server |
| **Tests** | PHPUnit and the Node.js test runner | Tests PHP behavior and browser-side JavaScript logic |

The frontend and backend ship together. CodeIgniter renders the initial page; JavaScript calls the backend when someone saves an event, assigns a task, or confirms a check-in. Running the app requires no separate frontend build or Node.js server.

## Run locally

Install **64-bit PHP** (8.3, 8.4, or 8.5 works with the locked runtime dependencies), **Composer**, and **MySQL**. Enable the `intl`, `mbstring`, `gd`, `mysqli`, and `zlib` PHP extensions. Enable `curl` for live AI requests.

1. From the project root, run `composer install`.
2. Start MySQL and create an empty database, for example `eventhub_db`.
3. On a fresh checkout, copy [`env`](env) to `.env` (`Copy-Item env .env` in PowerShell). If `.env` already exists, edit it rather than replacing it.
4. Set the local URL and database credentials in `.env`:

   ```ini
   CI_ENVIRONMENT = development
   app.baseURL = 'http://localhost:8080/'

   database.default.hostname = localhost
   database.default.database = eventhub_db
   database.default.username = your_mysql_user
   database.default.password = your_mysql_password
   database.default.DBDriver = MySQLi
   database.default.port = 3306
   ```

5. Create the tables and start the development server:

   ```sh
   php spark migrate
   php spark serve
   ```

Open [http://localhost:8080](http://localhost:8080). To use Laragon’s Apache instead, point the site’s document root at `public/` and set `app.baseURL` to that site’s URL. Apache does not require `php spark serve`.

> [!IMPORTANT]
> **Scanning on a phone over Wi-Fi:** Open EventsHub at an HTTPS address the phone can reach and trusts. A plain HTTP laptop IP can display the site while the browser still blocks camera access. Checker also needs a connection to the server to verify tickets and save attendance.

## Configure optional services

- **AI planning:** Set `OPENAI_API_KEY` in `.env`. To change the model, set `EVENT_ASSISTANT_MODEL`. Manual event creation and built-in quick answers work without an API key.
- **Email:** Configure SMTP for verification emails and QR tickets. For development, a local mail catcher such as Mailpit lets you inspect messages without sending them to real recipients.
- **Campus review:** To test the approval workflow, create a reviewer account, verify its email, then grant it review access from the project root:

  ```sh
  php spark events:reviewer grant reviewer@example.com
  ```

## Project layout

| Path | Contents |
|---|---|
| [`app/Views/`](app/Views/) | Page templates, layouts, and shared UI components |
| [`public/`](public/) | Web entry point, stylesheets, JavaScript, and images |
| [`app/Controllers/`](app/Controllers/) and [`app/Models/`](app/Models/) | Request handling, permissions, workflows, and database access |
| [`app/Libraries/`](app/Libraries/) | AI planning, email, ticket generation, and reporting |
| [`app/Database/Migrations/`](app/Database/Migrations/) and [`app/Commands/`](app/Commands/) | Database schema changes and administrative commands |
| [`tests/`](tests/) | PHP and JavaScript test suites |

## Run the tests

Run these from the project root. The JavaScript suite uses Node.js; it does not require an npm install.

```sh
composer test
node --test tests/js/*.test.cjs
```

The attendance and login workflow tests use MySQL transactions. To include them, configure `database.tests` in `.env` with the same connection fields as above, a **separate, disposable database**, and an empty `database.tests.DBPrefix`. With the default SQLite test connection, PHPUnit skips those tests.
