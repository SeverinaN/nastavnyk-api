import { registerUser } from "./registerUser";
import { userRepository } from "../users/userRepository";

const validInput = {
  email: "new.user@example.com",
  username: "new_user",
  password: "s3cret-pass",
};

beforeEach(() => {
  userRepository.reset();
});

describe("registerUser", () => {
  it("registers a user with valid data", () => {
    const user = registerUser(validInput);

    expect(user).toMatchObject({ email: "new.user@example.com" });
    expect(userRepository.findByEmail("new.user@example.com")).toBeDefined();
  });

  it("rejects an invalid email", () => {
    expect(() => registerUser({ ...validInput, email: "not-an-email" })).toThrow(
      "Please check the highlighted fields",
    );
  });

  it("rejects a password shorter than 8 characters", () => {
    expect(() => registerUser({ ...validInput, password: "short" })).toThrow(
      "Please check the highlighted fields",
    );
  });

  it("rejects an email that is already registered", () => {
    expect(() => registerUser({ ...validInput, email: "John@Example.com" })).toThrow(
      "Email already registered",
    );
  });

  it("trims and lowercases the email before saving it", () => {
    const user = registerUser({ ...validInput, email: "  New.User@Example.COM " });

    expect(user.email).toBe("new.user@example.com");
    expect(userRepository.findByEmail("new.user@example.com")).toEqual(user);
  });

  it("reports email and password errors together", () => {
    expect(() =>
      registerUser({ ...validInput, email: "not-an-email", password: "short" }),
    ).toThrow(
      expect.objectContaining({
        code: "INVALID_INPUT",
        fields: {
          email: ["must be a valid email"],
          password: ["must be between 8 and 72 characters"],
        },
      }),
    );
  });

  it("reports a taken email with the EMAIL_TAKEN code and no field errors", () => {
    expect(() => registerUser({ ...validInput, email: "john@example.com" })).toThrow(
      expect.objectContaining({ code: "EMAIL_TAKEN", fields: {} }),
    );
  });
});
