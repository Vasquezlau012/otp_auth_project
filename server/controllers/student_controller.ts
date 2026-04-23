import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { students } from "../models/students/db_model";
import { StudentInput } from "../models/students/student_model";
import { TRPCError } from "@trpc/server";

export class StudentController {
  /**
   * Obtener todos los estudiantes
   */
  static async getAll() {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }
      const result = await db.select().from(students);
      return result;
    } catch (error: any) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Error al obtener estudiantes: ${error.message}`,
      });
    }
  }

  /**
   * Obtener estudiante por ID
   */
  static async getById(studentId: number) {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }
      const result = await db
        .select()
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);

      if (result.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Estudiante no encontrado",
        });
      }

      return result[0];
    } catch (error: any) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Error al obtener estudiante: ${error.message}`,
      });
    }
  }

  /**
   * Crear nuevo estudiante
   */
  static async create(data: StudentInput) {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      const result = await db.insert(students).values({
        name: data.name,
        age: data.age,
        grade: data.grade,
      });

      // Obtener el estudiante creado
      const newStudent = await db
        .select()
        .from(students)
        .where(eq(students.id, result[0].insertId as number))
        .limit(1);

      return newStudent[0];
    } catch (error: any) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Error al crear estudiante: ${error.message}`,
      });
    }
  }

  /**
   * Actualizar estudiante
   */
  static async update(studentId: number, data: Partial<StudentInput>) {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      // Verificar que el estudiante existe
      const existing = await db
        .select()
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);

      if (existing.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Estudiante no encontrado",
        });
      }

      // Actualizar solo los campos proporcionados
      const updateData: any = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.age !== undefined) updateData.age = data.age;
      if (data.grade !== undefined) updateData.grade = data.grade;

      await db.update(students).set(updateData).where(eq(students.id, studentId));

      // Retornar el estudiante actualizado
      const updated = await db
        .select()
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);

      return updated[0];
    } catch (error: any) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Error al actualizar estudiante: ${error.message}`,
      });
    }
  }

  /**
   * Eliminar estudiante
   */
  static async delete(studentId: number) {
    try {
      const db = await getDb();
      if (!db) {
        throw new Error("Database not available");
      }

      // Verificar que el estudiante existe
      const existing = await db
        .select()
        .from(students)
        .where(eq(students.id, studentId))
        .limit(1);

      if (existing.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Estudiante no encontrado",
        });
      }

      await db.delete(students).where(eq(students.id, studentId));

      return {
        success: true,
        message: "Estudiante eliminado correctamente",
      };
    } catch (error: any) {
      if (error instanceof TRPCError) throw error;
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Error al eliminar estudiante: ${error.message}`,
      });
    }
  }
}
