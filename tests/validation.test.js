import test from "node:test";
import assert from "node:assert/strict";
import {
  BOTTLE_BACKGROUNDS,
  BOTTLE_COLORS,
  BOTTLE_DECORATIONS,
  BOTTLE_STOPPERS,
  DEFAULT_BOTTLE_SETTINGS,
  LIMITS,
  MESSAGE_APPEARANCES,
  MESSAGE_CATEGORIES,
  MESSAGE_VISIBILITIES,
  NOTE_APPEARANCES,
  ValidationError,
  escapeHtml,
  isValidBottleId,
  isValidMessageId,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
  sanitizePlainText,
  validateFacebookProfileUrl,
  validateInstagramProfileUrl,
  validateBottleCreate,
  validateBottleId,
  validateBottleUpdate,
  validateMessageId,
  validateMessageInput,
  validateMessageUpdate,
} from "../lib/validation.js";

const VALID_BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const VALID_MESSAGE_ID = "QrStUvWxYz012345";

function validBottleInput(overrides = {}) {
  return {
    ownerName: "  Joshua  ",
    title: "  Wishes for 2027  ",
    ...overrides,
  };
}

function validationFields(error) {
  assert.ok(error instanceof ValidationError);
  assert.equal(error.statusCode, 400);
  return error.errors.map((entry) => entry.field);
}

test("sanitizePlainText collapses single-line whitespace and strips control characters", () => {
  assert.equal(sanitizePlainText("  Hello\n\tworld\u0000  "), "Hello world");
  assert.equal(sanitizePlainText("A\u0007B\u007FC"), "A B C");
  assert.equal(sanitizePlainText(42), "");
});

test("sanitizePlainText preserves useful line breaks in multiline text", () => {
  const input = "  First line  \r\n\r\n\r\nSecond\tline\u0000  \r\nThird line  ";
  assert.equal(sanitizePlainText(input, { multiline: true }), "First line\n\nSecond  line\nThird line");
});

test("validation exposes the canonical Phase 3 option lists and defaults", () => {
  assert.deepEqual(BOTTLE_COLORS, [
    "crystal-clear",
    "ocean-blue",
    "midnight-blue",
    "champagne-gold",
    "frosted-glass",
  ]);
  assert.deepEqual(BOTTLE_STOPPERS, ["classic-cork", "golden-cap", "silver-cap"]);
  assert.deepEqual(BOTTLE_DECORATIONS, [
    "golden-stars",
    "small-ribbons",
    "floating-sparkles",
    "new-year-confetti",
    "minimalist",
  ]);
  assert.deepEqual(BOTTLE_BACKGROUNDS, [
    "midnight-ocean",
    "starlit-sky",
    "golden-celebration",
    "moonlit-waves",
  ]);
  assert.deepEqual(MESSAGE_VISIBILITIES, ["owner-only", "link-access"]);
  assert.deepEqual(DEFAULT_BOTTLE_SETTINGS, {
    appearance: {
      color: "ocean-blue",
      stopper: "golden-cap",
      decoration: "golden-stars",
      background: "midnight-ocean",
    },
    messageVisibility: "owner-only",
  });
  assert.equal(LIMITS.ownerName, 40);
  assert.equal(LIMITS.title, 70);
  assert.equal(LIMITS.note, 250);
});

test("validateBottleCreate returns trimmed values and safe defaults", () => {
  const result = validateBottleCreate(validBottleInput());

  assert.deepEqual(result, {
    ownerName: "Joshua",
    title: "Wishes for 2027",
    note: "",
    appearance: { ...DEFAULT_BOTTLE_SETTINGS.appearance },
    messageVisibility: "owner-only",
  });
  assert.notEqual(result.appearance, DEFAULT_BOTTLE_SETTINGS.appearance);
});

