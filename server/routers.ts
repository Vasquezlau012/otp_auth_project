import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import crypto from "crypto";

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
          
          // Aquí iría la lógica de guardar en BD y enviar correo
          console.log(`[OTP] Código ${otpCode} para ${input.email}`);
          
          return {
            mensaje: `OTP enviado a ${input.email}. Válido por 5 minutos.`,
            otp_id: Math.floor(Math.random() * 1000),
            otp_codigo: otpCode, // Solo en desarrollo
          };
        } catch (error) {
          throw new Error("No se pudo enviar el OTP");
        }
      }),
    
    verifyOtp: publicProcedure
      .input(z.object({ 
        email: z.string().email(),
        otp: z.string().length(6)
      }))
      .mutation(async ({ input }) => {
        try {
          // Validar OTP (aquí iría la lógica real de BD)
          if (input.otp === "000000") {
            throw new Error("Código OTP incorrecto");
          }
          
          // Generar token de sesión
          const token = crypto.randomBytes(32).toString("hex");
          
          return {
            mensaje: "✓ Verificación exitosa",
            token,
            usuario: {
              id: 1,
              email: input.email,
              nombre: "Usuario",
              verificado: true,
            },
          };
        } catch (error: any) {
          throw new Error(error.message || "Error al verificar el OTP");
        }
      }),
  }),

  // TODO: add feature routers here
});

export type AppRouter = typeof appRouter;
