import { appEvents } from "../lib/events";
import { AUTH_EVENTS } from "../events/auth.events";
import prisma from "../lib/db";
import { logger } from "../lib/logger";
import { hashPassword, verifyPassword } from "../lib/password";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../lib/jwt";
import { RegisterInput, LoginInput,  RefreshTokenInput } from "../validators/auth.validator";
import crypto from 'crypto'
import { ConflictError, NotFoundError, UnauthorizedError } from "../lib/errors";

export async function register(data: RegisterInput) {
  const { name, email, password } = data;
  const existing = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() }
  })

  if (existing) {
    logger.error(`User ${email} already exists`)
    throw new ConflictError('Email already exists')
  }

  const passwordHash = await hashPassword(password)

  const defaultRole = await prisma.role.findFirst({
    where: { isDefault: true }
  })

  if (!defaultRole) {
    logger.error(`No default role configured`)
    throw new Error('No default role configured')
  }

  const newUser = await prisma.user.create({ data: { email: email.toLowerCase().trim(), name: name, passwordHash: passwordHash, roleId: defaultRole.id } })

  appEvents.emit(AUTH_EVENTS.USER_REGISTERED, { name: newUser.name} )

  return { id: newUser.id, email: newUser.email }
}

export async function loginUser(data: LoginInput) {
  const { email, password } = data;

  logger.info(`Email: ${email}`);
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() }
  })

  if (!user) {
    throw new UnauthorizedError(`Invalid Credentials`);
  } 

  if (!user.isActive) {
    appEvents.emit(AUTH_EVENTS.USER_LOGIN_FAILED, { reason: `User ${user.email} is not active` })
    throw new UnauthorizedError('Invalid Credentials'); //TODO: Check this later 
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash)
  
  if(!isPasswordValid) {
    appEvents.emit(AUTH_EVENTS.USER_LOGIN_FAILED, { reason: 'Wrong Password'})
    throw new UnauthorizedError('Invalid Credentials')
  }

  const accessToken = await generateAccessToken(user.id,)
  const refreshToken = await generateRefreshToken(user.id)

  // Store refresh token hash (never store the raw token)
  const refreshTokenHAsh = createHash(refreshToken);
  
  await prisma.refreshToken.create({ data: { token: refreshTokenHAsh, expiresAt: refreshTokenExpiry(), userId: user.id } });

  appEvents.emit(AUTH_EVENTS.USER_LOGGED_IN, { email: user.email })

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email }
  }
}

export async function refreshToken(data: RefreshTokenInput) {
  const { refreshToken } = data
  //take in token - verify the token
  const payload = await verifyRefreshToken(refreshToken);
  //hash and check if exists in db
  const hashRefreshToken = createHash(refreshToken)
  const existingToken = await prisma.refreshToken.findUnique({ where: { token: hashRefreshToken } })
  
  if (!existingToken || existingToken.expiresAt < new Date()) {
    throw new UnauthorizedError();
  }

  // Get user
  const user = await prisma.user.findUnique({ where: { id: payload.sub } })
  if (!user) throw new NotFoundError(`User not found`)

  // delete the old token
  await prisma.refreshToken.delete({ where: { token: hashRefreshToken } })

  // rotate the access and refreshToken - New ones
  const newAccessToken = generateAccessToken(user.id)
  const newRefreshToken = generateRefreshToken(user.id)
  const hashNewRefreshToken = createHash(newRefreshToken)
  // save the new refresh
  await prisma.refreshToken.create({
    data: { token: hashNewRefreshToken, expiresAt: refreshTokenExpiry(), userId: user.id }
  })

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken
  }
}

export async function logout(refreshToken: string) {
  const payload = verifyRefreshToken(refreshToken)
  const hashRefreshToken = createHash(refreshToken)
  const hashToken = await prisma.refreshToken.findUnique({ where: { userId: payload.sub, token: hashRefreshToken }})
  if (!hashToken) return;
  
  return await prisma.refreshToken.delete({ where: { token: hashRefreshToken } });
}

// UTIL FUNCTIONS
/**
 * Create a crypto hash of a token
 * @param token 
 * @returns sha256 hash of the token passed
 */
function createHash(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Return expiry time for refreshToken
 * @returns 7 days from now
 */
function refreshTokenExpiry() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
}