test("validateBottleCreate accepts canonical customization values and sanitizes the note", () => {
  const result = validateBottleCreate({
    ownerName: "Maya",
    title: "New Year, Same Us",
    note: "  A little note for the year ahead.\r\n\r\nWith love.  ",
    appearance: {
      color: "champagne-gold",
      stopper: "classic-cork",
      decoration: "new-year-confetti",
      background: "golden-celebration",
    },
    messageVisibility: "link-access",
  });

  assert.equal(result.note, "A little note for the year ahead.\n\nWith love.");
  assert.deepEqual(result.appearance, {
    color: "champagne-gold",
    stopper: "classic-cork",
    decoration: "new-year-confetti",
    background: "golden-celebration",
  });
  assert.equal(result.messageVisibility, "link-access");
});

test("validateBottleCreate allows a partial appearance and fills omitted fields with defaults", () => {
  const result = validateBottleCreate(
    validBottleInput({ appearance: { color: "frosted-glass", background: "moonlit-waves" } }),
  );

  assert.deepEqual(result.appearance, {
    color: "frosted-glass",
    stopper: "golden-cap",
    decoration: "golden-stars",
    background: "moonlit-waves",
  });
});

test("validateBottleCreate reports missing, oversized, invalid, and unknown fields", () => {
  assert.throws(
    () =>
      validateBottleCreate({
        ownerName: "   ",
        title: "x".repeat(LIMITS.title + 1),
        note: "x".repeat(LIMITS.note + 1),
        appearance: {
          color: "neon-pink",
          stopper: "crown",
          decoration: "fireworks",
          background: "sunset",
          extra: "nope",
        },
        messageVisibility: "public",
        ownerKeyHash: "not-allowed",
      }),
    (error) => {
      const fields = validationFields(error);
      assert.ok(fields.includes("ownerName"));
      assert.ok(fields.includes("title"));
      assert.ok(fields.includes("note"));
      assert.ok(fields.includes("appearance.color"));
      assert.ok(fields.includes("appearance.stopper"));
      assert.ok(fields.includes("appearance.decoration"));
      assert.ok(fields.includes("appearance.background"));
      assert.ok(fields.includes("appearance.extra"));
      assert.ok(fields.includes("messageVisibility"));
      assert.ok(fields.includes("ownerKeyHash"));
      return true;
    },
  );
});

test("validateBottleCreate rejects non-object bodies and null or malformed fields", () => {
  assert.throws(() => validateBottleCreate(null), ValidationError);
  assert.throws(() => validateBottleCreate([]), ValidationError);
  assert.throws(() => validateBottleCreate("hello"), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ title: null })), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ ownerName: 123 })), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ note: null })), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ appearance: null })), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ appearance: "round" })), ValidationError);
  assert.throws(() => validateBottleCreate(validBottleInput({ messageVisibility: null })), ValidationError);
});

test("bottle text limits are counted in Unicode code points", () => {
  const emoji = "🌊";
  const accepted = validateBottleCreate({
    ownerName: emoji.repeat(LIMITS.ownerName),
    title: emoji.repeat(LIMITS.title),
    note: emoji.repeat(LIMITS.note),
  });
  assert.equal([...accepted.ownerName].length, LIMITS.ownerName);
  assert.equal([...accepted.title].length, LIMITS.title);
  assert.equal([...accepted.note].length, LIMITS.note);

  assert.throws(
    () => validateBottleCreate(validBottleInput({ title: emoji.repeat(LIMITS.title + 1) })),
    ValidationError,
  );
});

test("validateBottleUpdate accepts partial metadata, appearance, visibility, and pause/resume updates", () => {
  assert.deepEqual(validateBottleUpdate({ acceptingMessages: false }), { acceptingMessages: false });
  assert.deepEqual(
    validateBottleUpdate({
      ownerName: "  Maya  ",
      title: "  A New Title  ",
      note: "  Fresh note  ",
      messageVisibility: "link-access",
      appearance: { color: "crystal-clear", stopper: "silver-cap" },
    }),
    {
      ownerName: "Maya",
      title: "A New Title",
      note: "Fresh note",
      messageVisibility: "link-access",
      appearance: { color: "crystal-clear", stopper: "silver-cap" },
    },
  );
  assert.deepEqual(validateBottleUpdate({ note: "" }), { note: "" });
  assert.deepEqual(validateBottleUpdate({ note: "   " }), { note: "" });
});

