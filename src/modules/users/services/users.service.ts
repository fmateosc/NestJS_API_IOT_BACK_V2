//src/modules/users/services/users.service.ts

import {
  forwardRef,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsersEntity } from '../entities/users.entity.js';
import { UserDto } from '../dtos/user.dto.js';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';
import { ACCESS_LEVEL, USER_ORIGIN } from '../../../constants/index.js';
import { IUserInfo } from '../../auth/intefaces/auth.interface.js';
import { PaginationDto } from '../../../common/dtos/pagination.dto.js';
import { UpdateUserDto } from '../dtos/update.user.dto.js';
import { PasswordUserDto } from '../dtos/update.password.user.dto.js';
import { AuthService } from '../../auth/services/auth.service.js';
import type { WrapperType } from '../../../common/types/wrapper.type.js';
import { MailService } from '../../providers/mail/mail.service.js';
import { LogsService } from '../../logs/services/logs.service.js';
import { LOG_LEVEL } from '../../../constants/logs.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UsersEntity)
    private readonly usersRepository: Repository<UsersEntity>,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: WrapperType<AuthService>,
    private readonly mailService: MailService,
    private readonly logsService: LogsService,
  ) {}

  /**
   * @description Orquesta la creación de un nuevo usuario en la base de datos, encriptando su contraseña
   * y determinando automáticamente su nivel de acceso (Admin o Root) dependiente del Origen (Web o Backend).
   * También emite correos de verificación de cuenta y genera reglas ACL si el usuario es Admin.
   * @param {UserDto} newUserData - Payload validado que contiene los datos personales y credenciales base del usuario.
   * @param {string} origin - Identificador enumerado del procedencia de creación (Ej. Creado por Web App o Sistema Script).
   * @returns {Promise<{ status: boolean, message: string, user: UsersEntity }>} Mensaje de éxito o retroalimentación y la entidad salvada.
   */
  public async createNewUser(
    newUserData: UserDto,
    origin: string,
    baseUrl?: string,
  ): Promise<{
    status: boolean;
    message: string;
    user: UsersEntity;
  }> {
    // Step 1: Check if user already exists to avoid redundant processing and early exit
    const existingUserCheck = await this.usersRepository.findOne({
      where: [
        { username: newUserData.username },
        { userEmail: newUserData.userEmail },
      ],
    });

    if (existingUserCheck) {
      const conflictField =
        existingUserCheck.username === newUserData.username
          ? 'username'
          : 'email';
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'users',
        action: 'users.create.conflict',
        message: `Registro rechazado: ${conflictField} ya existe (${newUserData.username})`,
        username: newUserData.username,
        metadata: { conflictField, origin },
      });
      throw new HttpException(
        `Error en el registro: ya existe un usuario con este ${conflictField}.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    // hash the password and create token
    const saltRounds = Number(process.env.HASH_SALT) || 10;
    const verificationToken = randomBytes(32).toString('hex');

    const [hasehdPassword, userToken] = await Promise.all([
      bcrypt.hash(newUserData.password, saltRounds),
      randomBytes(20).toString('hex'),
    ]);

    // determine the access
    if (origin === USER_ORIGIN.WEB) {
      newUserData.isSuperuser = false;
      newUserData.userAccess = ACCESS_LEVEL.ADMIN;
    }

    // validate access and user type
    if (
      newUserData.isSuperuser === undefined &&
      newUserData.userAccess !== undefined
    ) {
      newUserData.isSuperuser = newUserData.userAccess === ACCESS_LEVEL.ROOT;
    } else if (
      newUserData.userAccess === undefined &&
      newUserData.isSuperuser !== undefined
    ) {
      newUserData.userAccess = newUserData.isSuperuser
        ? ACCESS_LEVEL.ROOT
        : ACCESS_LEVEL.ADMIN;
    } else if (
      newUserData.userAccess === undefined &&
      newUserData.isSuperuser === undefined
    ) {
      // default values
      newUserData.userAccess = ACCESS_LEVEL.ADMIN;
      newUserData.isSuperuser = false;
    }

    // Users generated directly by the root/admin system don't need email confirmation
    const isAutoVerified = origin === USER_ORIGIN.ROOT;

    // create the user entity
    const newUser = this.usersRepository.create({
      ...newUserData,
      password: hasehdPassword,
      userToken,
      userOrigin: origin,
      verificationToken,
      isVerified: isAutoVerified,
    });

    let savedUser: UsersEntity;

    try {
      // Step 2: Save to DB. If this fails, the flow stops here before sending emails or creating rules.
      savedUser = await this.usersRepository.save(newUser);
    } catch (error: any) {
      // Catch TypeORM/Postgres unique violations (code 23505) just in case a race condition occurred between check and insert
      if (error.code === '23505') {
        throw new HttpException(
          'Ya existe un usuario con estas credenciales en el sistema.',
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.error(
        `Error inesperado en la base de datos durante el registro: ${error.message}`,
      );

      await this.logsService.safeCreate({
        level: LOG_LEVEL.ERROR,
        source: 'users',
        action: 'users.create.failed',
        message: `Error de base de datos al registrar usuario "${newUserData.username}": ${error.message}`,
        username: newUserData.username,
        metadata: { origin },
      });

      throw new HttpException(
        'El registro ha fallado debido a un error del sistema. Por favor, contacta con el soporte técnico.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // Step 3: Secondary operations only for successfully saved users
    if (savedUser.userAccess === ACCESS_LEVEL.ADMIN) {
      await this.authService.createNewAclRule(savedUser);
    }

    if (!isAutoVerified) {
      this.mailService
        .sendVerificationEmail(
          savedUser.userEmail,
          savedUser.userFullName || savedUser.username,
          verificationToken,
          baseUrl,
        )
        .catch((e) => {
          this.logger.error(
            `Failed to dispatch verification email to ${savedUser.userEmail}: ${e instanceof Error ? e.message : String(e)}`,
          );
        });
    }

    const message = isAutoVerified
      ? `El usuario "${savedUser.username}" se ha creado satisfactoriamente.`
      : `El usuario "${savedUser.username}" se ha creado. Por favor, verifica tu correo electrónico (carpeta de entrada o SPAM) para confirmar la cuenta.`;

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'users',
      action: 'users.created',
      message: `Usuario "${savedUser.username}" creado (${origin})`,
      userId: savedUser.id,
      username: savedUser.username,
      metadata: {
        origin,
        userAccess: savedUser.userAccess,
        isVerified: isAutoVerified,
      },
    });

    return {
      status: true,
      message,
      user: savedUser,
    };
  }

  /**
   * @description Valida el token de verificación enviado por correo y activa la cuenta del usuario.
   * @param {string} token - Token criptográfico de un solo uso.
   * @returns {Promise<boolean>} True si la verificación fue exitosa.
   * @throws {HttpException} 400 Si el token falta, no existe o ya fue utilizado.
   */
  public async verifyEmailToken(token: string): Promise<boolean> {
    if (!token || !token.trim()) {
      throw new HttpException(
        'El token de verificación es obligatorio.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.verificationToken')
      .where('user.verificationToken = :token', { token })
      .getOne();

    if (!user) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'users',
        action: 'users.email_verify.failed',
        message: 'Intento de verificación de correo con token inválido o expirado',
      });
      throw new HttpException(
        'El token de verificación no es válido o ha expirado.',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.usersRepository.update(user.id, {
      isVerified: true,
      verificationToken: null as any,
    });

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'users',
      action: 'users.email_verified',
      message: `Correo electrónico verificado para "${user.username}"`,
      userId: user.id,
      username: user.username,
    });

    return true;
  }

  /**
   * @description Busca un usuario en la tabla validando los roles de acceso (Tenant).
   * Si el requerimiento proviene de un 'ADMIN', sobreescribe restrictivamente la Query forzándole a devolverse
   * solo a sí mismo (Evitando fuga de datos de otros usuarios o Superadministradores ROOT).
   * @param {string} userId - UUID del objetivo a ser localizado.
   * @param {IUserInfo} userInfo - Token decodificado limitando el alcance.
   * @returns {Promise<UsersEntity>} Entidad base del Usuario.
   * @throws {HttpException} Lanza error 404 (Not Found) si no halla al usuario o no posee acceso.
   */
  public async findUserById(
    userId: string,
    userInfo: IUserInfo,
  ): Promise<UsersEntity> {
    const queryBuilder = this.usersRepository
      .createQueryBuilder('users')
      .where({ id: userId });

    // validate user
    if (userInfo.userAccess === ACCESS_LEVEL.ADMIN) {
      queryBuilder.andWhere('users.id = :id', { id: userInfo.userId });
    }

    const user = await queryBuilder.getOne();

    if (!user) {
      throw new HttpException(
        `El usuario con el Id ${userId} no se encuentra en el sistema`,
        HttpStatus.NOT_FOUND,
      );
    }

    return user;
  }

  /**
   * @description Localizador nativo simplificado (Sin filtros por Scope Tenant) para
   * utilidades internas (Ej: Guardias de validación de tokens).
   * @param {string} userId - UUID de usuario purgado directo.
   * @returns {Promise<UsersEntity>}
   * @throws {HttpException} Si el UID no arroja un resultado.
   */
  public async findOneSimple(userId: string): Promise<UsersEntity> {
    const user = await this.usersRepository.findOneBy({ id: userId });
    if (!user) {
      throw new HttpException(
        `User with Id ${userId} not found`,
        HttpStatus.NOT_FOUND,
      );
    }
    return user;
  }

  /**
   * @description Localiza todos los usuarios paginados y condicionados a una cadena de búsqueda
   * que explora nombres, apellidos o correos. Reservado para uso exclusivo del Superadministrador (ROOT).
   * @param {PaginationDto} paginationDto - Data Transfer Object albergando parámetros de cursor (limit, offset) y text search.
   * @returns {Promise<{ limit: number, offset: number, count: number, users: UsersEntity[] }>} Tupla estandarizada de grillas.
   * @throws {HttpException} 400 Bad Request si la tabla está totalmente vacía.
   */
  public async findAllUsers(paginationDto: PaginationDto): Promise<{
    limit: number;
    offset: number;
    count: number;
    users: UsersEntity[];
  }> {
    const limit = paginationDto.limit || Number(process.env.LIMIT) || 1000;
    const offset = paginationDto.offset || Number(process.env.OFFSET) || 0;

    const queryBuilder = this.usersRepository
      .createQueryBuilder('users')
      .take(limit)
      .skip(offset);

    if (paginationDto.search) {
      queryBuilder.andWhere(
        '(users.username LIKE :search OR users.firstName LIKE :search OR users.lastName LIKE :search OR users.email LIKE :search)',
        { search: `%${paginationDto.search}%` },
      );
    }

    const [users, count] = await queryBuilder.getManyAndCount();

    if (!count) {
      throw new HttpException(
        `No se han encontrado usuarios.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      limit,
      offset,
      count,
      users,
    };
  }

  /**
   * @description Genera un parche de actualización sobre campos específicos del usuario.
   * Incorpora subrutina de Hashing en caso de incluirse el campo `password`.
   * Impide que los `ADMIN` puedan sobreescribir su propio `userAccess` para auto-otorgarse `ROOT`.
   * @param {UpdateUserDto} updatedUserData - Objeto parcial tipo PartialType<UserDto>.
   * @param {string} userId - UUID del objetivo.
   * @param {IUserInfo} userInfo - Actor firmante en la transacción.
   * @returns {Promise<{ status: boolean, user: UsersEntity }>} Status OK y entidad pre-hidratada con sus updates.
   */
  public async updateUserById(
    updatedUserData: UpdateUserDto,
    userId: string,
    userInfo: IUserInfo,
  ): Promise<{ status: boolean; user: UsersEntity }> {
    const existingUser = await this.findUserById(userId, userInfo);

    if (updatedUserData.password) {
      const saltRounds = Number(process.env.HASH_SALT) || 10;
      updatedUserData.password = await bcrypt.hash(
        updatedUserData.password,
        saltRounds,
      );
    }

    if (existingUser.userAccess === ACCESS_LEVEL.ADMIN) {
      updatedUserData.isSuperuser = false;
      updatedUserData.userAccess = ACCESS_LEVEL.ADMIN;
    }

    await this.usersRepository.update(userId, updatedUserData);

    const updatedFields = Object.keys(updatedUserData).filter(
      (k) => k !== 'userLastseen' && k !== 'userLogin',
    );
    if (updatedFields.length > 0) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.INFO,
        source: 'users',
        action: 'users.updated',
        message: `Usuario "${existingUser.username}" actualizado`,
        userId: existingUser.id,
        username: existingUser.username,
        metadata: {
          updatedBy: userInfo.userId,
          fields: updatedFields.filter((k) => k !== 'password'),
        },
      });
    }

    return {
      status: true,
      user: { ...existingUser, ...updatedUserData },
    };
  }

  /**
   * @description Elimina sistemática y físicamente un usuario y, en cascada (Macro), destruye todos
   * sus mensajes, y dispositivos IoT atados. Posee verificadores de Autoprotección para imposibilitar
   * la eliminación del usuario primario ROOT, garantizando la establidad de la plataforma.
   * @param {string} userId - UUID a remover temporal/definitivamente del sistema.
   * @param {IUserInfo} userInfo - Verificador anti-escalada. Previene a inquilinos ADMIN cruzarse.
   * @returns {Promise<{ status: boolean, user: UsersEntity }>} Feed log indicando su cesación en cascada.
   * @throws {HttpException} Errores de permiso 403 Forbidden.
   */
  public async deleteUserById(
    userId: string,
    userInfo: IUserInfo,
  ): Promise<{ status: boolean; user: UsersEntity }> {
    // Explicit security check: Non-ROOT users can only delete themselves
    if (
      userInfo.userAccess !== ACCESS_LEVEL.ROOT &&
      userInfo.userId !== userId
    ) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'users',
        action: 'users.delete.forbidden',
        message: `Intento no autorizado de eliminar al usuario ${userId}`,
        userId: userInfo.userId,
        metadata: { targetUserId: userId },
      });
      throw new HttpException(
        'No tienes permiso para eliminar a este usuario.',
        HttpStatus.FORBIDDEN,
      );
    }

    const existingUser = await this.findUserById(userId, userInfo);

    // Security check: ROOT users cannot be deleted to ensure system stability.
    if (existingUser.userAccess === ACCESS_LEVEL.ROOT) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'users',
        action: 'users.delete.forbidden_root',
        message: `Intento bloqueado de eliminar al usuario ROOT "${existingUser.username}"`,
        userId: userInfo.userId,
        username: existingUser.username,
        metadata: { targetUserId: userId },
      });
      throw new HttpException(
        'ROOT users cannot be deleted from the system',
        HttpStatus.FORBIDDEN,
      );
    }

    // TODO: 1. Cleanup all user messages (destructive action)

    // TODO: 2. Cleanup all user devices (Macro to Micro)

    // 3. Delete user (Cascades to devices, acl, tasks due to DB constraints)
    await this.usersRepository.delete(userId);

    await this.logsService.safeCreate({
      level: LOG_LEVEL.WARN,
      source: 'users',
      action: 'users.deleted',
      message: `Usuario "${existingUser.username}" eliminado del sistema`,
      userId: existingUser.id,
      username: existingUser.username,
      metadata: { deletedBy: userInfo.userId },
    });

    return {
      status: true,
      user: existingUser,
    };
  }

  /**
   * @description Orquesta la rotación segura de contraseña exigiendo re-validación de Credencial Actual.
   * Incorpora salteo y Hashing (Bcrypt) y bloquea la utilización repetida del mismo String subyacente.
   * @param {PasswordUserDto} userPasswordData - DTO conteniendo old Password y new Password (repetido confimación).
   * @param {string} userId - ID extractado del JWT inyectado.
   * @returns {Promise<{ status: boolean, user: UsersEntity }>} Resolucion del cambio sobre la entidad purgada.
   * @throws {HttpException} 400 Si el password viejo es erróneo, o el nuevo es idéntico/inválido.
   */
  public async updateUserPasswordById(
    userPasswordData: PasswordUserDto,
    userId: string,
  ): Promise<{ status: boolean; user: UsersEntity }> {
    const user = await this.findBy({ key: 'id', value: userId });

    if (!user) {
      throw new HttpException(
        `Usuario con Id ${userId} no encontrado en el sistema.`,
        HttpStatus.NOT_FOUND,
      );
    }

    if (
      !userPasswordData.currentpwd ||
      !(await bcrypt.compare(userPasswordData.currentpwd, user.password))
    ) {
      await this.logsService.safeCreate({
        level: LOG_LEVEL.WARN,
        source: 'users',
        action: 'users.password.change_failed',
        message: `Intento fallido de cambio de contraseña para "${user.username}": contraseña actual incorrecta`,
        userId: user.id,
        username: user.username,
      });
      throw new HttpException(
        'Previous password does not match',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (
      !userPasswordData.newpwd ||
      (await bcrypt.compare(userPasswordData.newpwd, user.password))
    ) {
      throw new HttpException(
        'The new password cannot be the same as the previous one',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (userPasswordData.newpwd !== userPasswordData.confirmpwd) {
      throw new HttpException(
        'The new password and confirmation do not match',
        HttpStatus.BAD_REQUEST,
      );
    }

    const saltRounds = Number(process.env.HASH_SALT) || 10;
    const hashedPassword = await bcrypt.hash(
      userPasswordData.newpwd,
      saltRounds,
    );

    await this.usersRepository.update(userId, { password: hashedPassword });

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'users',
      action: 'users.password.changed',
      message: `Contraseña actualizada para "${user.username}"`,
      userId: user.id,
      username: user.username,
    });

    return {
      status: true,
      user: { ...user },
    };
  }

  /**
   * @description Helper Bypass interno para extraer Entidades ignorando interceptores tradicionales,
   * requiriéndose típicamente para buscar por `userEmail` al resetear paswords, y arrastrando columnas ocultas como Password o 2FA.
   * @param {Object} params - Diccionario con `key` (Clave en UserDto) y `value` (valor a coincidir).
   * @returns {Promise<UsersEntity | null>} El resultado completo con campos ocultos expuestos en memoria volatil.
   */
  public async findBy({
    key,
    value,
  }: {
    key: keyof UserDto;
    value: any;
  }): Promise<UsersEntity | null> {
    return await this.usersRepository
      .createQueryBuilder('user')
      .addSelect([
        'user.password',
        'user.isTwoStepAuthEnabled',
        'user.twoStepCode',
        'user.twoStepExpires',
      ])
      .where(`user.${key} = :value`, { value })
      .andWhere('user.userStatus = :userStatus', { userStatus: true })
      .getOne();
  }

  /**
   * @description Modifica el Timestamp silente "lastSeen" o el toggle Login cuando el motor WS
   * capta actividad del usuario o un LogIn.
   * @param {string} userId - UUID.
   * @param {ACCESS_LEVEL | string} userAccess - Contexto extraído.
   * @param {boolean} login - true si se ha autenticado activamente recién.
   */
  public async updateUserConnection(
    userId: string,
    userAccess: ACCESS_LEVEL | string,
    login: boolean,
  ): Promise<void> {
    const userInfo: IUserInfo = {
      userId,
      userAccess,
    };

    const data: UpdateUserDto = {
      userLastseen: new Date(),
      userLogin: login,
    };

    await this.updateUserById(data, userId, userInfo);
  }

  /**
   * @description Activa o desactiva el segundo factor de autenticación.
   */
  async toggleTwoStepAuth(
    userId: string,
    isEnabled: boolean,
  ): Promise<boolean> {
    await this.usersRepository.update(userId, {
      isTwoStepAuthEnabled: isEnabled,
      twoStepCode: null as any,
      twoStepExpires: null as any,
    });

    await this.logsService.safeCreate({
      level: LOG_LEVEL.INFO,
      source: 'users',
      action: 'users.2fa.toggled',
      message: `Autenticación en dos pasos (2FA) ${isEnabled ? 'activada' : 'desactivada'}`,
      userId,
      metadata: { isEnabled },
    });

    return true;
  }

  /**
   * @description Genera un código de 6 dígitos y lo envía por correo.
   */
  async generateAndSendTwoStepCode(userId: string): Promise<boolean> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      select: { userEmail: true, userFullName: true },
    });

    if (!user) return false;

    // Generar código de 6 dígitos
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 15); // 15 minutos de validez

    await this.usersRepository.update(userId, {
      twoStepCode: code,
      twoStepExpires: expires,
    });

    // Enviar correo en segundo plano (No bloqueante tras actualizar DB)
    this.mailService
      .sendTwoStepCodeEmail(user.userEmail, user.userFullName || 'User', code)
      .catch((e) => {
        console.error(
          'Failed to dispatch background 2FA verification email',
          e,
        );
      });

    return true;
  }
  /**
   * @description Verifica si un código de 2FA es válido.
   */
  async verifyTwoStepCode(userId: string, code: string): Promise<boolean> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.twoStepCode')
      .addSelect('user.twoStepExpires')
      .where('user.id = :userId', { userId })
      .getOne();

    if (!user || !user.twoStepCode || !user.twoStepExpires) {
      return false;
    }

    // Validar expiración
    if (new Date() > user.twoStepExpires) {
      return false;
    }

    // Validar coincidencia
    if (user.twoStepCode !== code) {
      return false;
    }

    // Limpiar código tras éxito
    await this.usersRepository.update(userId, {
      twoStepCode: null as any,
      twoStepExpires: null as any,
    });

    return true;
  }

  // Generar Token asíncrono para recuperación de contraseña
  public async generatePasswordResetToken(
    email: string,
    baseUrl?: string,
  ): Promise<boolean> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.userEmail = :email', { email })
      .getOne();

    // Evitar Spoofing (Si no existe el correo, respondemos estatus true silenciosamente)
    if (!user) {
      return true;
    }

    const resetToken = randomBytes(32).toString('hex');
    await this.usersRepository.update(user.id, {
      resetPasswordToken: resetToken,
    });

    // Enviar correo asincrónicamente
    this.mailService
      .sendPasswordResetEmail(
        user.userEmail,
        user.userFullName,
        resetToken,
        baseUrl,
      )
      .catch((e) => {
        console.error('Failed to dispatch background password reset email', e);
      });

    return true;
  }

  // Validar token y ejecutar el reseteo
  public async resetPasswordWithToken(
    token: string,
    newPassword: string,
  ): Promise<boolean> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.resetPasswordToken')
      .addSelect('user.password')
      .where('user.resetPasswordToken = :token', { token })
      .getOne();

    if (!user) {
      throw new HttpException(
        'El token de restablecimiento no es válido o ha expirado.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/;
    if (!regex.test(newPassword)) {
      throw new HttpException(
        'La contraseña no cumple los requisitos de seguridad (mínimo 8 caracteres, 1 mayúscula, 1 minúscula, 1 número y 1 carácter especial).',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Hasheamos la nueva contraseña y purgamos el token
    const saltRounds = Number(process.env.HASH_SALT) || 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    await this.usersRepository.update(user.id, {
      password: hashedPassword,
      resetPasswordToken: null as any,
    });

    return true;
  }

  /**
   * @description Valida un token de correo y lo rota inmediatamente por uno nuevo.
   * Esto asegura que el link del correo "se queme" al abrirse por primera vez.
   * @param {string} oldToken - Token recibido desde el email.
   * @returns {Promise<{ userName: string, newToken: string }>} Datos para el formulario.
   */
  async consumeAndRotateToken(
    oldToken: string,
  ): Promise<{ userName: string; newToken: string }> {
    const user = await this.usersRepository.findOne({
      where: { resetPasswordToken: oldToken },
      select: { userEmail: true, userFullName: true },
    });

    if (!user) {
      throw new HttpException(
        'El enlace de restablecimiento no es válido o ya fue utilizado.',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Generamos un nuevo token que solo conocerá el formulario abierto
    const crypto = require('crypto');
    const newToken = crypto.randomBytes(32).toString('hex');

    await this.usersRepository.update(user.id, {
      resetPasswordToken: newToken,
    });

    return {
      userName: user.userFullName || 'Cuenta de usuario',
      newToken: newToken,
    };
  }
}
