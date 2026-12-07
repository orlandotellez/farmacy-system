import { ConflictError, NotFoundError, UnauthorizedError } from "@/core/errors/AppError";
import { comparePassword, generateVerificationCode, hashPassword } from "./common/auth.crypto";
import { generateTokens, verifyToken } from "./common/auth.token";
import { IAuthRepository } from "../domain/auth.interface";
import {
  IAuthResponse,
  ILoginPayload,
  IRegisterPayload,
  IRegisterStorePayload,
  IRegisterStoreResponse,
  Role,
  IVerifyEmailPayload,
  IForgotPasswordPayload,
  IResetPasswordPayload,
  IUserSessionsResponse,
  ISessionResponse,
  IVerificationResponse,
  IVerifyEmailResponse,
  IForgotPasswordResponse,
  IResetPasswordResponse,
  IRefreshResponse,
  ILogoutResponse
} from "../domain/auth.types";
import { mapUserToResponse, mapStoreToResponse } from "./common/auth.mappers";
import { env } from "@/config/env";
import { logger } from "@/config/logger";
import type { IEmailSender } from "@/modules/email/domain/email.types";
import type { IUserEntity } from "../domain/auth.entities";
import type { IBusinessRepository } from "@/modules/businesses/domain/businesses.interface";
import { resolveSessionScope } from "@/modules/businesses/application/common/businesses.session";
import {
  StoreAccessDeniedError,
  StoreArchivedError,
} from "@/modules/businesses/domain/businesses.errors";

const SESSION_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_CODE_EXPIRY = 15 * 60 * 1000;

const sessionScope = async (
  businesses: IBusinessRepository,
  user: Pick<IUserEntity, "id" | "store_id" | "role">,
  preferredStoreId?: string | null,
) => {
  const scope = await resolveSessionScope(businesses, user, preferredStoreId);
  if (!scope) throw new NotFoundError("Store not found");

  return scope;
};

