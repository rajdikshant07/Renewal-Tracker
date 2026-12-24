const REQUIRED_ENV_VARS = ['PORT', 'MONGODB_URI', 'JWT_SECRET', 'CLIENT_ORIGIN'];

export function loadEnv(env = process.env) {
  const missing = REQUIRED_ENV_VARS.filter((key) => {
    const value = env[key];
    return typeof value !== 'string' || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Check server/.env.example.`
    );
  }

  const port = Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT value "${env.PORT}". Must be an integer between 1 and 65535.`);
  }

  return {
    port,
    mongodbUri: env.MONGODB_URI.trim(),
    jwtSecret: env.JWT_SECRET.trim(),
    clientOrigin: env.CLIENT_ORIGIN.trim(),
  };
}
