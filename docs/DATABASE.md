# 🗄️ Database Architecture (Prisma)

Our backend utilizes **Prisma ORM** with a **PostgreSQL** database. The schema is designed to enforce the 31-day sprint logic and track daily atomic habits.

## 👤 User Model (Authentication)

The `User` model is the central entity for authentication and multi-tenancy. All other user-specific entities (`Cycle`, `DailyLog`, and `PlannedAction`) are strictly linked to a user to ensure complete data isolation.

### Schema Definition

| Field | Type | Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id`, `@default(uuid())` | Unique identifier (UUID) for the user. |
| `email` | `String` | `@unique` | The user's unique email address, used for authentication. |
| `hashedPassword` | `String` | | Securely stored bcrypt password hash. |
| `createdAt` | `DateTime` | `@default(now())` | Timestamp indicating when the user was created. |
| `updatedAt` | `DateTime` | `@updatedAt` | Timestamp indicating when the user was last updated. |

### Relations

- **`cycles` (`Cycle[]`)**: One-to-many relationship with `Cycle`. A user can have multiple tracking sprints.
- **`logs` (`DailyLog[]`)**: One-to-many relationship with `DailyLog`. A user owns their daily logged progress.
- **`plans` (`PlannedAction[]`)**: One-to-many relationship with `PlannedAction`. A user owns their specific habit goals.

## 🗺️ Core Models

The database is built around 4 main entities:

1. **`HabitCategory` (The 8 Pillars):**
   - Represents the fundamental areas of life (Learning, Physical Health, Nutrition, etc.).
   - These are pre-seeded into the database and rarely change.

2. **`Cycle` (The Sprint):**
   - Represents the 31-day tracking period.
   - Contains a boolean `isActive` flag to query the current ongoing sprint.
   - New sprints store `startDate` as midnight UTC of the caller's local calendar day (`X-Timezone`, falling back to `UTC`) and `endDate` as `startDate + 31 days`. A sprint is active while its local day number is `<= 31`.

3. **`DailyLog` (The Day):**
   - Represents a single calendar day within a `Cycle`.
   - New logs store `date` as midnight UTC of the target calendar day. Existing records are matched by their UTC calendar date (`YYYY-MM-DD`), so no database migration is required.
   - Closing a day requires at least `3` different pillars planned for the next day (none on day `31`). A closed day with all `8` pillars planned counts as a **perfect day** (computed on read, not stored).
   - Acts as the container for all specific actions planned for that date.

4. **`PlannedAction` (The Specific Goals):**
   - The lowest level entity. Represents a user's specific written goal for a day (e.g., "Read 10 pages of Clean Code").
   - Ties together a `DailyLog` (when it happens) and a `HabitCategory` (what pillar it belongs to).
   - Contains the critical `isCompleted` boolean toggled by the frontend.


## 🛠️ Essential Commands

To interact with the database during development:

``` bash
# Apply schema changes to the database
npx prisma migrate dev --name <descriptive_name>

# Populate the database with the 8 default Habit Categories
npx prisma db seed

# Open the visual database viewer in your browser (http://localhost:5555)
npx prisma studio
```