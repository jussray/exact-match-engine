// Publish a fresh token only after provider verification. Never let an older
// async lookup reopen a workspace after the session switches or closes.
export function createSessionObserver<T>(
  verify: (token: string) => Promise<T | null>,
  publish: (identity: T | null, ready: boolean) => void,
  defer: (task: () => void) => void = (task) => {
    setTimeout(task, 0);
  },
) {
  let generation = 0;
  let verifiedToken: string | null = null;
  return {
    observe(token: string | null) {
      const attempt = ++generation;
      if (!token) {
        verifiedToken = null;
        publish(null, true);
        return;
      }
      if (token !== verifiedToken) {
        verifiedToken = null;
        publish(null, false);
      }
      defer(() => {
        if (attempt !== generation) return;
        void (async () => {
          let identity: T | null = null;
          try {
            identity = await verify(token);
          } catch {
            /* Fail closed. */
          }
          if (attempt !== generation) return;
          verifiedToken = identity ? token : null;
          publish(identity, true);
        })();
      });
    },
    invalidate() {
      generation++;
      verifiedToken = null;
    },
  };
}
