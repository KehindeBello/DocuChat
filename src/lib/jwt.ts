import { config } from '../config/env'
import jwt from 'jsonwebtoken'
import { logger } from '../config/logger';

const { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } = config;

interface JwtPayload {
  sub: string,
  type: 'access' | 'refresh'
}

export function generateAccessToken(id: string) {
  return jwt.sign(
    {sub: id, type: 'access'},
    ACCESS_TOKEN_SECRET,
    { expiresIn: '15m'}
  )
}

export function generateRefreshToken(id: string) {
  return jwt.sign(
    {sub: id, type: 'refresh'},
    REFRESH_TOKEN_SECRET,
    { expiresIn: '7d'}
  )
}

function verifyToken(token: string, secret: string, expectedType: JwtPayload['type']): JwtPayload {
  let payload: JwtPayload;

  try {
    payload = jwt.verify(token, secret) as JwtPayload;
  } catch {
    logger.error(`Unauthorized`)
    throw new Error('Unauthorized');
  }

  if (payload.type !== expectedType) {
    logger.error(`Invalid token type`)
    throw new Error('Unauthorized');
  }

  return payload;
}

export function verifyAccessToken(token: string): JwtPayload {
  return verifyToken(token, ACCESS_TOKEN_SECRET, 'access');
}

export function verifyRefreshToken(token: string): JwtPayload {
  return verifyToken(token, REFRESH_TOKEN_SECRET, 'refresh');
}