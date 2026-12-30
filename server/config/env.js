import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
};

export function validateStartupEnv() {
  const missing = [];
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s) in server/.env: ${missing.join(', ')}`
    );
  }
  if (!config.geminiApiKey) {
    console.warn(
      '[WARN] GEMINI_API_KEY is not set in server/.env. AI optimizer will use deterministic fallback mode until configured.'
    );
  }
}