test("validateBottleUpdate rejects empty, unknown, null, and invalid updates", () => {
  assert.throws(() => validateBottleUpdate({}), ValidationError);
  assert.throws(() => validateBottleUpdate(null), ValidationError);
  assert.throws(() => validateBottleUpdate([]), ValidationError);
  assert.throws(() => validateBottleUpdate({ ownerKeyHash: "abc" }), ValidationError);
  assert.throws(() => validateBottleUpdate({ acceptingMessages: "yes" }), ValidationError);
  assert.throws(() => validateBottleUpdate({ acceptingMessages: null }), ValidationError);
  assert.throws(() => validateBottleUpdate({ appearance: null }), ValidationError);
  assert.throws(() => validateBottleUpdate({ appearance: {} }), ValidationError);
  assert.throws(() => validateBottleUpdate({ appearance: { color: "neon" } }), ValidationError);
  assert.throws(() => validateBottleUpdate({ appearance: { size: "large" } }), ValidationError);
  assert.throws(() => validateBottleUpdate({ title: null }), ValidationError);
  assert.throws(() => validateBottleUpdate({ note: null }), ValidationError);
  assert.throws(() => validateBottleUpdate({ messageVisibility: "public" }), ValidationError);
});

test("validateBottleUpdate reports multiple invalid fields together", () => {
  assert.throws(
    () =>
      validateBottleUpdate({
        title: "x".repeat(LIMITS.title + 1),
        messageVisibility: "everyone",
        appearance: { decoration: "fireworks" },
      }),
    (error) => {
      const fields = validationFields(error);
      assert.ok(fields.includes("title"));
      assert.ok(fields.includes("messageVisibility"));
      assert.ok(fields.includes("appearance.decoration"));
      return true;
    },
  );
});

test("message schema exposes the exact Phase 2 categories and note appearances", () => {
  assert.deepEqual(MESSAGE_CATEGORIES, [
    "new-beginnings",
    "thank-you-2026",
    "dreams-wishes",
    "love-friendship",
    "encouragement",
    "dear-stranger",
    "random-thoughts",
  ]);
  assert.deepEqual(NOTE_APPEARANCES, ["classic", "midnight", "champagne", "starlight", "ocean"]);
  assert.equal(MESSAGE_APPEARANCES, NOTE_APPEARANCES);
  assert.equal(LIMITS.messageContent, 2000);
  assert.equal(LIMITS.senderName, 40);
  assert.equal(LIMITS.facebookUrl, 2048);
  assert.equal(LIMITS.instagramUrl, 2048);
});

function validMessageInput(overrides = {}) {
  return {
    senderName: "  Joshua  ",
    facebookUrl: "  https://www.facebook.com/joshua.profile  ",
    instagramUrl: "  https://www.instagram.com/joshua.profile/  ",
    content: "  Wishing you happiness and success in 2027!  ",
    category: "new-beginnings",
    appearance: "classic",
    consent: true,
    ...overrides,
  };
}

test("validateMessageInput returns sanitized plain text with category and appearance", () => {
  const result = validateMessageInput(
    validMessageInput({
      content: "  May the new year bring you quiet joy.\n\nAnd good coffee.  ",
      senderName: "  Sam  ",
      category: "dreams-wishes",
      appearance: "starlight",
    }),
  );

  assert.deepEqual(result, {
    senderName: "Sam",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "May the new year bring you quiet joy.\n\nAnd good coffee.",
    category: "dreams-wishes",
    appearance: "starlight",
    consent: true,
  });
});

