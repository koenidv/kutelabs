import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core"

const time = () => timestamp({ withTimezone: true })

//#region Better Auth, the keys have to match its models: https://www.better-auth.com/docs/concepts/database

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  createdAt: time().notNull().defaultNow(),
  updatedAt: time().notNull().defaultNow(),
})

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" })

export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    userId: userId(),
    token: text().notNull().unique(),
    expiresAt: time().notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: time().notNull().defaultNow(),
    updatedAt: time().notNull().defaultNow(),
  },
  table => [index("session_user").on(table.userId)]
)

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    userId: userId(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: time(),
    refreshTokenExpiresAt: time(),
    scope: text(),
    password: text(),
    createdAt: time().notNull().defaultNow(),
    updatedAt: time().notNull().defaultNow(),
  },
  table => [index("account_user").on(table.userId)]
)

export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: time().notNull(),
    createdAt: time().notNull().defaultNow(),
    updatedAt: time().notNull().defaultNow(),
  },
  table => [index("verification_identifier").on(table.identifier)]
)

//#region Progress, deleted together with the user

export const completedChallenges = pgTable(
  "completed_challenges",
  {
    id: integer().generatedAlwaysAsIdentity().primaryKey(),
    userId: userId(),
    challengeId: varchar().notNull(),
    completedAt: date().notNull().defaultNow(),
  },
  table => [uniqueIndex("user_challenge_unique").on(table.userId, table.challengeId)]
)