export const createAuthService = (
  repository: IAuthRepository,
  emailSender: IEmailSender,
  businesses: IBusinessRepository,
) => ({
  registerStore: async (
    data: IRegisterStorePayload,
  ): Promise<IRegisterStoreResponse> => {
    const { storeName, storeAddress, storePhone, adminName, adminEmail, adminPassword } = data;

    const existingStore = await repository.store.findByName(storeName);
    if (existingStore) {
      throw new ConflictError("A store with this name already exists");
    }

    const existingUser = await repository.user.findByEmail(adminEmail);
    if (existingUser) {
      throw new ConflictError("Email already registered");
    }

    const hashedPassword = await hashPassword(adminPassword);

    const { store, user } = await repository.store.registerWithAdmin({
      store_name: storeName,
      store_address: storeAddress,
      store_phone: storePhone,
      admin_name: adminName,
      admin_email: adminEmail,
      admin_password_hash: hashedPassword,
      admin_email_verified: true,
    });

    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      storeId: store.id,
      storeName: store.name,
    });

    await repository.session.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY),
    });

    return {
      message: "Store created successfully",
      user: mapUserToResponse(user),
      store,
      accessToken,
      refreshToken,
    };
  },

  register: async (data: IRegisterPayload, storeId: string): Promise<IAuthResponse> => {
    const { name, email, password, role = "cajero" } = data;

    const existingUser = await repository.user.findByEmail(email, storeId);
    if (existingUser) {
      throw new ConflictError("Email already registered in this store");
    }

    const hashedPassword = await hashPassword(password);

    const user = await repository.user.create({
      name,
      email,
      role,
      email_verified: false,
      store_id: storeId,
    });

    await repository.account.create({
      account_id: user.id,
      provider_id: "credentials",
      user_id: user.id,
      password: hashedPassword,
    });

    await businesses.createMembership({
      user_id: user.id,
      store_id: storeId,
      role: (role ?? "cajero") as Role,
      is_default: false,
    });

    const verificationCode = generateVerificationCode();
    await repository.verification.create({
      identifier: email,
      value: verificationCode,
      expiresAt: new Date(Date.now() + VERIFICATION_CODE_EXPIRY),
    });

    try {
      await emailSender.send({
        to: email,
        subject: "Verify your email",
        text: `Your verification code is: ${verificationCode}`,
      });
    } catch (error) {
      logger.warn({ error }, "Failed to send verification email");
    }

    const store = await repository.store.getStoreInfo(storeId);
    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      storeId: store.id,
      storeName: store.name,
    });

    await repository.session.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY),
    });

    return {
      message: "User created successfully. Please verify your email.",
      user: mapUserToResponse(user),
      store,
      accessToken,
      refreshToken,
    };
  },

  login: async (data: ILoginPayload): Promise<IAuthResponse> => {
    const { email, password } = data
    const account = await repository.account.findCredentialsAccountByEmail(email)
    if (!account) throw new UnauthorizedError("Invalid credentials")

    if (!account.password) throw new UnauthorizedError("Invalid credentials")

    const isValidPassword = await comparePassword(password, account.password)
    if (!isValidPassword) throw new UnauthorizedError("Invalid credentials")

    const user = await repository.user.findById(account.user_id!)
    if (!user) throw new UnauthorizedError("User not found")

    if (user.deleted_at) throw new UnauthorizedError("Account has been deactivated")

    const scope = await sessionScope(businesses, user)

    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: scope.role,
      storeId: scope.store.id,
      storeName: scope.store.name
    })

    await repository.session.create({
      userId: user.id,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY)
    })

    return {
      message: "Login successfully",
      user: mapUserToResponse(user),
      store: mapStoreToResponse(scope.store),
      accessToken,
      refreshToken: newRefreshToken
    }
  },

  switchStore: async (userId: string, storeId: string): Promise<IAuthResponse> => {
    const access = await businesses.findStoreAccess(userId, storeId)
    if (!access) throw new StoreAccessDeniedError()

    const user = await repository.user.findById(userId)
    if (!user) throw new UnauthorizedError("User not found")
    if (user.deleted_at) throw new UnauthorizedError("Account has been deactivated")

    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: access.role,
      storeId: access.id,
      storeName: access.name
    })

    await repository.session.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY)
    })

    return {
      message: "Login successfully",
      user: mapUserToResponse(user),
      store: mapStoreToResponse(access),
      accessToken,
      refreshToken
    }
  },

  logout: async (refreshToken: string): Promise<ILogoutResponse> => {
    await repository.session.delete(refreshToken)

    return {
      message: "Logged out successfully"
    }
  },

  refresh: async (refreshToken: string): Promise<IRefreshResponse> => {
    let payload: { userId: string; storeId?: string }

    try {
      payload = verifyToken(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; storeId?: string }
    } catch {
      throw new UnauthorizedError("Invalid or expired refresh token")
    }

    if (payload.storeId) {
      const claimedStore = await businesses.findStoreInfo(payload.storeId, {
        includeArchived: true,
      })
      if (claimedStore?.deleted_at) throw new StoreArchivedError()
    }

    const session = await repository.session.findByToken(refreshToken)
    if (!session) {
      throw new UnauthorizedError("Invalid refresh token")
    }

    if (session.expires_at < new Date()) {
      await repository.session.delete(refreshToken)
      throw new UnauthorizedError("Session expired")
    }

    const user = await repository.user.findById(payload.userId)
    if (!user) {
      throw new UnauthorizedError("User not found")
    }

    await repository.session.delete(refreshToken)

    const scope = await sessionScope(businesses, user, payload.storeId)
    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: scope.role,
      storeId: scope.store.id,
      storeName: scope.store.name
    })

    await repository.session.create({
      userId: user.id,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY)
    })

    return {
      message: "Token refreshed successfully",
      user: mapUserToResponse(user),
      store: mapStoreToResponse(scope.store),
      accessToken,
      refreshToken: newRefreshToken
    }
  },

  verifyEmail: async (data: IVerifyEmailPayload): Promise<IVerifyEmailResponse> => {
    const { identifier, code } = data

    const verification = await repository.verification.findByIdentifierAndValue(
      identifier,
      code
    )

    if (!verification) {
      throw new UnauthorizedError("Invalid verification code")
    }

    if (verification.expires_at < new Date()) {
      await repository.verification.deleteByIdentifier(identifier)
      throw new UnauthorizedError("Verification code expired")
    }

    const user = await repository.user.findByEmail(identifier)
    if (!user) {
      throw new NotFoundError("User not found")
    }

    await repository.user.update(user.id, { email_verified: true })

    await repository.verification.deleteByIdentifier(identifier)

    const store = await repository.store.getStoreInfo(user.store_id)
    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      storeId: store.id,
      storeName: store.name
    })

    await repository.session.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + SESSION_EXPIRY)
    })

    return {
      message: "Email verified successfully",
      accessToken,
      refreshToken
    }
  },

  resendVerification: async (email: string): Promise<IVerificationResponse> => {
    const user = await repository.user.findByEmail(email)

    if (!user) {
      return {
        message: "If the email exists, a new verification code has been sent",
        expiresAt: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
      }
    }

    if (user.email_verified) {
      throw new ConflictError("Email already verified")
    }

    await repository.verification.deleteByIdentifier(email)

    const verificationCode = generateVerificationCode()
    await repository.verification.create({
      identifier: email,
      value: verificationCode,
      expiresAt: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
    })

    try {
      await emailSender.send({
        to: email,
        subject: "Verify your email",
        text: `Your new verification code is: ${verificationCode}`,
      });
    } catch (error) {
      logger.warn({ error }, "Failed to send verification email");
    }

    return {
      message: "New verification code sent",
      expiresAt: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
    }
  },

  forgotPassword: async (data: IForgotPasswordPayload): Promise<IForgotPasswordResponse> => {
    const { email } = data

    const user = await repository.user.findByEmail(email)
    if (!user) {
      return {
        message: "If the email exists, a reset code has been sent",
        expires_at: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
      }
    }

    const resetCode = generateVerificationCode()
    await repository.verification.create({
      identifier: `reset:${email}`,
      value: resetCode,
      expiresAt: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
    })

    try {
      await emailSender.send({
        to: email,
        subject: "Password reset code",
        text: `Your password reset code is: ${resetCode}`,
      });
    } catch (error) {
      logger.warn({ error }, "Failed to send password reset email");
    }

    return {
      message: "If the email exists, a reset code has been sent",
      expires_at: new Date(Date.now() + VERIFICATION_CODE_EXPIRY)
    }
  },

  resetPassword: async (data: IResetPasswordPayload): Promise<IResetPasswordResponse> => {
    const { email, code, newPassword } = data

    const verification = await repository.verification.findByIdentifierAndValue(
      `reset:${email}`,
      code
    )

    if (!verification) {
      throw new UnauthorizedError("Invalid reset code")
    }

    if (verification.expires_at < new Date()) {
      await repository.verification.deleteByIdentifier(`reset:${email}`)
      throw new UnauthorizedError("Reset code expired")
    }

    const user = await repository.user.findByEmail(email)
    if (!user) {
      throw new NotFoundError("User not found")
    }

    const account = await repository.account.findCredentialsAccountByEmail(email)
    if (!account) {
      throw new NotFoundError("Account not found")
    }

    const hashedPassword = await hashPassword(newPassword)
    await repository.account.update(account.id, { password: hashedPassword })

    await repository.session.deleteByUserId(user.id)

    await repository.verification.deleteByIdentifier(`reset:${email}`)

    return {
      message: "Password reset successfully. Please login with your new password."
    }
  },

  getUserSessions: async (userId: string): Promise<IUserSessionsResponse> => {
    const sessions = await repository.session.findByUserId(userId)

    const validSessions: ISessionResponse[] = sessions
      .filter((s) => s.expires_at > new Date())
      .map((s) => ({
        id: s.id,
        expires_at: s.expires_at,
        ip_address: s.ip_address,
        user_agent: s.user_agent,
        created_at: s.created_at,
        updated_at: s.updated_at,
      }))

    return {
      sessions: validSessions
    }
  },

  revokeSession: async (userId: string, sessionId: string): Promise<ILogoutResponse> => {
    const sessions = await repository.session.findByUserId(userId)
    const session = sessions.find((s) => s.id === sessionId)

    if (!session) {
      throw new NotFoundError("Session not found")
    }

    await repository.session.delete(session.token)

    return {
      message: "Session revoked successfully"
    }
  },
});
