import { int, mysqlTable, text, float, timestamp } from "drizzle-orm/mysql-core";

/**
 * Tabla de Estudiantes en la base de datos
 * Usando Drizzle ORM (alternativa a SQLAlchemy en TypeScript)
 */
export const students = mysqlTable("students", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  age: int("age").notNull(),
  grade: float("grade").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Student = typeof students.$inferSelect;
export type InsertStudent = typeof students.$inferInsert;
