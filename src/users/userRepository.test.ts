import { userRepository } from "./userRepository";

const JOHN = { id: 1, email: "john@example.com", username: "John_Doe" };
const OLENA = { id: 2, email: "olena@example.com", username: "olena_m" };
const UNKNOWN_ID = 999;

beforeEach(() => {
  userRepository.reset();
});

describe("userRepository.findById", () => {
  it.each([JOHN, OLENA])("finds the user with id $id", (user) => {
    expect(userRepository.findById(user.id)).toEqual(user);
  });

  it("finds a newly created user", () => {
    const created = userRepository.create({ email: "new@example.com", username: "new_user" });

    expect(userRepository.findById(created.id)).toEqual(created);
  });

  it("returns undefined for an unknown id", () => {
    expect(userRepository.findById(UNKNOWN_ID)).toBeUndefined();
  });
});

describe("userRepository.updateEmail", () => {
  // Olena не перша у сховищі, тож тест помітить оновлення не того запису.
  it("updates only the email of the requested user", () => {
    const created = { ...userRepository.create({ email: "new@example.com", username: "new_user" }) };

    const updated = userRepository.updateEmail(OLENA.id, "changed@example.com");

    expect(updated).toEqual({ ...OLENA, email: "changed@example.com" });
    expect(userRepository.findById(OLENA.id)).toEqual(updated);
    expect(userRepository.findByEmail("changed@example.com")).toEqual(updated);
    expect(userRepository.findByEmail(OLENA.email)).toBeUndefined();
    expect(userRepository.findById(JOHN.id)).toEqual(JOHN);
    expect(userRepository.findById(created.id)).toEqual(created);
  });

  it("does not change previously fetched objects", () => {
    const previouslyFetched = userRepository.findById(OLENA.id);

    userRepository.updateEmail(OLENA.id, "changed@example.com");

    expect(previouslyFetched).toEqual(OLENA);
  });

  it("returns undefined and changes nothing for an unknown id", () => {
    expect(userRepository.updateEmail(UNKNOWN_ID, "changed@example.com")).toBeUndefined();

    expect(userRepository.findByEmail("changed@example.com")).toBeUndefined();
    expect(userRepository.findById(UNKNOWN_ID)).toBeUndefined();
    expect(userRepository.findById(JOHN.id)).toEqual(JOHN);
    expect(userRepository.findById(OLENA.id)).toEqual(OLENA);
  });
});
