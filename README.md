# Assignment & Submission Management System

A role-based full-stack web application for managing school assignments and student submissions.

## Features

- **Admin**: manage users, classes, subjects, teacher assignments, and student enrollments; view all assignments and submissions
- **Teacher**: create/edit/delete assignments (draft or published), view student submissions, grade with marks and feedback
- **Student**: view assignments for their enrolled class, submit answers before the deadline, update submissions (before deadline, if not graded), track submission status and marks

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind CSS, React Hook Form |
| Backend | ASP.NET Core 8 Web API, C# |
| Database | PostgreSQL + Entity Framework Core (Npgsql) |
| Auth | JWT Bearer tokens, BCrypt password hashing |
| Testing | xUnit, FluentAssertions, EF Core InMemory |
| API Docs | Swagger / OpenAPI |

## Project Structure

```
AssignmentApp/
├── backend/
│   ├── src/
│   │   ├── Controllers/       # AuthController, AdminController, TeacherController, StudentController
│   │   ├── Data/              # AppDbContext, DbSeeder
│   │   ├── DTOs/              # Request/response records
│   │   ├── Helpers/           # JwtHelper
│   │   ├── Models/            # User, Class, Subject, Assignment, Submission
│   │   ├── Program.cs
│   │   └── appsettings.json
│   ├── tests/
│   │   └── SubmissionTests.cs
│   └── AssignmentApp.sln
└── frontend/
    └── src/
        ├── app/
        │   ├── login/
        │   └── dashboard/
        │       ├── admin/
        │       ├── teacher/
        │       └── student/
        ├── components/
        ├── lib/               # api.ts, auth.ts
        └── types/             # TypeScript DTOs
```

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/)
- [PostgreSQL 15+](https://www.postgresql.org/download/)

## Setup Instructions

### 1. Clone and navigate

```bash
git clone <your-repo-url>
cd AssignmentApp
```

### 2. Backend setup

```bash
cd backend/src

# Copy and edit config
cp .env.example appsettings.Development.json
# Edit appsettings.json — update the DB connection string and JWT secret

# Restore packages
dotnet restore

# Run (auto-migrates and seeds the database on first run)
dotnet run
```

The API will start at `http://localhost:5000`.  
Swagger UI: `http://localhost:5000/swagger`

### 3. Database setup

The app auto-runs EF Core migrations and seeds demo data on startup. No manual SQL needed.

To create migrations manually (if you modify models):

```bash
cd backend/src
dotnet ef migrations add <MigrationName>
dotnet ef database update
```

### 4. Frontend setup

```bash
cd frontend

# Copy env
cp .env.example .env.local

# Install dependencies
npm install

# Run dev server
npm run dev
```

The app will be at `http://localhost:3000`.

### 5. Run tests

```bash
cd backend/tests
dotnet test
```

## Demo Credentials

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@school.com       | Admin@123   |
| Teacher | teacher@school.com     | Teacher@123 |
| Student | student@school.com     | Student@123 |

## Assumptions

- A student can only submit once per assignment (duplicates are rejected with HTTP 409)
- Students can update their submission only before the deadline AND only if it hasn't been graded
- Draft assignments are invisible to students; only Published ones appear
- Teachers can only create assignments for subjects they are assigned to by an Admin
- JWT tokens expire after 12 hours
- The Admin uses the `/auth/register` endpoint (requires Admin JWT) to create new users

## Known Limitations

- File attachment support for submissions is not implemented (text-only answers)
- No email notifications for deadlines or grading
- Pagination not implemented on list endpoints
- Frontend does not have a dedicated subject management page (Admin manages subjects via API/Swagger)
