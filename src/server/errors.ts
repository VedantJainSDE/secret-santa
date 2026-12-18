/** An error whose message is safe to show to the user. */
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserError";
  }
}

export const assertUser: (condition: unknown, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new UserError(message);
};
