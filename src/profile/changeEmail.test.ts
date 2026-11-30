import { changeEmail } from "./changeEmail";
import { UserNotFoundError } from "./errors";
import { RegistrationError } from "../registration/errors";
import { registerUser } from "../registration/registerUser";
import { userRepository, User } from "../users/userRepository";

const JOHN_ID = 1;
const OLENA_ID = 2;
const UNKNOWN_ID = 999;

// Копія потрібна, бо репозиторій повертає самі об'єкти зі сховища.
function snapshot(id: number): User {
  const user = userRepository.findById(id);
  if (!user) throw new Error(`Missing seed user ${id}`);
  return { ...user };
}

function captureError(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the action to throw");
}

describe("changeEmail", () => {
  let johnBefore: User;
  let olenaBefore: User;
  let updateEmail: jest.SpyInstance;

  beforeEach(() => {
    userRepository.reset();
    johnBefore = snapshot(JOHN_ID);
    olenaBefore = snapshot(OLENA_ID);
    updateEmail = jest.spyOn(userRepository, "updateEmail");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function expectNothingChanged(): void {
    expect(updateEmail).not.toHaveBeenCalled();
    expect(userRepository.findById(JOHN_ID)).toEqual(johnBefore);
    expect(userRepository.findById(OLENA_ID)).toEqual(olenaBefore);
  }

  it("saves the normalized email and changes nothing else", () => {
    const previouslyFetched = userRepository.findById(JOHN_ID);

    const user = changeEmail(JOHN_ID, "  John.New@Example.COM ");

    expect(user).toEqual({ ...johnBefore, email: "john.new@example.com" });
    expect(userRepository.findById(JOHN_ID)).toEqual(user);
    expect(userRepository.findByEmail("john.new@example.com")).toEqual(user);
    expect(userRepository.findByEmail(johnBefore.email)).toBeUndefined();
    expect(userRepository.findById(OLENA_ID)).toEqual(olenaBefore);
    expect(previouslyFetched).toEqual(johnBefore);
  });

  it.each(["not-an-email", "", "   ", "john@example", "jo hn@example.com"])(
    "rejects the invalid email %j with the same error as registration",
    (email) => {
      const registrationError = captureError(() =>
        registerUser({ email, username: "new_user", password: "s3cret-pass" }),
      );
      const changeError = captureError(() => changeEmail(JOHN_ID, email));

      expect(registrationError).toMatchObject({
        code: "INVALID_INPUT",
        fields: { email: ["must be a valid email"] },
      });
      expect(changeError).toMatchObject({
        code: "INVALID_INPUT",
        fields: { email: ["must be a valid email"] },
      });
      expectNothingChanged();
    },
  );

  it.each(["olena@example.com", " OLENA@example.com "])(
    "rejects %j because it belongs to another user",
    (email) => {
      expect(() => changeEmail(JOHN_ID, email)).toThrow(
        expect.objectContaining({ code: "EMAIL_TAKEN" }),
      );
      expectNothingChanged();
    },
  );

  it.each(["john@example.com", " JOHN@example.com "])(
    "returns the user without saving when %j is the current email",
    (email) => {
      expect(changeEmail(JOHN_ID, email)).toEqual(johnBefore);
      expectNothingChanged();
    },
  );

  it("rejects an unknown user id", () => {
    expect(() => changeEmail(UNKNOWN_ID, "new@example.com")).toThrow(
      expect.objectContaining({ code: "USER_NOT_FOUND" }),
    );
    expectNothingChanged();
  });

  it("throws a UserNotFoundError with its name, code and message", () => {
    const error = captureError(() => changeEmail(UNKNOWN_ID, "new@example.com"));

    expect(error).toBeInstanceOf(UserNotFoundError);
    expect(error).toMatchObject({
      name: "UserNotFoundError",
      code: "USER_NOT_FOUND",
      message: "User not found",
    });
  });

  it.each(["not-an-email", "olena@example.com"])(
    "checks that the user exists before checking %j",
    (email) => {
      expect(() => changeEmail(UNKNOWN_ID, email)).toThrow(UserNotFoundError);
      expectNothingChanged();
    },
  );

  it("throws registration errors for invalid and taken emails", () => {
    const invalid = captureError(() => changeEmail(JOHN_ID, "not-an-email"));
    const taken = captureError(() => changeEmail(JOHN_ID, "olena@example.com"));

    expect(invalid).toBeInstanceOf(RegistrationError);
    expect(invalid).toMatchObject({ message: "Please check the highlighted fields" });
    expect(taken).toBeInstanceOf(RegistrationError);
    expect(taken).toMatchObject({ message: "Email already registered", fields: {} });
    expectNothingChanged();
  });

  it("rejects the email of a newly registered user", () => {
    const registered = {
      ...registerUser({
        email: "new@example.com",
        username: "new_user",
        password: "s3cret-pass",
      }),
    };

    expect(() => changeEmail(JOHN_ID, "NEW@example.com")).toThrow(
      expect.objectContaining({ code: "EMAIL_TAKEN" }),
    );
    expect(userRepository.findById(registered.id)).toEqual(registered);
    expectNothingChanged();
  });

  it("frees the old email for registration", () => {
    changeEmail(JOHN_ID, "john.new@example.com");

    const registered = registerUser({
      email: johnBefore.email,
      username: "new_user",
      password: "s3cret-pass",
    });

    expect(registered.id).not.toBe(JOHN_ID);
    expect(userRepository.findByEmail(johnBefore.email)).toEqual(registered);
    expect(userRepository.findById(JOHN_ID)).toEqual({
      ...johnBefore,
      email: "john.new@example.com",
    });
  });

  // Наступні дві гілки недосяжні зі справжнім сховищем, тому підміняємо його відповідь.
  it("does not treat a record with the same user id as another user", () => {
    jest
      .spyOn(userRepository, "findByEmail")
      .mockReturnValueOnce({ ...johnBefore, email: "john.new@example.com" });

    expect(changeEmail(JOHN_ID, "john.new@example.com")).toEqual({
      ...johnBefore,
      email: "john.new@example.com",
    });
    expect(userRepository.findById(OLENA_ID)).toEqual(olenaBefore);
  });

  it("reports a missing user if the record disappears before the update", () => {
    updateEmail.mockReturnValueOnce(undefined);

    expect(() => changeEmail(JOHN_ID, "john.new@example.com")).toThrow(UserNotFoundError);
    expect(updateEmail).toHaveBeenCalledWith(JOHN_ID, "john.new@example.com");
  });
});