test("validateMessageInput accepts only safe HTTPS Facebook profile URLs on the allowlist", () => {
  const valid = [
    ["https://facebook.com/jane.doe", "https://facebook.com/jane.doe"],
    ["https://www.facebook.com/your.profile", "https://www.facebook.com/your.profile"],
    ["https://m.facebook.com/jane.doe/", "https://m.facebook.com/jane.doe/"],
    ["https://web.facebook.com/jane.doe?mibextid=abc", "https://web.facebook.com/jane.doe"],
    [
      "https://www.facebook.com/profile.php?id=100012345678901",
      "https://www.facebook.com/profile.php?id=100012345678901",
    ],
    [
      "https://m.facebook.com/profile.php?id=12345&mibextid=abc#fragment",
      "https://m.facebook.com/profile.php?id=12345",
    ],
    [
      "https://www.facebook.com/people/person-name/123456789",
      "https://www.facebook.com/people/person-name/123456789",
    ],
    [
      "https://www.facebook.com/people/Person-Name/123456789/",
      "https://www.facebook.com/people/Person-Name/123456789/",
    ],
    ["  HTTPS://WWW.FACEBOOK.COM/Jane.Doe  ", "https://www.facebook.com/Jane.Doe"],
  ];

  for (const [input, expected] of valid) {
    assert.equal(normalizeFacebookProfileUrl(input), expected, input);
    assert.equal(validateFacebookProfileUrl(input).valid, true, input);
    assert.equal(
      validateMessageInput(validMessageInput({ facebookUrl: input })).facebookUrl,
      expected,
      input,
    );
  }

  const missing = [undefined, "", "   "];
  for (const facebookUrl of missing) {
    const input = validMessageInput();
    if (facebookUrl === undefined) {
      delete input.facebookUrl;
    } else {
      input.facebookUrl = facebookUrl;
    }
    assert.throws(
      () => validateMessageInput(input),
      (error) => {
        assert.ok(validationFields(error).includes("facebookUrl"), JSON.stringify(facebookUrl));
        assert.equal(
          error.errors.find((entry) => entry.field === "facebookUrl")?.message,
          "Please enter your Facebook profile link.",
        );
        return true;
      },
      JSON.stringify(facebookUrl),
    );
  }

  const nonProfile = [
    "https://facebook.com/groups/some-group",
    "https://facebook.com/jane.doe/posts/123",
    "https://www.facebook.com/reel/example/",
    "https://www.facebook.com/share/p/example/",
    "https://www.facebook.com/watch/",
    "https://www.facebook.com/marketplace/",
    "https://www.facebook.com/pages/example/",
  ];
  for (const facebookUrl of nonProfile) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ facebookUrl })),
      (error) => {
        assert.ok(validationFields(error).includes("facebookUrl"), facebookUrl);
        assert.equal(
          error.errors.find((entry) => entry.field === "facebookUrl")?.message,
          "Please enter your personal profile link, not a post or video link.",
        );
        return true;
      },
      facebookUrl,
    );
  }

  const invalid = [
    null,
    "http://facebook.com/jane.doe",
    "https://facebook.com.evil.example/jane.doe",
    "https://evil.example/facebook.com/jane.doe",
    "https://facebook.com@evil.example/jane.doe",
    "https://evil.example@facebook.com/jane.doe",
    "https://facebook.com:8443/jane.doe",
    "https://facebook.com./jane.doe",
    "https://www.facebook.com\\@evil.example/jane.doe",
    "https://fb.com/jane.doe",
    "https://www.fb.com/jane.doe",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "not a url",
    "https://facebook.com/",
    "https://facebook.com/jane%2Fdoe",
    "https://facebook.com/jane doe",
    "https://facebook.com/profile.php",
    "https://facebook.com/profile.php?id=",
    "https://facebook.com/profile.php?id=abc",
    "https://facebook.com/profile.php?id=123&id=456",
    "https://facebook.com/people/person-name/abc",
    "https://facebook.com/" + "a".repeat(2030),
    12345,
    {},
  ];

  for (const facebookUrl of invalid) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ facebookUrl })),
      (error) => {
        assert.ok(validationFields(error).includes("facebookUrl"), JSON.stringify(facebookUrl));
        assert.equal(
          error.errors.find((entry) => entry.field === "facebookUrl")?.message,
          "Please provide a valid Facebook profile URL.",
        );
        return true;
      },
      JSON.stringify(facebookUrl),
    );
  }
});

