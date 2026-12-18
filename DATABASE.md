# ApplyFlow – Database Architecture (MongoDB Atlas + Mongoose)

## Connection Strategy
- Uses a cached Mongoose connection (`src/lib/db/connect.ts`) stored on `globalThis.__mongooseCache`.
- `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000` for Vercel serverless compatibility.
- All timestamps stored in UTC; date-only inputs (e.g., `appliedAt`, `deadlineAt`) are normalized consistently.

## Collections & Indexes

1. **users**
   - Fields: `name`, `email` (unique, lowercase), `passwordHash`, `emailVerified`, `image`, `phone`, `linkedinUrl`, `githubUrl`, `portfolioUrl`, `preferences` (theme, timezone, currency, dateFormat, dailyGoal, defaultView, followUpIntervalDays, workingDays, notificationPrefs, reminderRules), `skills` (`[{ name, level }]`), `tokenVersion` (for session invalidation).
   - Indexes: `{ email: 1 }` (unique).

2. **verificationtokens** & **passwordresettokens**
   - Fields: `userId`, `email`, `tokenHash` (SHA-256), `expiresAt`, `usedAt`.
   - Indexes: `{ tokenHash: 1 }`, `{ expiresAt: 1 }` (TTL).

3. **ratelimits**
   - Persistent distributed rate limiting for auth routes.
   - Fields: `key`, `count`, `resetAt`.
   - Indexes: `{ key: 1 }` (unique), `{ resetAt: 1 }` (TTL).

4. **applications**
   - Fields: `userId`, `companyName`, `companyWebsite`, `jobTitle`, `jobUrl`, `normalizedJobUrl`, `jobRefId`, `jobDescription`, `location`, `country`, `workMode`, `jobType`, `jobSource`, `requiredExperience`, `requiredSkills`, `deadlineAt`, `priority`, `status`, `appliedAt`, `expectedSalary`, `offeredSalary`, `salaryCurrency`, `salaryPeriod`, `noticePeriod`, `resumeVersionId`, `resumeVersionSnapshot`, `coverLetter`, `contactId`, `nextFollowUpAt`, `notes`, `tags`, `isArchived`, `deletedAt`, `hadResponse`, `hadInterview`, `hadOffer`, `firstResponseAt`.
   - Indexes:
     - `{ userId: 1, status: 1, deletedAt: 1, isArchived: 1 }`
     - `{ userId: 1, appliedAt: -1 }`
     - `{ userId: 1, companyName: 1 }`
     - `{ userId: 1, normalizedJobUrl: 1 }`
     - `{ userId: 1, updatedAt: -1 }`

5. **activities**
   - Fields: `userId`, `applicationId`, `type`, `description`, `previousValue`, `newValue`, `metadata`.
   - Indexes: `{ userId: 1, applicationId: 1, createdAt: -1 }`.

6. **followups**
   - Fields: `userId`, `applicationId`, `contactId`, `companyName`, `jobTitle`, `type`, `dueAt`, `method`, `status` (`Pending`, `Completed`, `Cancelled`), `notes`, `responseReceived`, `completedAt`, `ruleKey`.
   - Indexes: `{ userId: 1, status: 1, dueAt: 1 }`, `{ userId: 1, applicationId: 1 }`.

7. **interviews**
   - Fields: `userId`, `applicationId`, `companyName`, `jobTitle`, `round`, `type`, `startAt`, `endAt`, `timezone`, `interviewerName`, `interviewerEmail`, `meetingUrl`, `location`, `prepNotes`, `questionsAsked`, `experience`, `result`, `nextAction`, `status`.
   - Indexes: `{ userId: 1, startAt: 1 }`, `{ userId: 1, applicationId: 1 }`.

8. **contacts**
   - Fields: `userId`, `fullName`, `company`, `designation`, `email`, `phone`, `linkedinUrl`, `companyWebsite`, `careerPage`, `lastContactAt`, `nextContactAt`, `notes`.
   - Indexes: `{ userId: 1, company: 1 }`, `{ userId: 1, fullName: 1 }`.

9. **documents**
   - Fields: `userId`, `name`, `type`, `version`, `externalUrl`, `description`, `isDefault`, `deletedAt`.
   - Indexes: `{ userId: 1, type: 1 }`.

10. **emailtemplates**
    - Fields: `userId`, `key`, `name`, `subject`, `body`, `isCustom`.
    - Indexes: `{ userId: 1, key: 1 }`.

11. **interviewquestions**
    - Fields: `userId`, `question`, `answer`, `topic`, `difficulty`, `company`, `interviewId`, `notes`.
    - Indexes: `{ userId: 1, topic: 1 }`.

12. **notifications**
    - Fields: `userId`, `type`, `title`, `message`, `link`, `dedupeKey`, `readAt`.
    - Indexes: `{ userId: 1, readAt: 1, createdAt: -1 }`, `{ userId: 1, dedupeKey: 1 }`.

13. **reminderlogs**
    - Idempotent log for Vercel Cron email reminders so retries never send duplicate emails.
    - Fields: `userId`, `dedupeKey`, `channel`, `status`, `sentAt`, `error`.
    - Indexes: `{ dedupeKey: 1 }` (unique), `{ sentAt: 1 }`.
