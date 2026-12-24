import jwt from 'jsonwebtoken';

function getSecret(secret) {
  const value = secret || process.env.JWT_SECRET;
  if (!value) {
    throw new Error('JWT_SECRET is not configured');
  }
  return value;
}

export function signToken(userId, secret) {
  return jwt.sign({ sub: userId.toString() }, getSecret(secret), {
    expiresIn: '7d',
  });
}

export function verifyToken(token, secret) {
  return jwt.verify(token, getSecret(secret));
}