test("validateMessageInput accepts only safe HTTPS Instagram profile URLs on the allowlist", () => {
  const valid = [
    ["https://www.instagram.com/username/", "https://www.instagram.com/username/"],
    ["https://instagram.com/username", "https://instagram.com/username"],
    ["https://m.instagram.com/username/", "https://m.instagram.com/username/"],
    ["https://www.instagram.com/your.username/?igsh=abc", "https://www.instagram.com/your.username/"],
    ["  HTTPS://WWW.INSTAGRAM.COM/Jane_Doe  ", "https://www.instagram.com/Jane_Doe"],
  ];

  for (const [input, expected] of valid) {
    assert.equal(normalizeInstagramProfileUrl(input), expected, input);
    assert.equal(validateInstagramProfileUrl(input).valid, true, input);
    assert.equal(
      validateMessageInput(validMessageInput({ instagramUrl: input })).instagramUrl,
      expected,
      input,
    );
  }

  const missing = [undefined, "", "   "];
  for (const instagramUrl of missing) {
    const input = validMessageInput();
    if (instagramUrl === undefined) {
      delete input.instagramUrl;
    } else {
      input.instagramUrl = instagramUrl;
    }
    assert.throws(
      () => validateMessageInput(input),
      (error) => {
        assert.ok(validationFields(error).includes("instagramUrl"), JSON.stringify(instagramUrl));
        assert.equal(
          error.errors.find((entry) => entry.field === "instagramUrl")?.message,
          "Please enter your Instagram profile link.",
        );
        return true;
      },
      JSON.stringify(instagramUrl),
    );
  }

  const nonProfile = [
    "https://www.instagram.com/p/example/",
    "https://www.instagram.com/reel/example/",
    "https://www.instagram.com/stories/username/123456/",
    "https://www.instagram.com/explore/",
    "https://www.instagram.com/direct/",
    "https://www.instagram.com/hashtag/example/",
    "https://www.instagram.com/locations/example/",
    "https://www.instagram.com/share/example/",
  ];
  for (const instagramUrl of nonProfile) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ instagramUrl })),
      (error) => {
        assert.ok(validationFields(error).includes("instagramUrl"), instagramUrl);
        assert.equal(
          error.errors.find((entry) => entry.field === "instagramUrl")?.message,
          "Please enter your personal profile link, not a post or video link.",
        );
        return true;
      },
      instagramUrl,
    );
  }

  const invalid = [
    null,
    "http://www.instagram.com/username",
    "https://www.instagram.com.evil.example/username/",
    "https://evil.example/instagram.com/username",
    "https://instagram.com@evil.example/username",
    "https://evil.example@instagram.com/username",
    "https://instagram.com:8443/username",
    "https://instagram.com./username",
    "https://www.instagram.com\\@evil.example/username",
    "https://fb.com/username",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "not a url",
    "https://www.instagram.com/",
    "https://www.instagram.com/username/extra",
    "https://www.instagram.com/user%2Fname",
    "https://www.instagram.com/username name",
    "https://www.instagram.com/.username",
    "https://www.instagram.com/username.",
    "https://www.instagram.com/" + "a".repeat(2030),
    12345,
    {},
  ];

  for (const instagramUrl of invalid) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ instagramUrl })),
      (error) => {
        assert.ok(validationFields(error).includes("instagramUrl"), JSON.stringify(instagramUrl));
        assert.equal(
          error.errors.find((entry) => entry.field === "instagramUrl")?.message,
          "Please provide a valid Instagram profile URL.",
        );
        return true;
      },
      JSON.stringify(instagramUrl),
    );
  }
});

test("validateMessageInput requires explicit consent and exact friendly field messages", () => {
  for (const consent of [undefined, null, false, "true", 1, {}]) {
    const input = validMessageInput();
    if (consent === undefined) {
      delete input.consent;
    } else {
      input.consent = consent;
    }
    assert.throws(
      () => validateMessageInput(input),
      (error) => {
        assert.ok(validationFields(error).includes("consent"), JSON.stringify(consent));
        assert.equal(
          error.errors.find((entry) => entry.field === "consent")?.message,
          "Please acknowledge the privacy notice.",
        );
        return true;
      },
      JSON.stringify(consent),
    );
  }

  for (const senderName of ["", "   ", "\u200B\uFEFF"]) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ senderName })),
      (error) => {
        assert.equal(
          error.errors.find((entry) => entry.field === "senderName")?.message,
          "Please enter your name.",
        );
        return true;
      },
    );
  }

  for (const content of ["", "   \n\n  ", "\u200B\u2060"]) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ content })),
      (error) => {
        assert.equal(
          error.errors.find((entry) => entry.field === "content")?.message,
          "Please write a message before sending.",
        );
        return true;
      },
    );
  }
});

