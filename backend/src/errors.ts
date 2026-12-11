/** An error to map HTTP status */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
