import { logger } from "./logger.js";
import { findUserByEmail, passwordMatches } from "./users.js";

export async function logIn(email: string, password: string) {
  const user = await findUserByEmail(email);
  const succeeded = user !== null && (await passwordMatches(user, password));

  logger.info("login attempt", { userId: user?.id, succeeded });

  return succeeded ? user : null;
}