test("validateMessageInput accepts every canonical category and note appearance", () => {
  for (const category of MESSAGE_CATEGORIES) {
    assert.equal(validateMessageInput(validMessageInput({ category })).category, category);
  }
  for (const appearance of NOTE_APPEARANCES) {
    assert.equal(validateMessageInput(validMessageInput({ appearance })).appearance, appearance);
  }
  assert.equal(
    validateMessageInput(validMessageInput({ appearance: "champagne-gold" })).appearance,
    "champagne",
  );
  assert.equal(
    validateMessageInput(validMessageInput({ appearance: "midnight-blue" })).appearance,
    "midnight",
  );
});

test("validateMessageInput rejects missing, blank, anonymous, and invisible-only sender names", () => {
  const invalidNames = [
    undefined,
    null,
    "",
    "   ",
    "Anonymous",
    "anonymous",
    "  AnOnYmOuS  ",
    "Anonymous User",
    "Anon",
    "Guest",
    "!!!",
    "🌊",
    "\u200B\u200C\u2060\uFEFF",
    "x".repeat(LIMITS.senderName + 1),
  ];

  for (const senderName of invalidNames) {
    const input = validMessageInput();
    if (senderName === undefined) {
      delete input.senderName;
    } else {
      input.senderName = senderName;
    }
    assert.throws(
      () => validateMessageInput(input),
      (error) => {
        const fields = validationFields(error);
        assert.ok(fields.includes("senderName"), JSON.stringify(senderName));
        return true;
      },
      JSON.stringify(senderName),
    );
  }
});

test("validateMessageInput rejects empty, invisible-only, and oversized content", () => {
  const invalidContents = [
    undefined,
    null,
    "",
    "   \n\n  ",
    "\u200B\u200C\u200D\u2060\uFEFF",
    "\u034F\uFE00",
    "x".repeat(LIMITS.messageContent + 1),
    " ".repeat(LIMITS.messageContent) + "x",
    "x" + "\n".repeat(LIMITS.messageContent),
  ];

  for (const content of invalidContents) {
    const input = validMessageInput();
    if (content === undefined) {
      delete input.content;
    } else {
      input.content = content;
    }
    assert.throws(
      () => validateMessageInput(input),
      (error) => {
        const fields = validationFields(error);
        assert.ok(fields.includes("content"), JSON.stringify(content));
        return true;
      },
    );
  }
});

test("validateMessageInput rejects missing and invalid category or appearance and unknown fields", () => {
  assert.throws(
    () =>
      validateMessageInput({
        senderName: "Joshua",
        content: "Happy 2027!",
        category: "not-a-category",
        appearance: "neon",
        html: "<script>alert(1)</script>",
      }),
    (error) => {
      const fields = validationFields(error);
      assert.ok(fields.includes("category"));
      assert.ok(fields.includes("appearance"));
      assert.ok(fields.includes("html"));
      return true;
    },
  );

  assert.throws(
    () => validateMessageInput({ senderName: "Joshua", content: "Happy 2027!" }),
    (error) => {
      const fields = validationFields(error);
      assert.ok(fields.includes("category"));
      assert.ok(fields.includes("appearance"));
      return true;
    },
  );

  assert.throws(() => validateMessageInput(null), ValidationError);
  assert.throws(() => validateMessageInput([]), ValidationError);
  assert.throws(() => validateMessageInput("hello"), ValidationError);
  assert.throws(
    () => validateMessageInput(validMessageInput({ category: null })),
    ValidationError,
  );
  assert.throws(
    () => validateMessageInput(validMessageInput({ appearance: null })),
    ValidationError,
  );
});

