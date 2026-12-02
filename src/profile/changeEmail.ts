import { UserNotFoundError } from "./errors";
import { RegistrationError } from "../registration/errors";
import { userRepository, User } from "../users/userRepository";
import { normalizeEmail, validateEmail } from "../validation/rules";

export function changeEmail(userId: number, newEmail: string): User {
  const user = userRepository.findById(userId);
  if (!user) throw new UserNotFoundError();

  const email = normalizeEmail(newEmail);
  const emailErrors = validateEmail(email);
  if (emailErrors.length) throw new RegistrationError("INVALID_INPUT", { email: emailErrors });

  if (email === user.email) return user;

  const existing = userRepository.findByEmail(email);
  if (existing && existing.id !== userId) throw new RegistrationError("EMAIL_TAKEN");

  const updated = userRepository.updateEmail(userId, email);
  if (!updated) throw new UserNotFoundError();

  return updated;
}
