import { pgTable, text, integer, boolean, real, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const persons = pgTable("persons", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  nationalId: text("national_id"),
  age: integer("age"),
  gender: text("gender"),
  nationality: text("nationality"),
  address: text("address"),
  criminalRecord: text("criminal_record"),
  isFlagged: boolean("is_flagged").notNull().default(false),
  photoUrl: text("photo_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const detections = pgTable("detections", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  personId: uuid("person_id").references(() => persons.id, { onDelete: "set null" }),
  cameraId: text("camera_id").notNull(),
  cameraName: text("camera_name").notNull(),
  cameraLocation: text("camera_location").notNull(),
  detectionType: text("detection_type").notNull().default("person"),
  label: text("label"),
  confidence: real("confidence").notNull().default(0),
  bboxX: real("bbox_x"),
  bboxY: real("bbox_y"),
  bboxW: real("bbox_w"),
  bboxH: real("bbox_h"),
  plateNumber: text("plate_number"),
  vehicleType: text("vehicle_type"),
  vehicleColor: text("vehicle_color"),
  isFlagged: boolean("is_flagged").notNull().default(false),
  matched: boolean("matched").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const aiAnalyses = pgTable("ai_analyses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  detectionId: uuid("detection_id").notNull().references(() => detections.id, { onDelete: "cascade" }),
  analysisText: text("analysis_text").notNull(),
  modelUsed: text("model_used"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
