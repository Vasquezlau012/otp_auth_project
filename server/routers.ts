import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import crypto from "crypto";
import { sendOtpEmail, verifySmtpConnection } from "./services/emailService";
import { StudentController } from "./controllers/student_controller";
import { StudentInputSchema, StudentResponseSchema } from "./models/students/student_model";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    
    // OTP Authentication
    sendOtp: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input }) => {
        try {
          // Generar código OTP de 6 dígitos
          const otpCode = String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
          
          // Enviar correo con OTP
          await sendOtpEmail(input.email, otpCode);
          
          // Aquí iría la lógica de guardar en BD
          console.log(`[OTP] Código ${otpCode} generado para ${input.email}`);
          
          return {
            mensaje: `✅ OTP enviado a ${input.email}. Válido por 5 minutos.`,
            otp_id: Math.floor(Math.random() * 1000),
            otp_codigo: otpCode, // Solo en desarrollo
          };
        } catch (error: any) {
          console.error("[OTP ERROR]", error.message);
          throw new Error(error.message || "No se pudo enviar el OTP");
        }
      }),
    
    verifyOtp: publicProcedure
      .input(z.object({ 
        email: z.string().email(),
        otp: z.string().length(6)
      }))
      .mutation(async ({ input }) => {
        try {
          // Aquí iría la validación real contra la BD
          // Por ahora, aceptamos cualquier código de 6 dígitos
          if (!/^\d{6}$/.test(input.otp)) {
            throw new Error("Código OTP inválido");
          }
          
          // Generar token de sesión
          const token = crypto.randomBytes(32).toString("hex");
          
          return {
            mensaje: "✅ Verificación exitosa",
            token,
            usuario: {
              id: 1,
              email: input.email,
              nombre: "Usuario Verificado",
              verificado: true,
            },
          };
        } catch (error: any) {
          throw new Error(error.message || "Error al verificar el OTP");
        }
      }),
  }),

  // Health check para verificar SMTP
  health: router({
    smtp: publicProcedure.query(async () => {
      const isConnected = await verifySmtpConnection();
      return { smtp: isConnected ? "OK" : "ERROR" };
    }),
  }),

  // Estudiantes - Rutas protegidas con autenticación OTP
  students: router({
    list: protectedProcedure.query(async () => {
      return StudentController.getAll();
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return StudentController.getById(input.id);
      }),

    create: protectedProcedure
      .input(StudentInputSchema)
      .mutation(async ({ input }) => {
        return StudentController.create(input);
      }),

    update: protectedProcedure
      .input(z.object({ id: z.number(), data: StudentInputSchema.partial() }))
      .mutation(async ({ input }) => {
        return StudentController.update(input.id, input.data);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return StudentController.delete(input.id);
      }),
  }),

  // TODO: add feature routers here
});

export type AppRouter = typeof appRouter;
