export class UserNotFoundError extends Error {
  public readonly code = "USER_NOT_FOUND";

  constructor() {
    super("User not found");
    this.name = "UserNotFoundError";
  }
}
