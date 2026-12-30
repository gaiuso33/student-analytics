import { useEffect, useState } from "react";
import { request } from "../api/client";

const SLOW_AFTER = 3000;
const RETRY_AFTER = 5000;
const MAX_TRIES = 12;

/**
 * Asks the server whether to offer the "Try the demo" button.
 * Free hosting puts the server to sleep, so this keeps trying for about a minute and reports when it is slow.
 */
export function useDemo() {
  const [state, setState] = useState({ enabled: false, slow: false });

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer;
    const slowTimer = setTimeout(() => setState((s) => ({ ...s, slow: true })), SLOW_AFTER);

    function finish(enabled) {
      clearTimeout(slowTimer);
      setState({ enabled, slow: false });
    }

    function check(triesLeft) {
      request("/api/auth/demo", { signal: controller.signal })
        .then((data) => finish(data.enabled === true))
        .catch((err) => {
          if (err.name === "AbortError") return;
          const unreachable = err.status === 0 || err.status >= 500;
          if (unreachable && triesLeft > 1) retryTimer = setTimeout(() => check(triesLeft - 1), RETRY_AFTER);
          else finish(false); // for example an older server without this endpoint
        });
    }
    check(MAX_TRIES);

    return () => {
      controller.abort();
      clearTimeout(slowTimer);
      clearTimeout(retryTimer);
    };
  }, []);

  return state;
}