test("visitor content is preserved as plain text and escaped only for HTML output", () => {
  const payload = '<img src=x onerror="alert(1)"> & <script>alert(2)</script>';
  const result = validateMessageInput(
    validMessageInput({
      content: payload,
      senderName: "<b>Sam</b>",
    }),
  );

  assert.equal(result.content, payload);
  assert.equal(result.senderName, "<b>Sam</b>");
  assert.equal(
    escapeHtml(result.content),
    "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &lt;script&gt;alert(2)&lt;/script&gt;",
  );
  assert.equal(escapeHtml(result.senderName), "&lt;b&gt;Sam&lt;/b&gt;");
  assert.equal(escapeHtml("'single'"), "&#39;single&#39;");
});

test("message length is counted in Unicode code points", () => {
  const emoji = "🌊";
  const accepted = validateMessageInput(
    validMessageInput({
      content: emoji.repeat(LIMITS.messageContent),
      senderName: "Sam",
    }),
  );
  assert.equal([...accepted.content].length, LIMITS.messageContent);

  assert.throws(
    () =>
      validateMessageInput(
        validMessageInput({
          content: emoji.repeat(LIMITS.messageContent + 1),
          senderName: "Sam",
        }),
      ),
    ValidationError,
  );
});

test("message length counts spaces and line breaks toward the limit", () => {
  const spacesAtLimit = validateMessageInput(
    validMessageInput({ content: "a".repeat(LIMITS.messageContent - 1) + " " }),
  );
  assert.equal(spacesAtLimit.content.length, LIMITS.messageContent - 1);

  const linesAtLimit = validateMessageInput(
    validMessageInput({ content: "a\n".repeat(LIMITS.messageContent / 2) }),
  );
  assert.equal([...linesAtLimit.content].length, LIMITS.messageContent - 1);

  for (const content of [
    "a".repeat(LIMITS.messageContent - 1) + "  ",
    "a\n".repeat(LIMITS.messageContent / 2) + "a",
  ]) {
    assert.throws(
      () => validateMessageInput(validMessageInput({ content })),
      (error) => {
        assert.ok(error instanceof ValidationError);
        const entry = error.errors.find((item) => item.field === "content");
        assert.ok(entry);
        assert.match(entry.message, /2,000 characters or fewer/);
        return true;
      },
    );
  }
});

test("validateMessageUpdate accepts partial status updates and rejects invalid updates", () => {
  assert.deepEqual(validateMessageUpdate({ isRead: true }), { isRead: true });
  assert.deepEqual(validateMessageUpdate({ isSaved: false }), { isSaved: false });
  assert.deepEqual(validateMessageUpdate({ isRead: false, isSaved: true }), {
    isRead: false,
    isSaved: true,
  });

  assert.throws(() => validateMessageUpdate({}), ValidationError);
  assert.throws(() => validateMessageUpdate(null), ValidationError);
  assert.throws(() => validateMessageUpdate([]), ValidationError);
  assert.throws(() => validateMessageUpdate({ content: "nope" }), ValidationError);
  assert.throws(() => validateMessageUpdate({ isRead: "yes" }), ValidationError);
  assert.throws(() => validateMessageUpdate({ isSaved: 1 }), ValidationError);
  assert.throws(() => validateMessageUpdate({ isRead: null }), ValidationError);
});

test("ID validators accept 16-character URL-safe IDs and reject unsafe values", () => {
  assert.equal(isValidBottleId(VALID_BOTTLE_ID), true);
  assert.equal(isValidMessageId(VALID_MESSAGE_ID), true);
  assert.equal(isValidBottleId("short"), false);
  assert.equal(isValidBottleId("AbCdEfGhIjKlMnOp!"), false);
  assert.equal(isValidBottleId("AbCdEfGhIjKlMnO "), false);
  assert.equal(isValidBottleId(null), false);

  assert.equal(validateBottleId(VALID_BOTTLE_ID), VALID_BOTTLE_ID);
  assert.equal(validateMessageId(VALID_MESSAGE_ID), VALID_MESSAGE_ID);
  assert.throws(() => validateBottleId("not-valid"), ValidationError);
  assert.throws(() => validateMessageId("not-valid"), ValidationError);
});
