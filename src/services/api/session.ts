// Each login has its own cancellation scope, even for the same user and token.
let session = new AbortController();

export const sessionSignal = () => session.signal;

export function endSessionRequests() {
  const previous = session;
  session = new AbortController();
  previous.abort();
}
