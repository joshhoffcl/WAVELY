export const NEW_YEAR_2027_TARGET_ISO = "2027-01-01T00:00:00+08:00";
export const NEW_YEAR_2027_TIMEZONE = "Asia/Manila";
export const NEW_YEAR_2027_TARGET_MS = Date.parse(NEW_YEAR_2027_TARGET_ISO);
export const COUNTDOWN_CELEBRATION_TITLE = "HAPPY NEW YEAR 2027";
export const COUNTDOWN_CELEBRATION_COPY = "Here's to new beginnings and beautiful messages.";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const SECOND_MS = 1_000;

export function getCountdownState(nowMs = Date.now()) {
  const numericNow = Number(nowMs);
  const now = Number.isFinite(numericNow) ? numericNow : Date.now();
  const remainingMs = Math.max(0, NEW_YEAR_2027_TARGET_MS - now);
  const isCelebrating = now >= NEW_YEAR_2027_TARGET_MS;
  const totalSeconds = Math.floor(remainingMs / SECOND_MS);

  return Object.freeze({
    targetIso: NEW_YEAR_2027_TARGET_ISO,
    targetMs: NEW_YEAR_2027_TARGET_MS,
    timezone: NEW_YEAR_2027_TIMEZONE,
    remainingMs,
    isCelebrating,
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  });
}

export function formatCountdownUnit(value) {
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
  return String(safe).padStart(2, "0");
}

export function formatCountdownAriaLabel(state) {
  if (state.isCelebrating) {
    return `${COUNTDOWN_CELEBRATION_TITLE}. ${COUNTDOWN_CELEBRATION_COPY}`;
  }
  const parts = [
    `${state.days} ${state.days === 1 ? "day" : "days"}`,
    `${state.hours} ${state.hours === 1 ? "hour" : "hours"}`,
    `${state.minutes} ${state.minutes === 1 ? "minute" : "minutes"}`,
    `${state.seconds} ${state.seconds === 1 ? "second" : "seconds"}`,
  ];
  return `Time remaining until New Year 2027 in ${state.timezone}: ${parts.join(", ")}.`;
}

function setText(root, selector, text) {
  const element = root.querySelector(selector);
  if (element && element.textContent !== text) {
    element.textContent = text;
  }
}

export function renderCountdown(root, state = getCountdownState()) {
  if (!root) {
    return state;
  }

  const celebrating = Boolean(state.isCelebrating);
  root.dataset.state = celebrating ? "celebrating" : "counting";

  const title = root.querySelector("#countdown-title");
  const subtitle = root.querySelector("#countdown-subtitle");
  if (title) {
    setText(root, "#countdown-title", celebrating ? COUNTDOWN_CELEBRATION_TITLE : "Counting down to 2027");
  }
  if (subtitle) {
    setText(
      root,
      "#countdown-subtitle",
      celebrating
        ? COUNTDOWN_CELEBRATION_COPY
        : "New Year begins January 1, 2027 at 12:00 AM in Asia/Manila (UTC+8).",
    );
  }

  const timer = root.querySelector("#countdown-timer");
  if (timer) {
    timer.hidden = celebrating;
    timer.setAttribute("aria-label", formatCountdownAriaLabel(state));
  }

  const units = [
    ["#countdown-days", state.days],
    ["#countdown-hours", state.hours],
    ["#countdown-minutes", state.minutes],
    ["#countdown-seconds", state.seconds],
  ];
  for (const [selector, value] of units) {
    setText(root, selector, formatCountdownUnit(value));
  }

  const celebration = root.querySelector("#countdown-celebration");
  if (celebration) {
    celebration.hidden = !celebrating;
  }

  return state;
}

export function initCountdown({
  root = typeof document !== "undefined" ? document.getElementById("new-year-countdown") : null,
  now = () => Date.now(),
  setIntervalImpl = typeof window !== "undefined" ? window.setInterval.bind(window) : setInterval,
  clearIntervalImpl = typeof window !== "undefined" ? window.clearInterval.bind(window) : clearInterval,
  intervalMs = 1000,
} = {}) {
  if (!root) {
    return {
      start() {
        return getCountdownState(now());
      },
      stop() {},
      update() {
        return getCountdownState(now());
      },
      getState() {
        return getCountdownState(now());
      },
      isRunning() {
        return false;
      },
    };
  }

  let timerId = null;

  const stopTimer = () => {
    if (timerId !== null) {
      clearIntervalImpl(timerId);
      timerId = null;
    }
  };

  const update = () => {
    const state = getCountdownState(now());
    renderCountdown(root, state);
    if (state.isCelebrating) {
      stopTimer();
    }
    return state;
  };

  const start = () => {
    const state = update();
    if (state.isCelebrating || timerId !== null) {
      return state;
    }
    timerId = setIntervalImpl(() => {
      update();
    }, intervalMs);
    return state;
  };

  const stop = () => {
    stopTimer();
  };

  return {
    start,
    stop,
    update,
    getState: () => getCountdownState(now()),
    isRunning: () => timerId !== null,
  };
}
