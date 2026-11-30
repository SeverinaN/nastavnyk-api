import { normalizeEmail, validateEmail } from "./rules";

describe("normalizeEmail", () => {
  it.each([
    ["john@example.com", "john@example.com"],
    ["John@Example.COM", "john@example.com"],
    ["  john@example.com  ", "john@example.com"],
    ["\tJOHN@example.com\n", "john@example.com"],
    ["   ", ""],
    ["", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeEmail(input)).toBe(expected);
  });

  it("keeps whitespace inside the value", () => {
    expect(normalizeEmail(" Jo Hn@example.com ")).toBe("jo hn@example.com");
  });
});

describe("validateEmail", () => {
  it.each(["john@example.com", "john.doe+tag@mail.example.com"])(
    "returns no errors for %j",
    (email) => {
      expect(validateEmail(email)).toEqual([]);
    },
  );

  it.each([
    "",
    "not-an-email",
    "@example.com",
    "john@",
    "john@example",
    "john@@example.com",
    "jo hn@example.com",
    " john@example.com ",
  ])("returns the email error for %j", (email) => {
    expect(validateEmail(email)).toEqual(["must be a valid email"]);
  });
});
