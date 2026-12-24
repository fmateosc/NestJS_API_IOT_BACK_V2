// src/modules/auth/controllers/auth.controller.ts

import {
  Body,
  Controller,
  Get,
  Header,
  HttpException,
  HttpStatus,
  Logger,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from '../services/auth.service.js';
import { UsersService } from '../../users/services/users.service.js';
import { AuthDto } from '../dtos/auth.dto.js';
import { AuthResponse } from '../intefaces/auth.interface.js';
import { AccessLevelGuard } from '../guard/access-level.guard.js';
import { AuthGuard } from '../guard/auth.guard.js';
import { PublicAccess } from '../decorators/public.decorator.js';
import type { Request } from 'express';
import { authTemplates } from '../../providers/mail/templates/auth.templates.js';
import { LogsService } from '../../logs/services/logs.service.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

@Controller('auth')
@UseGuards(AuthGuard, AccessLevelGuard)
export class AuthController {
  private logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly logsService: LogsService,
  ) {}

  private extractClientIp(req: Request): string | null {
    const forwardedFor = req.headers['x-forwarded-for'];
    const raw = Array.isArray(forwardedFor)
      ? forwardedFor[0]
      : forwardedFor?.split(',')[0]?.trim() || req.ip;

    return raw ? raw.slice(0, 45) : null;
  }

  /**
   * @description Endpoint POST Público Principal. Orquesta las validaciones de acceso
   * (Hash Password vs Database, Banderas de Verificación de Email y Traba 2FA Activa).
   * @param {AuthDto} payload - Objeto Body JSON validado con credenciales `username` y `password`.
   * @returns {Promise<AuthResponse>} Firma JWT Final hidratada o Desvío lógico avisando que el MFA es Requerido.
   */
  @PublicAccess()
  @Post('login')
  async login(
    @Body() { username, password }: AuthDto,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    const ip = this.extractClientIp(req);
    const userValidate = await this.authService.validateUser(
      username,
      password,
    );
    if (!userValidate) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.login.failed',
        message: `Intento de inicio de sesión fallido para "${username}"`,
        username,
        ip,
        metadata: { reason: 'invalid_credentials' },
      });
      throw new HttpException(
        `Invalid username or password`,
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Feature: Bloquear si no ha verificado su correo
    if (!userValidate.isVerified) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.login.unverified',
        message: `Intento de inicio de sesión con cuenta no verificada (${userValidate.username})`,
        userId: userValidate.id,
        username: userValidate.username,
        ip,
        metadata: { reason: 'unverified_account' },
      });
      throw new HttpException(
        `Your account is not verified. Please check your email inbox to verify your account.`,
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Feature 2FA check
    if (userValidate.isTwoStepAuthEnabled) {
      await this.usersService.generateAndSendTwoStepCode(userValidate.id);
      await this.logsService.safeCreate({
        level: LOG_LEVEL.INFO,
        source: 'auth',
        action: 'auth.login.2fa_required',
        message: `Código de verificación 2FA enviado a ${userValidate.username}`,
        userId: userValidate.id,
        username: userValidate.username,
        ip,
      });
      return {
        requires2FA: true,
        userId: userValidate.id,
        message: 'Two-step verification code sent to your email.',
      };
    }

    const { password: _, ...userWithoutPassword } = userValidate;
    const jwt = await this.authService.generateJWT(userWithoutPassword);

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'auth',
      action: 'auth.login.success',
      message: `Inicio de sesión exitoso de ${userValidate.username}`,
      userId: userValidate.id,
      username: userValidate.username,
      ip,
    });

    return jwt;
  }

  /**
   * @description Endpoint POST de continuidad del Login Público. Recibe el código OTP de 6 dígitos
   * enviado por correo al usuario que posée el MFA 2FA activado, validando la integridad del Token de expiración fina.
   * @param {string} userId - UUID retenido temporalmente por el frontend desde el paso 1.
   * @param {string} code - OTP digitado por el humano.
   * @returns {Promise<AuthResponse>} Tupla JWT y Objeto final si el éxito es verificado.
   */
  @PublicAccess()
  @Post('verify-2fa')
  async verify2FA(
    @Body('userId') userId: string,
    @Body('code') code: string,
    @Req() req: Request,
  ): Promise<AuthResponse> {
    const ip = this.extractClientIp(req);
    if (!userId || !code) {
      throw new HttpException(
        'User ID and verification code are required',
        HttpStatus.BAD_REQUEST,
      );
    }

    const isValid = await this.usersService.verifyTwoStepCode(userId, code);
    if (!isValid) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.2fa.failed',
        message: 'Código de verificación 2FA inválido o expirado',
        userId,
        ip,
      });
      throw new HttpException(
        'Invalid or expired verification code',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const user = await this.usersService.findOneSimple(userId);
    const { password: _, ...userWithoutPassword } = user;
    const jwt = await this.authService.generateJWT(userWithoutPassword);

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'auth',
      action: 'auth.login.success',
      message: `Inicio de sesión exitoso con 2FA de ${user.username}`,
      userId: user.id,
      username: user.username,
      ip,
    });

    return jwt;
  }

  /**
   * @description Endpoint POST de Auxilio. Genera y transmite asíncronamente un nuevo OTP
   * si el usuario dejó expirar la ventana de 15 minutos de su 2FA previo al Login exitoso.
   * @param {string} userId - UUID retornado en el intento primario de Auth.
   * @returns {Promise<any>} Objeto Feed de estado para Feedback UI.
   */
  @PublicAccess()
  @Post('resend-2fa')
  async resend2FA(
    @Body('userId') userId: string,
    @Req() req: Request,
  ): Promise<{ status: boolean; message: string }> {
    if (!userId) {
      throw new HttpException('User ID is required', HttpStatus.BAD_REQUEST);
    }

    const ip = this.extractClientIp(req);
    const success = await this.usersService.generateAndSendTwoStepCode(userId);
    if (!success) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.2fa.resend_failed',
        message: 'Error al reenviar código 2FA: usuario no encontrado',
        userId,
        ip,
      });
      throw new HttpException(
        'User not found or error generating code',
        HttpStatus.NOT_FOUND,
      );
    }

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'auth',
      action: 'auth.2fa.resent',
      message: 'Código de verificación 2FA reenviado',
      userId,
      ip,
    });

    return {
      status: true,
      message: 'A new verification code has been sent to your email.',
    };
  }

  /**
   * @description Endpoint POST inicial del flujo "Olvidé mi contraseña".
   * Ingiere un correo y dispara asíncronamente (vía `UsersService`) el Template Link
   * con el Token criptográfico generado. Por diseño anti-Spam/Enumeration, nunca confiesa si el mail existe.
   * @param {string} email - Literal address objetivo.
   * @returns {Promise<any>} Status OK genérico afirmativo.
   */
  @PublicAccess()
  @Post('forgot-password')
  async forgotPassword(
    @Body('email') email: string,
    @Req() req: Request,
  ): Promise<{ status: boolean; message: string }> {
    if (!email) {
      throw new HttpException('Email is required', HttpStatus.BAD_REQUEST);
    }

    const host = req.get('host');
    const forwardedProto = req.headers['x-forwarded-proto'];
    const protocol = Array.isArray(forwardedProto)
      ? forwardedProto[0]
      : forwardedProto || req.protocol;

    // Smart URL Inference: If in production and host is local/missing or matches production domain
    let baseUrl = `${protocol}://${host}`;
    if (
      host &&
      (host.includes('api.iot.gammaautomations.es') ||
        (process.env.NODE_ENV === 'production' &&
          (host.includes('127.0.0.1') || host.includes('localhost'))))
    ) {
      baseUrl = 'https://api.iot.gammaautomations.es';
    }

    await this.usersService.generatePasswordResetToken(email, baseUrl);
    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'auth',
      action: 'auth.password_reset.requested',
      message: `Solicitud de restablecimiento de contraseña para "${email}"`,
      ip: this.extractClientIp(req),
      metadata: { email },
    });
    return {
      status: true,
      // Respondemos exitósamente siempre para evitar Username Enumeration
      message:
        'If an account exists for this email, a password reset link has been sent. Please check your Inbox and SPAM folder.',
    };
  }

  /**
   * @description Endpoint GET Renderizador (SSR UI) Webhook apuntado por el botón del Email de Recuperación.
   * Quema (Consume) el Token-URL original de inmediato e inyecta uno Dinámico-Nuevo hacia el
   * Formulario embebido HTML (Previene doble pulsación o expiraciones demoradas).
   * @param {string} token - Query Param Token HMAC1 original.
   * @returns {Promise<string>} Vista stringificada en crudo de HMTL Vanilla y CSS Embebido.
   */
  @PublicAccess()
  @Get('reset-password')
  @Header('Content-Type', 'text/html')
  async getResetPasswordPage(
    @Query('token') token: string,
    @Req() req: Request,
  ): Promise<string> {
    const host = req.get('host');
    let frontUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    // Smart URL Inference for Frontend
    if (
      host &&
      (host.includes('api.iothost.org') ||
        (process.env.NODE_ENV === 'production' &&
          (host.includes('127.0.0.1') || host.includes('localhost'))))
    ) {
      frontUrl = 'https://iothost.org';
    }
    const loginUrl = `${frontUrl}/auth/login`;

    if (!token) {
      return authTemplates.passwordResetResponse(
        false,
        'El token de seguridad es obligatorio.',
        loginUrl,
      );
    }

    try {
      const { userName, newToken } =
        await this.usersService.consumeAndRotateToken(token);
      return authTemplates.passwordResetForm(newToken, userName);
    } catch (error: any) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.password_reset.invalid_token',
        message: 'Intento de abrir enlace de restablecimiento inválido o expirado',
        ip: this.extractClientIp(req),
      });
      return authTemplates.passwordResetResponse(
        false,
        'El enlace de restablecimiento no es válido, ha expirado o ya fue abierto.',
        loginUrl,
      );
    }
  }

  /**
   * @description Form-Action POST accionado por el `getResetPasswordPage` interno.
   * Captura el Token quemado secundario y la contraseña digitada en el Form temporal
   * para re-hashear la base de datos por el servicio Users.
   * @param {string} token - Input Oculto quemado del Form.
   * @param {string} newPassword - Componente DOM input type password.
   * @returns {Promise<string>} Feedback HTML de éxito con botón para retornar a Vue.
   */
  @PublicAccess()
  @Post('reset-password')
  @Header('Content-Type', 'text/html')
  async resetPassword(
    @Body('token') token: string,
    @Body('newPassword') newPassword: string,
    @Req() req: Request,
  ): Promise<string> {
    const host = req.get('host');
    let frontUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    // Smart URL Inference for Frontend
    if (
      host &&
      (host.includes('api.iothost.org') ||
        (process.env.NODE_ENV === 'production' &&
          (host.includes('127.0.0.1') || host.includes('localhost'))))
    ) {
      frontUrl = 'https://iothost.org';
    }
    const loginUrl = `${frontUrl}/auth/login`;

    const ip = this.extractClientIp(req);
    try {
      await this.usersService.resetPasswordWithToken(token, newPassword);
      await this.logsService.safeCreate({
        level: LOG_LEVEL.INFO,
        source: 'auth',
        action: 'auth.password_reset.success',
        message: 'Contraseña restablecida mediante enlace de recuperación',
        ip,
      });
      return authTemplates.passwordResetResponse(
        true,
        'Tu contraseña se ha restablecido correctamente. Ya puedes iniciar sesión.',
        loginUrl,
      );
    } catch (error: any) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'auth',
        action: 'auth.password_reset.failed',
        message: `Fallo al restablecer contraseña: ${error?.message || 'error de validación'}`,
        ip,
      });
      return authTemplates.passwordResetResponse(
        false,
        error.message || 'No se pudo restablecer la contraseña. Error de validación.',
        loginUrl,
      );
    }
  }
}
