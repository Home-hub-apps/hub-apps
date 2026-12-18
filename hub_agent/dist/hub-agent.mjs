// ../packages/core/src/hub-wire.ts
var HUB_WIRE_VERSION = 1;
var HUB_WIRE_READABLE = Object.freeze([HUB_WIRE_VERSION]);
var HUB_STATE_DOCUMENT = "system";
var hubTopics = Object.freeze({
  events: (hubId) => `hubs/${hubId}/events`,
  replies: (hubId) => `hubs/${hubId}/replies`,
  commands: (hubId) => `hubs/${hubId}/commands`,
  desired: (hubId) => `hubs/${hubId}/desired`
});
var HUB_WIRE_LIMITS = Object.freeze({
  /** Largest message per channel, in bytes of UTF-8 JSON. Checked before anything is parsed. */
  bytes: Object.freeze({
    reported: 4096,
    events: 16384,
    reply: 65536,
    desired: 1024,
    command: 1024
  }),
  eventsPerBatch: 50,
  devicesPerChange: 20,
  devicesPerReply: 300,
  foundPerReply: 100,
  reasons: 8,
  wireVersions: 4,
  text: 80
});
var HUB_PUBLISH_CAPS = Object.freeze({
  /** At most one state report in this time, except when something in it changed. */
  reportEveryMs: 5 * 6e4,
  eventsPerHour: 60,
  /** Wait between reconnects: doubles from min to max. */
  reconnectBackoffMs: Object.freeze({ min: 1e3, max: 15 * 6e4 })
});
var HUB_REPORT_EVERY = Object.freeze({ minS: 300, maxS: 900, defaultS: 900 });
var HUB_CONTEXT_LIMITS = Object.freeze({
  idsMax: 10,
  areasMax: 8,
  limitMax: 200,
  limitDefault: 100,
  /** Areas named on one page: at most one per entity, and never more than this. */
  areasPerReply: 100,
  /** The hub's own cut, under the reply channel's 64 KB. */
  replyBudgetBytes: 60 * 1024,
  /** A hub answers at most this many reads a minute; more are refused as `too-soon` (`commandRefusal`). */
  readsPerMinute: 6,
  /** Most entities a home is counted to have. */
  totalMax: 1e4
});
var HUB_CONTEXT_ATTRS = [
  "temperature",
  "current_temperature",
  "humidity",
  "brightness_pct",
  "color_temp_kelvin",
  "current_position",
  "percentage",
  "fan_mode",
  "volume_level",
  "device_class"
];
var HUB_CONTEXT_STATELESS_KINDS = Object.freeze([
  "alarm_control_panel",
  "lock"
]);
var HUB_CONTEXT_WIDE_KINDS = ["person", "device_tracker", "zone", "camera"];
var HUB_BENCH_WIDE_UNTIL = "2027-02-01T00:00:00.000Z";
var HUB_CONTEXT_WIDE_ATTRS_BY_KIND = Object.freeze({
  person: ["latitude", "longitude", "gps_accuracy"],
  device_tracker: ["latitude", "longitude", "gps_accuracy", "source_type", "battery_level"],
  zone: ["latitude", "longitude", "radius"],
  camera: [],
  media_player: ["media_title", "media_artist", "media_album_name"]
});
var WIDE_ONLY_ATTRS = HUB_CONTEXT_WIDE_KINDS;
var HUB_UPDATE_PARTS = [
  "supervisor",
  "plugins",
  "os",
  "core",
  "updater",
  "agent"
];
var HUB_APP_PARTS = ["updater", "agent"];
var HUB_UPDATE_STATES = [
  "idle",
  "started",
  "waiting-health",
  "done",
  "failed",
  "rolled-back",
  "refused"
];
var HUB_UPDATE_REASONS = [
  "held",
  "stale-assignment",
  "assignment-refused",
  "busy",
  "downgrade",
  "below-floor",
  "digest-mismatch",
  "more-permissions",
  "version-not-available",
  "no-space",
  "unhealthy",
  "no-internet",
  "backup-failed",
  "update-failed",
  "no-health",
  "restore-failed"
];
var HUB_READ_COMMANDS = [
  "health.ping",
  "devices.list",
  "network.search",
  "reset",
  "context.read"
];
var HUB_FEATURES = ["context.read", "context.read.wide", "entity.act"];
var HUB_ACTION_COMMANDS = ["notification.create", "entity.act"];
var HUB_MAINTENANCE_COMMANDS = [
  "agent.update",
  "agent.restart",
  "core.restart",
  "core.update",
  "supervisor.update"
];
var HUB_MAINTENANCE_SLICE_1 = Object.freeze([
  "agent.update",
  "agent.restart",
  "core.restart"
]);
var HUB_MAINTENANCE_UPDATES = [
  "agent.update",
  "core.update",
  "supervisor.update"
];
var HUB_MAINTENANCE_LATEST = "latest";
var HUB_MAINTENANCE_PART = Object.freeze({
  "agent.update": "agent",
  "core.update": "core",
  "supervisor.update": "supervisor"
});
var HUB_MAINTENANCE_APPROVAL = /^apr-m-[A-Za-z0-9_-]{8,58}$/;
var HUB_MAINTENANCE_LIMITS = Object.freeze({
  /** A maintenance command lives at most this long (shorter than other commands). */
  lifetimeMs: 5 * 6e4,
  /** A hub starts at most one maintenance command in this time, whatever its kind. */
  minGapMs: 10 * 6e4
});
var HUB_COMMANDS = [
  ...HUB_READ_COMMANDS,
  ...HUB_ACTION_COMMANDS,
  ...HUB_MAINTENANCE_COMMANDS
];
var HUB_NOTIFICATION_MESSAGES = ["link-check"];
var HUB_ACT_INTENTS = [
  "turn_on",
  "turn_off",
  "set_brightness",
  "set_percentage",
  "open",
  "close",
  "set_position",
  "stop"
];
var HUB_ACT_KINDS = Object.freeze({
  turn_on: ["light", "switch", "fan"],
  turn_off: ["light", "switch", "fan"],
  set_brightness: ["light"],
  set_percentage: ["fan"],
  open: ["cover"],
  close: ["cover"],
  set_position: ["cover"],
  stop: ["cover"]
});
var HUB_ACT_COVER_CLASSES = ["shade", "blind", "curtain", "shutter"];
var HUB_ACT_IDS_MAX = 5;
var HUB_APPROVAL_LABELS = Object.freeze({ founder: "apr-f-", agent: "apr-a-" });
var HUB_COMMAND_ERRORS = [
  "wrong-hub",
  "wrong-assignment",
  "clock-not-set",
  "not-yet-valid",
  "expired",
  "already-run",
  "refused-while-assigned",
  "too-soon",
  "not-ready",
  "too-large",
  "failed",
  /** An action on a hub that is not in a home: there is no household whose approval counts. */
  "not-assigned",
  /** An action whose approval id this hub has already used, whatever the outcome. */
  "approval-used",
  /**
   * `entity.act` named an entity the hub may not act on now: not exposed to its voice
   * assistant, not of a kind the verb allows, a covering whose class is not a window shade, or
   * not there at all. Nothing ran.
   */
  "not-allowed",
  /** Maintenance (record 0168): an update or a restart is already running on the hub. */
  "busy",
  /** Maintenance: an update while the cloud's `hold` is on. */
  "held",
  /** Maintenance: the target is older than what runs. */
  "downgrade",
  /** Maintenance: the target is not the version the hub is offered, or it cannot tell. */
  "version-not-available",
  /** Maintenance: the target is what already runs. Nothing ran. */
  "not-needed"
];
var HUB_COMMAND_MAX_LIFETIME_MS = 10 * 6e4;
var HUB_COMMAND_MAX_SKEW_MS = 2 * 6e4;
var HUB_RESET_MIN_GAP_MS = 24 * 60 * 6e4;
var HUB_ACTION_CAPS = Object.freeze({ perWindow: 10, windowMs: 60 * 6e4 });
function hubActionsInWindow(startedAt, now) {
  const t = now.getTime();
  return startedAt.filter((at) => !(t - at.getTime() >= HUB_ACTION_CAPS.windowMs)).length;
}
var HUB_ENTITY_EVENT_KINDS = ["leak", "alarm", "power", "offline", "online"];
var HUB_EVENT_ENTITY_KINDS = ["binary_sensor"];
var HUB_DEVICE_KINDS = [
  "alarm_control_panel",
  "binary_sensor",
  "climate",
  "cover",
  "fan",
  "light",
  "lock",
  "media_player",
  "sensor",
  "switch",
  "valve",
  "vacuum",
  "water_heater"
];
var HUB_STATELESS_DEVICE_KINDS = Object.freeze([
  "alarm_control_panel",
  "cover",
  "lock",
  "media_player"
]);
var HUB_CORE_TRANSPORTS = ["direct-socket", "proxy-socket", "proxy-tcp"];
var HUB_CORE_ACCESS = ["admin", "user", "none", "unknown"];
var HUB_EVENT_STATES = ["on", "off", "unavailable", "unknown"];
var HUB_HOME_EVENT_TYPES = ["entity", "devices"];
var HUB_SYSTEM_EVENT_TYPES = ["boot", "update", "reset"];
var HUB_ASSIGNMENT_MAX = 1e9;
var HUB_ASSIGNMENT_MAX_STEP = 16;
var isHubMaintenanceCommand = (request) => HUB_MAINTENANCE_COMMANDS.includes(request.name);
var isHubActionCommand = (request) => !HUB_READ_COMMANDS.includes(request.name) && !isHubMaintenanceCommand(request);
var HUB_MAINTENANCE_STATES = ["started", "waiting-health", "done", "failed"];
var HUB_MAINTENANCE_REASONS = [
  /** The platform refused or failed the call (its text never leaves the hub). */
  "platform-refused",
  /** The core's own configuration check refused a restart. */
  "config-invalid",
  /** The backup before an update failed, so nothing was updated. */
  "backup-failed",
  "no-space",
  /** What was restarted or updated did not come back healthy in time. */
  "not-back",
  /** The platform rolled the core back to the version before (its own health check). */
  "rolled-back",
  /** The hub's App started again and found the version it had before: the update did not land. */
  "update-failed"
];
var HubWireError = class extends Error {
  constructor(channel, reason, rule) {
    super(`Hub wire: ${channel} message refused (${reason})`);
    this.channel = channel;
    this.reason = reason;
    this.rule = rule;
    this.name = "HubWireError";
  }
  channel;
  reason;
  rule;
  code = "HUB_WIRE";
};
var RE = {
  // "hub-" and 8 characters of the bench's alphabet (no i, l, o or u).
  hubId: /^hub-[0-9a-hjkmnp-tv-z]{8}$/,
  id: /^[A-Za-z0-9_-]{8,64}$/,
  // Two or three groups of digits, then at most one short tag: 18.4, 2026.12.1, 2026.12.1b0,
  // 2026.12.0.dev3. Never four groups: that is the shape of a network address.
  version: /^\d{1,5}(?:\.\d{1,5}){1,2}(?:[.-]?[a-z]{1,8}\d{0,12})?$/,
  appVersion: /^\d{1,4}\.\d{1,4}\.\d{1,4}$/,
  digest: /^sha256:[0-9a-f]{64}$/,
  // The one form `Date.prototype.toISOString` writes.
  iso: /^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
  token: /^[a-z0-9_]{1,40}$/,
  machine: /^[a-z0-9_-]{1,32}$/,
  entityId: /^([a-z_]{1,32})\.[a-z0-9_]{1,64}$/,
  // A short word, or a plain number with at most two decimals. Never two numbers, never dots in a row.
  deviceState: /^(?:[a-z][a-z0-9_]{0,31}|-?\d{1,6}(?:\.\d{1,2})?)$/,
  // An area id as the home platform makes it from a name.
  areaId: /^[a-z0-9_]{1,64}$/,
  // A unit of measurement: °C, %, kWh, µg/m³, lx. Letters and a few signs only: no digit, no space.
  unit: /^[A-Za-z°%µ³²/·.]{1,12}$/u
};
var ADDRESSES = [
  // Six pairs of hex digits with a separator, or three groups of four with dots.
  /(?:[0-9A-Fa-f]{2}[:.-]){5}[0-9A-Fa-f]{2}/g,
  /[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}/g,
  // Twelve or more hex digits in a row, alone or glued to a word (a maker's name, then the
  // hardware address). No ordinary word has twelve letters from a to f in a row.
  /[0-9A-Fa-f]{12,}/g,
  // Four groups of digits with dots.
  /\d{1,3}(?:\.\d{1,3}){3}/g,
  // Three or more groups of hex digits with colons, or a double colon.
  /(?:[0-9A-Fa-f]{1,4}:){2,}[0-9A-Fa-f]{0,4}|::/g
];
var LINK_SHAPES = [
  /:\/\//,
  // Percent-encoding: "%" and two hex digits, as in a link's path or query.
  /%[0-9A-Fa-f]{2}/,
  // An IP address followed by a port or a path (`10.0.0.5:554/stream1`).
  /\d{1,3}(?:\.\d{1,3}){3}[:/]/,
  /[A-Za-z0-9]@[A-Za-z0-9]/,
  /\S=|=\S/,
  /\?\S/,
  /[A-Za-z0-9-]+\.[A-Za-z][A-Za-z0-9-]*\.[A-Za-z]{2,}/,
  /[A-Za-z0-9-]+\.[A-Za-z]{2,}[/:]/,
  /www\./i,
  /^\/\S/,
  /\\\\/,
  /eyJ[A-Za-z0-9_-]{6,}/
];
var TOKEN_RUN = /[A-Za-z0-9+/=]{16,}/g;
function classChanges(run) {
  const cls = (ch) => ch >= "a" && ch <= "z" ? 0 : ch >= "A" && ch <= "Z" ? 1 : ch >= "0" && ch <= "9" ? 2 : 3;
  let changes = 0;
  for (let i = 1; i < run.length; i++) if (cls(run[i - 1]) !== cls(run[i])) changes++;
  return changes / (run.length - 1);
}
function tokenLike(word) {
  for (const [run] of word.matchAll(TOKEN_RUN)) {
    const changes = classChanges(run);
    if (changes >= 0.45) return true;
    const digits = run.replace(/[^0-9]/g, "").length;
    if (run.length >= 24 && digits >= run.length / 5 && changes >= 0.35) return true;
  }
  return false;
}
var linkShaped = (word) => {
  const w = word.normalize("NFKC");
  return LINK_SHAPES.some((re) => re.test(w));
};
var linkWord = (word) => linkShaped(word) || tokenLike(word.normalize("NFKC"));
var HIDDEN = [
  [0, 31],
  [127, 159],
  [173, 173],
  [847, 847],
  [1564, 1564],
  [4447, 4448],
  [6068, 6069],
  [6155, 6159],
  [8203, 8207],
  [8232, 8238],
  [8288, 8303],
  [12644, 12644],
  [55296, 57343],
  // a surrogate on its own
  [65024, 65039],
  [65279, 65279],
  [65440, 65440],
  [65520, 65531],
  [113824, 113827],
  [119155, 119162],
  [917504, 921599]
];
var BLANK = [
  [160, 160],
  [5760, 5760],
  [8192, 8202],
  [8239, 8239],
  [8287, 8287],
  [10240, 10240],
  [12288, 12288]
];
var BREAKS = [
  [0, 31],
  [127, 159],
  [8232, 8233]
];
var within = (ranges, code) => ranges.some(([from, to]) => code >= from && code <= to);
function hasHidden(s) {
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (within(HIDDEN, code) || within(BLANK, code)) return true;
  }
  return false;
}
var holdsAddress = (s) => ADDRESSES.some((re) => {
  re.lastIndex = 0;
  return re.test(s);
});
var holdsLink = (s) => holdsAddress(s) || s.split(" ").some(linkWord);
function hubNameRefusal(value, rule = "context") {
  if (typeof value !== "string") return "not-text";
  if (value.length < 1) return "empty";
  if (value.length > HUB_WIRE_LIMITS.text) return "too-long";
  if (hasHidden(value)) return "hidden-character";
  if (rule === "v1" ? holdsAddress(value) : holdsLink(value)) return "address";
  return null;
}
var dropWords = (s, drop) => s.split(" ").filter((word) => !drop(word)).join(" ");
var HUB_NAME_READ_MAX = 1024;
var SPACES = / {2,}/g;
function cutWhole(s, max) {
  if (s.length <= max) return s;
  const last = s.charCodeAt(max - 1);
  return s.slice(0, last >= 55296 && last <= 56319 ? max - 1 : max);
}
function cleanHubName(raw) {
  if (typeof raw !== "string") return null;
  let s = "";
  for (const ch of cutWhole(raw, HUB_NAME_READ_MAX)) {
    const code = ch.codePointAt(0);
    if (within(BREAKS, code) || within(BLANK, code)) s += " ";
    else if (!within(HIDDEN, code)) s += ch;
  }
  for (let round = 0; round < 4; round++) {
    s = dropWords(s, linkShaped);
    for (const re of ADDRESSES) s = s.replace(re, " ");
    s = dropWords(s, linkWord);
    s = cutWhole(s.replace(SPACES, " ").trim(), HUB_WIRE_LIMITS.text).trim();
    if (s === "") return null;
    if (hubNameRefusal(s) === null) return s;
  }
  return null;
}
function fail(channel, reason, rule) {
  throw new HubWireError(channel, reason, rule);
}
var join = (path, key) => path ? `${path}.${key}` : key;
function copy(channel, value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return fail(channel, "not plain JSON", "not-json");
  }
}
function obj(channel, value, path, keys, mayBeMissing = []) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    fail(channel, `${path || "message"} is not an object`);
  const o = value;
  for (const key of Object.keys(o))
    if (!keys.includes(key)) fail(channel, `${path || "message"} has a key that is not allowed`);
  for (const key of keys)
    if (!Object.hasOwn(o, key) && !mayBeMissing.includes(key))
      fail(channel, `${join(path, key)} is missing`);
  return o;
}
function open(channel, value, expectedKind, keys, mayBeMissing = []) {
  const given = copy(channel, value);
  if (typeof given !== "object" || given === null || Array.isArray(given))
    fail(channel, "message is not an object");
  const v = given.v;
  if (v === void 0) fail(channel, "v is missing");
  if (typeof v !== "number" || !HUB_WIRE_READABLE.includes(v))
    fail(channel, "v is not a version this code reads", "version");
  if (given.kind !== expectedKind) fail(channel, "kind is not this channel's");
  return obj(channel, given, "", keys, mayBeMissing);
}
function str(channel, value, path, re) {
  if (typeof value !== "string" || !re.test(value)) fail(channel, `${path} is not valid`);
  return value;
}
function iso(channel, value, path) {
  const s = str(channel, value, path, RE.iso);
  const at = Date.parse(s);
  if (!Number.isFinite(at) || new Date(at).toISOString() !== s)
    fail(channel, `${path} is not a time`);
  return s;
}
var HUB_VERSION_PATTERN = RE.version;
function text(channel, value, path, rule = "context") {
  const why = hubNameRefusal(value, rule);
  if (why === "hidden-character") fail(channel, `${path} has a hidden character`);
  if (why === "address") fail(channel, `${path} holds an address`);
  if (why !== null) fail(channel, `${path} is not valid`);
  return value;
}
function bool(channel, value, path) {
  if (typeof value !== "boolean") fail(channel, `${path} is not true or false`);
  return value;
}
function int(channel, value, path, max) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > max)
    fail(channel, `${path} is not a whole number in range`);
  return value;
}
function amount(channel, value, path) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1e6)
    fail(channel, `${path} is not a number in range`);
  return value;
}
function oneOf(channel, value, path, allowed) {
  if (typeof value !== "string" || !allowed.includes(value))
    fail(channel, `${path} is not one of the allowed values`);
  return value;
}
function orNull(value, read) {
  return value === null || value === void 0 ? null : read(value);
}
function list(channel, value, path, max, read) {
  if (!Array.isArray(value)) fail(channel, `${path} is not a list`);
  const items = value;
  if (items.length > max) fail(channel, `${path} has too many items`, "too-large");
  return items.map((item, i) => read(item, `${path}[${i}]`));
}
function assignment(channel, value, path) {
  const o = obj(channel, value, path, ["n", "assigned"]);
  return {
    n: int(channel, o.n, join(path, "n"), HUB_ASSIGNMENT_MAX),
    assigned: bool(channel, o.assigned, join(path, "assigned"))
  };
}
function entityId(channel, value, path, kinds) {
  const id = str(channel, value, path, RE.entityId);
  const kind = id.slice(0, id.indexOf("."));
  if (!kinds.includes(kind))
    fail(channel, `${path} is not a kind of thing a hub may name`);
  return { id, kind };
}
function device(channel, value, path) {
  const o = obj(channel, value, path, ["id", "name", "kind", "state", "available"]);
  const named = entityId(channel, o.id, join(path, "id"), HUB_DEVICE_KINDS);
  const kind = oneOf(channel, o.kind, join(path, "kind"), HUB_DEVICE_KINDS);
  if (kind !== named.kind) fail(channel, `${join(path, "kind")} is not the kind its id names`);
  const state = orNull(o.state, (v) => str(channel, v, join(path, "state"), RE.deviceState));
  if (state !== null && holdsAddress(state)) fail(channel, `${join(path, "state")} is not valid`);
  if (state !== null && HUB_STATELESS_DEVICE_KINDS.includes(kind))
    fail(channel, `${join(path, "state")} is not sent for this kind`);
  return {
    id: named.id,
    name: text(channel, o.name, join(path, "name"), "v1"),
    kind,
    state,
    available: bool(channel, o.available, join(path, "available"))
  };
}
function found(channel, value, path) {
  const o = obj(channel, value, path, ["name", "maker", "model", "status", "via"]);
  const line = (key) => orNull(o[key], (v) => text(channel, v, join(path, key), "v1"));
  return {
    name: text(channel, o.name, join(path, "name"), "v1"),
    maker: line("maker"),
    model: line("model"),
    status: oneOf(channel, o.status, join(path, "status"), ["set-up", "found"]),
    via: text(channel, o.via, join(path, "via"), "v1")
  };
}
var tokens = (channel, value, path) => list(channel, value, path, HUB_WIRE_LIMITS.reasons, (item, p) => str(channel, item, p, RE.token));
var VERSION_KEYS = ["supervisor", "os", "core", "updater", "agent"];
var UPDATE_STATE_NULLABLE = ["id", "part", "from", "to", "reason", "at"];
function parseHubReported(value) {
  const c = "reported";
  const o = open(
    c,
    value,
    "hub.reported",
    [
      "v",
      "kind",
      "hubId",
      "bootId",
      "reportedAt",
      "upSince",
      "wire",
      "assignment",
      "versions",
      "supervisorLatest",
      "pluginsBehind",
      "floor",
      "supervisorAutoUpdate",
      "core",
      "machine",
      "arch",
      "disk",
      "lastBackupAt",
      "baselineAt",
      "health",
      "update",
      "reset",
      "features",
      "reportEveryS",
      "maintenance",
      "maintenanceKinds"
    ],
    // Every key that may be null, and the three objects that hold nothing but such keys; and
    // the two keys of docs/decisions/0110, which an older build does not send.
    [
      "features",
      "reportEveryS",
      "maintenance",
      "maintenanceKinds",
      "versions",
      "supervisorLatest",
      "pluginsBehind",
      "floor",
      "supervisorAutoUpdate",
      "machine",
      "arch",
      "disk",
      "lastBackupAt",
      "baselineAt",
      "reset"
    ]
  );
  const versions = obj(c, o.versions ?? {}, "versions", VERSION_KEYS, VERSION_KEYS);
  const ver = (key) => orNull(versions[key], (v) => str(c, v, `versions.${key}`, RE.version));
  const floor = obj(c, o.floor ?? {}, "floor", HUB_APP_PARTS, HUB_APP_PARTS);
  const core = obj(c, o.core, "core", ["transport", "access", "connected"]);
  const disk = obj(c, o.disk ?? {}, "disk", ["freeGb", "totalGb"], ["freeGb", "totalGb"]);
  const health = obj(
    c,
    o.health,
    "health",
    ["healthy", "supported", "reasons"],
    ["healthy", "supported"]
  );
  const update = obj(
    c,
    o.update,
    "update",
    ["state", ...UPDATE_STATE_NULLABLE],
    UPDATE_STATE_NULLABLE
  );
  const wire = list(
    c,
    o.wire,
    "wire",
    HUB_WIRE_LIMITS.wireVersions,
    (item, p) => int(c, item, p, 1e3)
  );
  if (wire.length === 0) fail(c, "wire is empty");
  return {
    v: HUB_WIRE_VERSION,
    kind: "hub.reported",
    hubId: str(c, o.hubId, "hubId", RE.hubId),
    bootId: str(c, o.bootId, "bootId", RE.id),
    reportedAt: iso(c, o.reportedAt, "reportedAt"),
    upSince: iso(c, o.upSince, "upSince"),
    wire,
    assignment: assignment(c, o.assignment, "assignment"),
    versions: {
      supervisor: ver("supervisor"),
      os: ver("os"),
      core: ver("core"),
      updater: ver("updater"),
      agent: ver("agent")
    },
    supervisorLatest: orNull(o.supervisorLatest, (v) => str(c, v, "supervisorLatest", RE.version)),
    pluginsBehind: orNull(o.pluginsBehind, (v) => int(c, v, "pluginsBehind", 100)),
    floor: {
      updater: orNull(floor.updater, (v) => str(c, v, "floor.updater", RE.appVersion)),
      agent: orNull(floor.agent, (v) => str(c, v, "floor.agent", RE.appVersion))
    },
    supervisorAutoUpdate: orNull(o.supervisorAutoUpdate, (v) => bool(c, v, "supervisorAutoUpdate")),
    core: {
      transport: oneOf(c, core.transport, "core.transport", HUB_CORE_TRANSPORTS),
      access: oneOf(c, core.access, "core.access", HUB_CORE_ACCESS),
      connected: bool(c, core.connected, "core.connected")
    },
    machine: orNull(o.machine, (v) => str(c, v, "machine", RE.machine)),
    arch: orNull(o.arch, (v) => str(c, v, "arch", RE.machine)),
    disk: {
      freeGb: orNull(disk.freeGb, (v) => amount(c, v, "disk.freeGb")),
      totalGb: orNull(disk.totalGb, (v) => amount(c, v, "disk.totalGb"))
    },
    lastBackupAt: orNull(o.lastBackupAt, (v) => iso(c, v, "lastBackupAt")),
    baselineAt: orNull(o.baselineAt, (v) => iso(c, v, "baselineAt")),
    health: {
      healthy: orNull(health.healthy, (v) => bool(c, v, "health.healthy")),
      supported: orNull(health.supported, (v) => bool(c, v, "health.supported")),
      reasons: tokens(c, health.reasons, "health.reasons")
    },
    update: {
      id: orNull(update.id, (v) => str(c, v, "update.id", RE.id)),
      part: orNull(update.part, (v) => oneOf(c, v, "update.part", HUB_UPDATE_PARTS)),
      state: oneOf(c, update.state, "update.state", HUB_UPDATE_STATES),
      from: orNull(update.from, (v) => str(c, v, "update.from", RE.version)),
      to: orNull(update.to, (v) => str(c, v, "update.to", RE.version)),
      reason: orNull(update.reason, (v) => oneOf(c, v, "update.reason", HUB_UPDATE_REASONS)),
      at: orNull(update.at, (v) => iso(c, v, "update.at"))
    },
    reset: orNull(o.reset, (v) => {
      const r = obj(c, v, "reset", ["commandId", "state", "failed", "at"]);
      return {
        commandId: str(c, r.commandId, "reset.commandId", RE.id),
        state: oneOf(c, r.state, "reset.state", ["started", "done", "failed"]),
        failed: tokens(c, r.failed, "reset.failed"),
        at: iso(c, r.at, "reset.at")
      };
    }),
    // Only when sent, so a report from an older build reads back as the same text.
    ...o.features === void 0 || o.features === null ? {} : { features: features(c, o.features) },
    ...o.reportEveryS === void 0 || o.reportEveryS === null ? {} : { reportEveryS: reportEvery(c, o.reportEveryS) },
    // Record 0168: only when sent, as above; a null is kept, a missing key stays missing.
    ...o.maintenance === void 0 ? {} : { maintenance: orNull(o.maintenance, (v) => maintenanceState(c, v)) },
    ...o.maintenanceKinds === void 0 || o.maintenanceKinds === null ? {} : { maintenanceKinds: maintenanceKinds(c, o.maintenanceKinds) }
  };
}
function maintenanceState(c, value) {
  const m = obj(
    c,
    value,
    "maintenance",
    ["commandId", "name", "state", "from", "to", "reason", "at"],
    // The state-document store removes a null: a restart's `from` and `to`, and a reason
    // before a failure, arrive missing (issue #849).
    ["from", "to", "reason"]
  );
  return {
    commandId: str(c, m.commandId, "maintenance.commandId", RE.id),
    name: oneOf(c, m.name, "maintenance.name", HUB_MAINTENANCE_COMMANDS),
    state: oneOf(c, m.state, "maintenance.state", HUB_MAINTENANCE_STATES),
    from: orNull(m.from, (v) => str(c, v, "maintenance.from", RE.version)),
    to: orNull(m.to, (v) => str(c, v, "maintenance.to", RE.version)),
    reason: orNull(m.reason, (v) => oneOf(c, v, "maintenance.reason", HUB_MAINTENANCE_REASONS)),
    at: iso(c, m.at, "maintenance.at")
  };
}
function maintenanceKinds(c, value) {
  const items = list(
    c,
    value,
    "maintenanceKinds",
    HUB_MAINTENANCE_COMMANDS.length,
    (item, p) => oneOf(c, item, p, HUB_MAINTENANCE_COMMANDS)
  );
  if (new Set(items).size !== items.length) fail(c, "maintenanceKinds has an item twice");
  return items;
}
function features(c, value) {
  const items = list(
    c,
    value,
    "features",
    HUB_FEATURES.length,
    (item, p) => oneOf(c, item, p, HUB_FEATURES)
  );
  if (new Set(items).size !== items.length) fail(c, "features has an item twice");
  return items;
}
function reportEvery(c, value) {
  const n = int(c, value, "reportEveryS", HUB_REPORT_EVERY.maxS);
  if (n < HUB_REPORT_EVERY.minS) fail(c, "reportEveryS is not a whole number in range");
  return n;
}
function event(value, path) {
  const c = "events";
  if (typeof value !== "object" || value === null || Array.isArray(value))
    fail(c, `${path} is not an object`);
  const type = oneOf(c, value.type, join(path, "type"), [
    ...HUB_HOME_EVENT_TYPES,
    ...HUB_SYSTEM_EVENT_TYPES
  ]);
  const base = ["id", "type", "at"];
  const head = (o) => ({
    id: str(c, o.id, join(path, "id"), RE.id),
    at: iso(c, o.at, join(path, "at"))
  });
  if (type === "entity") {
    const o = obj(c, value, path, [...base, "kind", "entityId", "from", "to"]);
    return {
      ...head(o),
      type,
      kind: oneOf(c, o.kind, join(path, "kind"), HUB_ENTITY_EVENT_KINDS),
      entityId: entityId(c, o.entityId, join(path, "entityId"), HUB_EVENT_ENTITY_KINDS).id,
      from: orNull(o.from, (v) => oneOf(c, v, join(path, "from"), HUB_EVENT_STATES)),
      to: oneOf(c, o.to, join(path, "to"), HUB_EVENT_STATES)
    };
  }
  if (type === "devices") {
    const o = obj(c, value, path, [...base, "added", "removed"]);
    return {
      ...head(o),
      type,
      added: list(
        c,
        o.added,
        join(path, "added"),
        HUB_WIRE_LIMITS.devicesPerChange,
        (item, p) => device(c, item, p)
      ),
      removed: list(
        c,
        o.removed,
        join(path, "removed"),
        HUB_WIRE_LIMITS.devicesPerChange,
        (item, p) => entityId(c, item, p, HUB_DEVICE_KINDS).id
      )
    };
  }
  if (type === "update") {
    const o = obj(c, value, path, [...base, "updateId", "part", "phase", "from", "to", "reason"]);
    return {
      ...head(o),
      type,
      updateId: str(c, o.updateId, join(path, "updateId"), RE.id),
      part: oneOf(c, o.part, join(path, "part"), HUB_UPDATE_PARTS),
      phase: oneOf(
        c,
        o.phase,
        join(path, "phase"),
        HUB_UPDATE_STATES.filter((s) => s !== "idle")
      ),
      from: orNull(o.from, (v) => str(c, v, join(path, "from"), RE.version)),
      to: orNull(o.to, (v) => str(c, v, join(path, "to"), RE.version)),
      reason: orNull(o.reason, (v) => oneOf(c, v, join(path, "reason"), HUB_UPDATE_REASONS))
    };
  }
  if (type === "reset") {
    const o = obj(c, value, path, [...base, "commandId", "phase", "failed"]);
    return {
      ...head(o),
      type,
      commandId: str(c, o.commandId, join(path, "commandId"), RE.id),
      phase: oneOf(c, o.phase, join(path, "phase"), ["started", "done", "failed"]),
      failed: tokens(c, o.failed, join(path, "failed"))
    };
  }
  return { ...head(obj(c, value, path, base)), type };
}
function parseHubEventBatch(value) {
  const c = "events";
  const o = open(c, value, "hub.events", [
    "v",
    "kind",
    "hubId",
    "bootId",
    "assignment",
    "sentAt",
    "events"
  ]);
  const events = list(c, o.events, "events", HUB_WIRE_LIMITS.eventsPerBatch, event);
  if (events.length === 0) fail(c, "events is empty");
  return {
    v: HUB_WIRE_VERSION,
    kind: "hub.events",
    hubId: str(c, o.hubId, "hubId", RE.hubId),
    bootId: str(c, o.bootId, "bootId", RE.id),
    assignment: int(c, o.assignment, "assignment", HUB_ASSIGNMENT_MAX),
    sentAt: iso(c, o.sentAt, "sentAt"),
    events
  };
}
function order(value) {
  const c = "desired";
  const o = obj(c, value, "update", ["id", "part", "version", "digest"], ["version", "digest"]);
  const id = str(c, o.id, "update.id", RE.id);
  const part = oneOf(c, o.part, "update.part", HUB_UPDATE_PARTS);
  const has = (key) => o[key] !== null && o[key] !== void 0;
  if (part === "updater" || part === "agent")
    return {
      id,
      part,
      version: str(c, o.version, "update.version", RE.appVersion),
      digest: str(c, o.digest, "update.digest", RE.digest)
    };
  if (has("digest")) fail(c, "update.digest is only for our own Apps");
  if (part === "plugins") {
    if (has("version")) fail(c, "update.version is not for plugins");
    return { id, part, version: null, digest: null };
  }
  return { id, part, version: str(c, o.version, "update.version", RE.version), digest: null };
}
function parseHubDesired(value) {
  const c = "desired";
  const o = open(
    c,
    value,
    "hub.desired",
    ["v", "kind", "hubId", "assignment", "update", "hold", "supervisorAutoUpdate"],
    ["update"]
  );
  return {
    v: HUB_WIRE_VERSION,
    kind: "hub.desired",
    hubId: str(c, o.hubId, "hubId", RE.hubId),
    assignment: assignment(c, o.assignment, "assignment"),
    update: orNull(o.update, order),
    hold: bool(c, o.hold, "hold"),
    supervisorAutoUpdate: bool(c, o.supervisorAutoUpdate, "supervisorAutoUpdate")
  };
}
var ACT_SLOT_KEYS = {
  turn_on: [],
  turn_off: [],
  set_brightness: ["brightness_pct"],
  set_percentage: ["percentage"],
  open: [],
  close: [],
  set_position: ["position"],
  stop: []
};
function actSlots(c, intent, value, path) {
  const keys = ACT_SLOT_KEYS[intent];
  const o = obj(c, value, path, keys);
  const out = {};
  for (const key of keys) out[key] = int(c, o[key], join(path, key), 100);
  return out;
}
function entityActArgs(value) {
  const c = "command";
  const args = obj(c, value, "args", ["intent", "ids", "slots"]);
  const intent = oneOf(c, args.intent, "args.intent", HUB_ACT_INTENTS);
  const kinds = HUB_ACT_KINDS[intent];
  const ids = distinct(
    c,
    list(c, args.ids, "args.ids", HUB_ACT_IDS_MAX, (item, p) => entityId(c, item, p, kinds).id),
    "args.ids"
  );
  if (ids.length === 0) fail(c, "args.ids is empty");
  return { intent, ids, slots: actSlots(c, intent, args.slots, "args.slots") };
}
var ACTION_ARGS = {
  "notification.create": (value) => {
    const c = "command";
    const args = obj(c, value, "args", ["message"]);
    return { message: oneOf(c, args.message, "args.message", HUB_NOTIFICATION_MESSAGES) };
  },
  "entity.act": entityActArgs
};
function distinct(c, items, path) {
  if (new Set(items).size !== items.length) fail(c, `${path} has an item twice`);
  return items;
}
function contextReadArgs(value) {
  const c = "command";
  const keys = ["ids", "kinds", "areas", "cursor", "limit", "wide"];
  const o = obj(c, value, "args", keys, keys);
  const has = (key) => o[key] !== void 0;
  const L = HUB_CONTEXT_LIMITS;
  if (has("wide") && o.wide !== true) fail(c, "args.wide is not true");
  const kinds = contextKinds(o.wide === true);
  return {
    ...has("ids") && {
      ids: distinct(
        c,
        list(c, o.ids, "args.ids", L.idsMax, (item, p) => entityId(c, item, p, kinds).id),
        "args.ids"
      )
    },
    ...has("kinds") && {
      kinds: distinct(
        c,
        list(c, o.kinds, "args.kinds", kinds.length, (item, p) => oneOf(c, item, p, kinds)),
        "args.kinds"
      )
    },
    ...has("areas") && {
      areas: distinct(
        c,
        list(c, o.areas, "args.areas", L.areasMax, (item, p) => str(c, item, p, RE.areaId)),
        "args.areas"
      )
    },
    ...has("cursor") && {
      cursor: entityId(c, o.cursor, "args.cursor", kinds).id
    },
    ...has("limit") && { limit: limitOf(c, o.limit) },
    ...has("wide") && { wide: true }
  };
}
function contextKinds(wide) {
  return wide ? [...HUB_DEVICE_KINDS, ...HUB_CONTEXT_WIDE_KINDS] : HUB_DEVICE_KINDS;
}
function limitOf(c, value) {
  const n = int(c, value, "args.limit", HUB_CONTEXT_LIMITS.limitMax);
  if (n < 1) fail(c, "args.limit is not a whole number in range");
  return n;
}
var ATTR_RANGE = {
  latitude: [-90, 90, 3],
  longitude: [-180, 180, 3],
  gps_accuracy: [0, 1e5],
  radius: [0, 1e5],
  source_type: "word",
  battery_level: [0, 100],
  media_title: "text",
  media_artist: "text",
  media_album_name: "text",
  temperature: [-100, 1e3],
  current_temperature: [-100, 1e3],
  humidity: [0, 100],
  brightness_pct: [0, 100],
  color_temp_kelvin: [1e3, 2e4],
  current_position: [0, 100],
  percentage: [0, 100],
  fan_mode: "word",
  volume_level: [0, 1],
  device_class: "word"
};
var HUB_CONTEXT_TEXT_ATTRS = Object.keys(ATTR_RANGE).filter((key) => ATTR_RANGE[key] === "text");
function allowedAttrs(kind, wide) {
  const extra = wide ? HUB_CONTEXT_WIDE_ATTRS_BY_KIND[kind] ?? [] : [];
  if (WIDE_ONLY_ATTRS.includes(kind)) return extra;
  return [...HUB_CONTEXT_ATTRS, ...extra];
}
var decimalsOf = (n) => {
  const s = String(n);
  if (s.includes("e")) return Infinity;
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
};
function attrs(c, value, path, allowed) {
  const o = obj(c, value, path, allowed, allowed);
  const out = {};
  for (const key of allowed) {
    if (o[key] === void 0) continue;
    const range = ATTR_RANGE[key];
    const at = join(path, key);
    if (range === "word") out[key] = str(c, o[key], at, RE.token);
    else if (range === "text") out[key] = text(c, o[key], at, "context");
    else {
      const n = o[key];
      if (typeof n !== "number" || !Number.isFinite(n) || n < range[0] || n > range[1])
        fail(c, `${at} is not a number in range`);
      if (range[2] !== void 0 && decimalsOf(n) > range[2])
        fail(c, `${at} has more decimals than allowed`);
      out[key] = n;
    }
  }
  return out;
}
function contextEntity(c, value, path, wide) {
  const keys = ["id", "name", "kind", "area", "state", "unit", "attrs", "available", "changedAt"];
  const o = obj(c, value, path, keys);
  const kinds = contextKinds(wide);
  const named = entityId(c, o.id, join(path, "id"), kinds);
  const kind = oneOf(c, o.kind, join(path, "kind"), kinds);
  if (kind !== named.kind) fail(c, `${join(path, "kind")} is not the kind its id names`);
  const state = orNull(
    o.state,
    (v) => kind === "person" || kind === "device_tracker" ? text(c, v, join(path, "state"), "context") : str(c, v, join(path, "state"), RE.deviceState)
  );
  if (state !== null && HUB_CONTEXT_STATELESS_KINDS.includes(kind))
    fail(c, `${join(path, "state")} is not sent for this kind`);
  return {
    id: named.id,
    name: text(c, o.name, join(path, "name"), "context"),
    kind,
    area: orNull(o.area, (v) => str(c, v, join(path, "area"), RE.areaId)),
    state,
    unit: orNull(o.unit, (v) => str(c, v, join(path, "unit"), RE.unit)),
    attrs: attrs(c, o.attrs, join(path, "attrs"), allowedAttrs(kind, wide)),
    available: bool(c, o.available, join(path, "available")),
    changedAt: orNull(o.changedAt, (v) => iso(c, v, join(path, "changedAt")))
  };
}
function contextResult(c, value) {
  const L = HUB_CONTEXT_LIMITS;
  const r = obj(c, value, "result", ["entities", "areas", "next", "total", "wide"]);
  const wide = bool(c, r.wide, "result.wide");
  const entities = list(
    c,
    r.entities,
    "result.entities",
    L.limitMax,
    (item, p) => contextEntity(c, item, p, wide)
  );
  for (let i = 1; i < entities.length; i++)
    if (!(entities[i - 1].id < entities[i].id))
      fail(c, "result.entities is not sorted by id, once each");
  const areas = list(c, r.areas, "result.areas", L.areasPerReply, (item, p) => {
    const a = obj(c, item, p, ["id", "name"]);
    return {
      id: str(c, a.id, join(p, "id"), RE.areaId),
      name: text(c, a.name, join(p, "name"), "context")
    };
  });
  const areaIds = new Set(areas.map((a) => a.id));
  if (areaIds.size !== areas.length) fail(c, "result.areas has an item twice");
  const used = new Set(entities.flatMap((e) => e.area === null ? [] : [e.area]));
  for (const id of used) if (!areaIds.has(id)) fail(c, "result.areas is missing an area used");
  if (used.size !== areaIds.size) fail(c, "result.areas names an area not used");
  const next = orNull(r.next, (v) => entityId(c, v, "result.next", contextKinds(wide)).id);
  const last = entities.at(-1);
  if (next !== null && (!last || next !== last.id))
    fail(c, "result.next is not the last id of the page");
  const total = int(c, r.total, "result.total", L.totalMax);
  if (total < entities.length) fail(c, "result.total is less than the page");
  return { entities, areas, next, total, wide };
}
function maintenanceArgs(c, name, value, path) {
  if (!HUB_MAINTENANCE_UPDATES.includes(name)) {
    obj(c, value, path, []);
    return {};
  }
  const a = obj(c, value, path, ["to"]);
  const to = a.to === HUB_MAINTENANCE_LATEST ? HUB_MAINTENANCE_LATEST : str(c, a.to, join(path, "to"), RE.version);
  return { to };
}
function parseHubCommandRequest(value) {
  const c = "command";
  const action = ["approvalId", "args"];
  const o = open(
    c,
    value,
    "hub.command",
    ["v", "kind", "hubId", "commandId", "assignment", "name", "issuedAt", "expiresAt", ...action],
    action
  );
  const issuedAt = iso(c, o.issuedAt, "issuedAt");
  const expiresAt = iso(c, o.expiresAt, "expiresAt");
  const lifetime = Date.parse(expiresAt) - Date.parse(issuedAt);
  if (lifetime <= 0) fail(c, "expiresAt is not after issuedAt");
  if (lifetime > HUB_COMMAND_MAX_LIFETIME_MS) fail(c, "expiresAt is too long after issuedAt");
  const hubId = str(c, o.hubId, "hubId", RE.hubId);
  const commandId = str(c, o.commandId, "commandId", RE.id);
  const assignment2 = int(c, o.assignment, "assignment", HUB_ASSIGNMENT_MAX);
  const name = oneOf(c, o.name, "name", HUB_COMMANDS);
  const head = (n) => ({
    v: HUB_WIRE_VERSION,
    kind: "hub.command",
    hubId,
    commandId,
    assignment: assignment2,
    name: n,
    issuedAt,
    expiresAt
  });
  if (name === "context.read") {
    if (Object.hasOwn(o, "approvalId")) fail(c, "message has a key that is not allowed");
    if (!Object.hasOwn(o, "args")) fail(c, "args is missing");
    return { ...head(name), args: contextReadArgs(o.args) };
  }
  if (HUB_READ_COMMANDS.includes(name)) {
    for (const key of action)
      if (Object.hasOwn(o, key)) fail(c, "message has a key that is not allowed");
    return head(name);
  }
  for (const key of action) if (!Object.hasOwn(o, key)) fail(c, `${key} is missing`);
  if (HUB_MAINTENANCE_COMMANDS.includes(name)) {
    if (lifetime > HUB_MAINTENANCE_LIMITS.lifetimeMs)
      fail(c, "expiresAt is too long after issuedAt");
    const m = name;
    return {
      ...head(m),
      approvalId: str(c, o.approvalId, "approvalId", HUB_MAINTENANCE_APPROVAL),
      args: maintenanceArgs(c, m, o.args, "args")
    };
  }
  const approvalId = str(c, o.approvalId, "approvalId", RE.id);
  const actionName = name;
  return {
    ...head(actionName),
    approvalId,
    args: ACTION_ARGS[actionName](o.args)
  };
}
function parseHubCommandReply(value) {
  const c = "reply";
  const head = ["v", "kind", "hubId", "bootId", "commandId", "assignment", "at", "name", "ok"];
  const o = open(c, value, "hub.reply", [...head, "result", "error"], ["result", "error"]);
  const ok = bool(c, o.ok, "ok");
  if (Object.hasOwn(o, ok ? "error" : "result")) fail(c, "message has a key that is not allowed");
  if (!Object.hasOwn(o, ok ? "result" : "error")) fail(c, `${ok ? "result" : "error"} is missing`);
  const base = {
    v: HUB_WIRE_VERSION,
    kind: "hub.reply",
    hubId: str(c, o.hubId, "hubId", RE.hubId),
    bootId: str(c, o.bootId, "bootId", RE.id),
    commandId: str(c, o.commandId, "commandId", RE.id),
    assignment: int(c, o.assignment, "assignment", HUB_ASSIGNMENT_MAX),
    at: iso(c, o.at, "at")
  };
  const name = oneOf(c, o.name, "name", HUB_COMMANDS);
  if (!ok) return { ...base, name, ok, error: oneOf(c, o.error, "error", HUB_COMMAND_ERRORS) };
  if (name === "devices.list") {
    const r = obj(c, o.result, "result", ["devices", "truncated"]);
    const devices = list(
      c,
      r.devices,
      "result.devices",
      HUB_WIRE_LIMITS.devicesPerReply,
      (i, p) => device(c, i, p)
    );
    return {
      ...base,
      name,
      ok,
      result: { devices, truncated: bool(c, r.truncated, "result.truncated") }
    };
  }
  if (name === "context.read") return { ...base, name, ok, result: contextResult(c, o.result) };
  if (name === "network.search") {
    const r = obj(c, o.result, "result", ["found", "truncated"]);
    const items = list(
      c,
      r.found,
      "result.found",
      HUB_WIRE_LIMITS.foundPerReply,
      (i, p) => found(c, i, p)
    );
    return {
      ...base,
      name,
      ok,
      result: { found: items, truncated: bool(c, r.truncated, "result.truncated") }
    };
  }
  if (name === "entity.act") {
    const r = obj(c, o.result, "result", ["approvalId", "intent", "slots", "results"]);
    const intent = oneOf(c, r.intent, "result.intent", HUB_ACT_INTENTS);
    const kinds = HUB_ACT_KINDS[intent];
    const results = list(c, r.results, "result.results", HUB_ACT_IDS_MAX, (item, p) => {
      const e = obj(c, item, p, ["id", "ok", "state"]);
      const state = orNull(e.state, (v) => str(c, v, join(p, "state"), RE.deviceState));
      if (state !== null && holdsAddress(state)) fail(c, `${join(p, "state")} is not valid`);
      return {
        id: entityId(c, e.id, join(p, "id"), kinds).id,
        ok: bool(c, e.ok, join(p, "ok")),
        state
      };
    });
    if (results.length === 0) fail(c, "result.results is empty");
    distinct(
      c,
      results.map((x) => x.id),
      "result.results"
    );
    return {
      ...base,
      name,
      ok,
      result: {
        approvalId: str(c, r.approvalId, "result.approvalId", RE.id),
        intent,
        slots: actSlots(c, intent, r.slots, "result.slots"),
        results
      }
    };
  }
  if (name === "notification.create") {
    const r = obj(c, o.result, "result", ["created", "approvalId", "message"]);
    if (r.created !== true) fail(c, "result.created is not true");
    return {
      ...base,
      name,
      ok,
      result: {
        created: true,
        approvalId: str(c, r.approvalId, "result.approvalId", RE.id),
        message: oneOf(c, r.message, "result.message", HUB_NOTIFICATION_MESSAGES)
      }
    };
  }
  if (HUB_MAINTENANCE_COMMANDS.includes(name)) {
    const r = obj(c, o.result, "result", ["accepted", "approvalId", "to"]);
    if (r.accepted !== true) fail(c, "result.accepted is not true");
    const isUpdate = HUB_MAINTENANCE_UPDATES.includes(name);
    const to = orNull(r.to, (v) => str(c, v, "result.to", RE.version));
    if (isUpdate !== (to !== null)) fail(c, "result.to does not fit the command");
    return {
      ...base,
      name,
      ok,
      result: {
        accepted: true,
        approvalId: str(c, r.approvalId, "result.approvalId", HUB_MAINTENANCE_APPROVAL),
        to
      }
    };
  }
  if (name === "reset") {
    const r = obj(c, o.result, "result", ["accepted"]);
    if (r.accepted !== true) fail(c, "result.accepted is not true");
    return { ...base, name, ok, result: { accepted: true } };
  }
  obj(c, o.result, "result", []);
  return { ...base, name, ok, result: {} };
}
var PARSERS = {
  reported: parseHubReported,
  events: parseHubEventBatch,
  reply: parseHubCommandReply,
  desired: parseHubDesired,
  command: parseHubCommandRequest
};
var byteLength = (s) => new TextEncoder().encode(s).length;
function decodeHubMessage(channel, wireText) {
  if (typeof wireText !== "string") fail(channel, "not text", "not-json");
  if (byteLength(wireText) > HUB_WIRE_LIMITS.bytes[channel])
    fail(channel, "message is over the size limit", "too-large");
  let value;
  try {
    value = JSON.parse(wireText);
  } catch {
    fail(channel, "not JSON", "not-json");
  }
  return PARSERS[channel](value);
}
function encodeHubMessage(channel, message2) {
  const wireText = JSON.stringify(PARSERS[channel](message2));
  if (byteLength(wireText) > HUB_WIRE_LIMITS.bytes[channel])
    fail(channel, "message is over the size limit", "too-large");
  return wireText;
}
function versionParts(version) {
  const digits = /^\d+(?:\.\d+)*/.exec(version)[0];
  const tag = /^[.-]?([a-z]+)(\d*)$/.exec(version.slice(digits.length));
  return {
    numbers: digits.split(".").map(Number),
    word: tag ? tag[1] : "",
    count: tag && tag[2] ? Number(tag[2]) : 0
  };
}
function versionOrder(a, b) {
  const x = versionParts(a);
  const y = versionParts(b);
  for (let i = 0; i < Math.max(x.numbers.length, y.numbers.length); i++) {
    const d = (x.numbers[i] ?? 0) - (y.numbers[i] ?? 0);
    if (d !== 0) return d;
  }
  if (x.word === y.word) return x.count - y.count;
  if (x.word === "") return 1;
  if (y.word === "") return -1;
  return null;
}
function assignmentChange(held, desired, cleanToAssign) {
  if (desired.n === held.n) return desired.assigned === held.assigned ? "same" : "stale";
  if (desired.n < held.n) return "stale";
  if (desired.n - held.n > HUB_ASSIGNMENT_MAX_STEP) return "too-far";
  if (desired.assigned && (held.assigned || !cleanToAssign)) return "needs-reset";
  return "newer";
}
function hubContextPage(all, areaNames, args, hub) {
  const wide = args.wide === true && hub.wideOn === true && hub.now.getTime() < Date.parse(HUB_BENCH_WIDE_UNTIL);
  const narrowed = (e) => (!args.ids || args.ids.includes(e.id)) && (!args.kinds || args.kinds.includes(e.kind)) && (!args.areas || e.area !== null && args.areas.includes(e.area));
  const matching = all.filter((e) => wide || !HUB_CONTEXT_WIDE_KINDS.includes(e.kind)).map((e) => {
    const allowed = allowedAttrs(e.kind, wide);
    const kept = Object.entries(e.attrs).filter(([key]) => allowed.includes(key));
    return kept.length === Object.keys(e.attrs).length ? e : { ...e, attrs: Object.fromEntries(kept) };
  }).filter(narrowed).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const after = args.cursor ? matching.filter((e) => e.id > args.cursor) : matching;
  const limit = args.limit ?? HUB_CONTEXT_LIMITS.limitDefault;
  const names = new Map(areaNames.map((a) => [a.id, a.name]));
  const page = [];
  const areas = [];
  let bytes = byteLength(JSON.stringify({ entities: [], areas: [], next: null, total: 0, wide: false })) + 160;
  for (const entity of after.slice(0, limit)) {
    const area = entity.area;
    const newArea = area !== null && names.has(area) && !areas.some((a) => a.id === area);
    const cost = byteLength(JSON.stringify(entity)) + 1 + (newArea ? byteLength(JSON.stringify({ id: area, name: names.get(area) })) + 1 : 0);
    if (bytes + cost > HUB_CONTEXT_LIMITS.replyBudgetBytes) break;
    if (newArea && areas.length >= HUB_CONTEXT_LIMITS.areasPerReply) break;
    bytes += cost;
    page.push(area !== null && !names.has(area) ? { ...entity, area: null } : entity);
    if (newArea) areas.push({ id: area, name: names.get(area) });
  }
  const more = after.length > page.length;
  return {
    entities: page,
    areas,
    next: more && page.length > 0 ? page.at(-1).id : null,
    total: Math.min(matching.length, HUB_CONTEXT_LIMITS.totalMax),
    wide
  };
}
function roundHubCoordinate(degrees) {
  return Math.round(degrees * 1e3) / 1e3;
}
function hubContextReplyFits(request, result) {
  if (request.name !== "context.read") return false;
  return !result.wide || request.args.wide === true;
}
function entityActRefusal(args, targets) {
  const kinds = HUB_ACT_KINDS[args.intent];
  for (const id of args.ids) {
    const t = targets.find((x) => x.id === id);
    if (!t || !t.exposed) return "not-allowed";
    const kind = id.slice(0, id.indexOf("."));
    if (!kinds.includes(kind)) return "not-allowed";
    if (kind === "cover" && !HUB_ACT_COVER_CLASSES.includes(t.deviceClass ?? ""))
      return "not-allowed";
  }
  return null;
}
function hubActReplyFits(request, result) {
  if (request.name !== "entity.act") return false;
  const a = request.args;
  return result.approvalId === request.approvalId && result.intent === a.intent && JSON.stringify(result.slots) === JSON.stringify(a.slots) && result.results.length === a.ids.length && result.results.every((r, i) => r.id === a.ids[i]);
}
function maintenanceRefusal(request, gate, now) {
  if (!(gate.maintenanceOn ?? []).includes(request.name)) return "not-ready";
  if (!gate.approvalUsed) return "not-ready";
  if (gate.approvalUsed(request.approvalId)) return "approval-used";
  if (gate.maintenanceIdle !== true) return "busy";
  const isUpdate = HUB_MAINTENANCE_UPDATES.includes(request.name);
  if (isUpdate && gate.updatesHeld !== false) return "held";
  if (gate.lastMaintenanceAt) {
    const since = now - gate.lastMaintenanceAt.getTime();
    if (since < HUB_MAINTENANCE_LIMITS.minGapMs) return "too-soon";
  }
  return null;
}
function hubMaintenanceTarget(to, versions) {
  const { installed, offered } = versions;
  if (installed === null || offered === null) return { ok: false, error: "version-not-available" };
  const target = to === HUB_MAINTENANCE_LATEST ? offered : to;
  if (target !== offered) return { ok: false, error: "version-not-available" };
  if (!RE.version.test(target) || !RE.version.test(installed))
    return { ok: false, error: "version-not-available" };
  const order2 = versionOrder(target, installed);
  if (order2 === null) return { ok: false, error: "version-not-available" };
  if (order2 < 0) return { ok: false, error: "downgrade" };
  if (order2 === 0) return { ok: false, error: "not-needed" };
  return { ok: true, to: target };
}
function commandRefusal(request, gate) {
  if (request.hubId !== gate.hubId) return "wrong-hub";
  if (request.assignment !== gate.held.n) return "wrong-assignment";
  if (!gate.clockSet) return "clock-not-set";
  const now = gate.now.getTime();
  if (Date.parse(request.issuedAt) - now > HUB_COMMAND_MAX_SKEW_MS) return "not-yet-valid";
  if (now >= Date.parse(request.expiresAt)) return "expired";
  if (gate.alreadyRan(request.commandId)) return "already-run";
  if (request.name === "reset") {
    if (gate.held.assigned) return "refused-while-assigned";
    if (gate.lastResetAt && now - gate.lastResetAt.getTime() < HUB_RESET_MIN_GAP_MS)
      return "too-soon";
  }
  if (request.name === "context.read") {
    if (gate.contextOn !== true) return "not-ready";
    const reads = gate.contextReadsLastMinute;
    if (typeof reads !== "number" || !Number.isInteger(reads) || reads < 0) return "not-ready";
    if (request.args.wide === true) {
      if (gate.wideContextOn !== true) return "not-ready";
      if (now >= Date.parse(HUB_BENCH_WIDE_UNTIL)) return "not-ready";
    }
    if (reads >= HUB_CONTEXT_LIMITS.readsPerMinute) return "too-soon";
  }
  if (isHubMaintenanceCommand(request)) return maintenanceRefusal(request, gate, now);
  if (isHubActionCommand(request)) {
    if (!gate.held.assigned) return "not-assigned";
    if (request.name === "entity.act" && gate.entityActOn !== true) return "not-ready";
    const count = gate.actionsInWindow;
    if (gate.actionsOn !== true || !gate.approvalUsed || typeof count !== "number" || !Number.isInteger(count) || count < 0)
      return "not-ready";
    if (gate.approvalUsed(request.approvalId)) return "approval-used";
    if (count >= HUB_ACTION_CAPS.perWindow) return "too-soon";
  }
  return null;
}

// src/cloud/maintenance.ts
var MAINTENANCE_SLICE_2_ON = false;
function maintenanceKindsOn() {
  return HUB_MAINTENANCE_COMMANDS.filter(
    (k) => HUB_MAINTENANCE_SLICE_1.includes(k) || MAINTENANCE_SLICE_2_ON
  );
}
var MAINTENANCE_WAIT = Object.freeze({
  /** Core must be connected again this soon after a `core.restart` started (record 0168 §4). */
  coreBackMs: 10 * 6e4,
  /** No verdict this long after the start: `failed`/`not-back` (record 0168 §4). */
  verdictMs: 60 * 6e4,
  /** The longest the hub waits on Core's answer to `update.install` (record 0168 §4). */
  installCallMs: 30 * 6e4,
  /** The longest the hub waits on Core's answer to `homeassistant.restart`. */
  restartCallMs: 6e4,
  /** How long the accepted reply may take to leave before the call is made anyway. */
  replySentMs: 1e4,
  /** How often an open record is checked again. */
  checkEveryMs: 2e4,
  /** At most one refresh of the offer in this time (Security on #849, condition 5). */
  refreshGapMs: 10 * 6e4,
  /** After a refresh, the offer is read again this often, for at most `refreshWaitMs`. */
  refreshPollMs: 3e3,
  refreshWaitMs: 9e4
});
var isOpen = (r) => !!r && (r.state === "started" || r.state === "waiting-health");
function toWire(r) {
  const { commandId, name, state, from, to, reason, at } = r;
  return { commandId, name, state, from, to, reason, at };
}
function verdict(r, f, nowMs) {
  if (!isOpen(r)) return null;
  switch (r.name) {
    case "agent.update":
      if (r.to !== null && f.agentVersion === r.to) return { state: "done" };
      if (f.boot !== r.boot && f.agentVersion !== null && f.agentVersion === r.from && f.supervisorBusy === false)
        return { state: "failed", reason: "update-failed" };
      break;
    case "agent.restart":
      if (f.boot !== r.boot) return { state: "done" };
      break;
    case "core.restart": {
      const called = r.state === "waiting-health";
      const dropped = f.coreDroppedMs !== null && f.coreDroppedMs >= r.startedMs;
      const since = dropped ? f.coreDroppedMs : r.startedMs;
      if (called && (dropped || f.boot !== r.boot) && f.coreConnectedMs !== null && f.coreConnectedMs > since)
        return f.coreConnectedMs - r.startedMs <= MAINTENANCE_WAIT.coreBackMs ? { state: "done" } : { state: "failed", reason: "not-back" };
      if (nowMs - r.startedMs > MAINTENANCE_WAIT.coreBackMs)
        return { state: "failed", reason: "not-back" };
      break;
    }
    default:
      break;
  }
  if (nowMs - r.startedMs >= MAINTENANCE_WAIT.verdictMs)
    return { state: "failed", reason: "not-back" };
  return null;
}
function isMaintenanceRecord(x) {
  if (typeof x !== "object" || x === null) return false;
  const r = x;
  const strOrNull = (v) => v === null || typeof v === "string";
  const words = HUB_MAINTENANCE_COMMANDS.includes(r.name) && HUB_MAINTENANCE_STATES.includes(r.state);
  if (!words) return false;
  if (!strOrNull(r.from) || !strOrNull(r.to) || !strOrNull(r.reason)) return false;
  const texts = [r.commandId, r.at, r.boot].every((v) => typeof v === "string");
  return texts && typeof r.startedMs === "number" && Number.isFinite(r.startedMs);
}

// src/commands/act-table.ts
var ACT_SERVICES = Object.freeze({
  "light:turn_on": Object.freeze({ domain: "light", service: "turn_on", slot: null }),
  "light:turn_off": Object.freeze({ domain: "light", service: "turn_off", slot: null }),
  "light:set_brightness": Object.freeze({
    domain: "light",
    service: "turn_on",
    slot: "brightness_pct"
  }),
  "switch:turn_on": Object.freeze({ domain: "switch", service: "turn_on", slot: null }),
  "switch:turn_off": Object.freeze({ domain: "switch", service: "turn_off", slot: null }),
  "fan:turn_on": Object.freeze({ domain: "fan", service: "turn_on", slot: null }),
  "fan:turn_off": Object.freeze({ domain: "fan", service: "turn_off", slot: null }),
  "fan:set_percentage": Object.freeze({
    domain: "fan",
    service: "set_percentage",
    slot: "percentage"
  }),
  "cover:open": Object.freeze({ domain: "cover", service: "open_cover", slot: null }),
  "cover:close": Object.freeze({ domain: "cover", service: "close_cover", slot: null }),
  "cover:set_position": Object.freeze({
    domain: "cover",
    service: "set_cover_position",
    slot: "position"
  }),
  "cover:stop": Object.freeze({ domain: "cover", service: "stop_cover", slot: null })
});
var ENTITY_ID = /^([a-z_]{1,32})\.[a-z0-9_]{1,64}$/;
function isActValue(v) {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100;
}
function actStep(intent, entityId2, slots) {
  const m = ENTITY_ID.exec(entityId2);
  if (!m) return null;
  const key = `${m[1]}:${intent}`;
  if (!Object.hasOwn(ACT_SERVICES, key)) return null;
  const row = ACT_SERVICES[key];
  const given = Object.keys(slots);
  if (row.slot === null) {
    if (given.length) return null;
    return Object.freeze({ key, entityId: entityId2, value: null });
  }
  if (given.length !== 1 || given[0] !== row.slot) return null;
  const v = slots[row.slot];
  if (!isActValue(v)) return null;
  return Object.freeze({ key, entityId: entityId2, value: v });
}

// src/errors.ts
function className(err) {
  if (err instanceof Error) return /^[A-Za-z0-9_$]{1,60}$/.test(err.name) ? err.name : "Error";
  return "error";
}
function describeError(err) {
  const e = err;
  if (typeof e?.status === "number" && Number.isInteger(e.status)) return `HTTP ${e.status}`;
  if (typeof e?.code === "string" && /^[A-Z0-9_]{1,40}$/.test(e.code)) return e.code;
  return className(err);
}
function describeBug(err) {
  const name = className(err);
  if (!(err instanceof Error) || typeof err.stack !== "string") return name;
  const head = String(err);
  const frames = err.stack.startsWith(head) ? err.stack.slice(head.length) : "";
  const m = /^\s+at (?:([A-Za-z0-9_$.<>[\] ]{1,80}) \()?(?:[^\s()]*[/\\])?([A-Za-z0-9_.-]{1,80}):(\d{1,7}):(\d{1,7})\)?$/m.exec(
    frames
  );
  if (!m) return name;
  return `${name} at ${m[1] ? `${m[1]} ` : ""}${m[2]}:${m[3]}:${m[4]}`;
}

// src/core/http.ts
import { request as httpRequest } from "http";
import { EventEmitter } from "events";

// src/core/ws-codec.ts
import { createHash, randomBytes } from "crypto";
var OP = { cont: 0, text: 1, binary: 2, close: 8, ping: 9, pong: 10 };
var GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
function acceptKey(key) {
  return createHash("sha1").update(key + GUID).digest("base64");
}
function newKey() {
  return randomBytes(16).toString("base64");
}
function encodeFrame(opcode, payload, mask) {
  const len = payload.length;
  const lenBytes = len < 126 ? 0 : len < 65536 ? 2 : 8;
  const head = Buffer.alloc(2 + lenBytes + (mask ? 4 : 0));
  head[0] = 128 | opcode;
  head[1] = (mask ? 128 : 0) | (lenBytes === 0 ? len : lenBytes === 2 ? 126 : 127);
  if (lenBytes === 2) head.writeUInt16BE(len, 2);
  if (lenBytes === 8) head.writeBigUInt64BE(BigInt(len), 2);
  if (!mask) return Buffer.concat([head, payload]);
  const key = randomBytes(4);
  key.copy(head, 2 + lenBytes);
  const body = Buffer.from(payload);
  for (let i = 0; i < body.length; i++) body[i] = body[i] ^ key[i % 4];
  return Buffer.concat([head, body]);
}
var MAX_MESSAGE_BYTES = 64 * 1024 * 1024;
var FrameTooLargeError = class extends Error {
};
var FrameDecoder = class {
  constructor(maxBytes = MAX_MESSAGE_BYTES) {
    this.maxBytes = maxBytes;
  }
  maxBytes;
  buf = Buffer.alloc(0);
  partial;
  /** Throws FrameTooLargeError as soon as a header or the fragments so far pass the limit. */
  push(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    const out = [];
    for (; ; ) {
      if (this.buf.length < 2) break;
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      let len = b1 & 127;
      let off = 2;
      if (len === 126) {
        if (this.buf.length < 4) break;
        len = this.buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) break;
        const big = this.buf.readBigUInt64BE(2);
        if (big > BigInt(this.maxBytes)) throw new FrameTooLargeError("websocket: frame too large");
        len = Number(big);
        off = 10;
      }
      const opcode = b0 & 15;
      const sofar = opcode === OP.cont ? this.partial?.size ?? 0 : 0;
      if (sofar + len > this.maxBytes) throw new FrameTooLargeError("websocket: message too large");
      const masked = (b1 & 128) !== 0;
      const keyOff = off;
      if (masked) off += 4;
      if (this.buf.length < off + len) break;
      const payload = Buffer.from(this.buf.subarray(off, off + len));
      if (masked) {
        for (let i = 0; i < payload.length; i++)
          payload[i] = payload[i] ^ this.buf[keyOff + i % 4];
      }
      this.buf = this.buf.subarray(off + len);
      const fin = (b0 & 128) !== 0;
      if (opcode >= 8) {
        out.push({ opcode, payload });
      } else if (opcode === OP.cont) {
        if (!this.partial) throw new Error("websocket: continuation without a start frame");
        this.partial.parts.push(payload);
        this.partial.size += payload.length;
        if (fin) {
          out.push({ opcode: this.partial.opcode, payload: Buffer.concat(this.partial.parts) });
          this.partial = void 0;
        }
      } else if (fin) {
        out.push({ opcode, payload });
      } else {
        this.partial = { opcode, parts: [payload], size: payload.length };
      }
    }
    return out;
  }
};

// src/core/http.ts
var HttpStatusError = class extends Error {
  constructor(status, path) {
    super(`HTTP ${status} on ${path}`);
    this.status = status;
    this.path = path;
  }
  status;
  path;
};
function httpCall(target, method, path, body, timeoutMs = 1e4) {
  return new Promise((resolve, reject) => {
    const payload = body === void 0 ? void 0 : Buffer.from(JSON.stringify(body));
    const req = httpRequest(
      {
        ...target.socketPath ? { socketPath: target.socketPath } : { host: target.host, port: target.port },
        method,
        path,
        headers: {
          ...target.token ? { authorization: `Bearer ${target.token}` } : {},
          ...payload ? { "content-type": "application/json", "content-length": payload.length } : {}
        },
        timeout: timeoutMs
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on(
          "end",
          () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") })
        );
        res.on("error", reject);
      }
    );
    req.on(
      "timeout",
      () => req.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" }))
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}
async function getJson(target, path) {
  const res = await httpCall(target, "GET", path);
  if (res.status !== 200) throw new HttpStatusError(res.status, path);
  return JSON.parse(res.body);
}
var CLOSE_PROTOCOL_ERROR = 1002;
var CLOSE_TOO_BIG = 1009;
var WsConnection = class extends EventEmitter {
  constructor(socket, opts = {}) {
    super();
    this.socket = socket;
    this.closeTimeoutMs = opts.closeTimeoutMs ?? 2e3;
    const decoder = new FrameDecoder(opts.maxMessageBytes);
    socket.on("data", (chunk) => {
      let messages;
      try {
        messages = decoder.push(chunk);
      } catch (err) {
        const code = err instanceof FrameTooLargeError ? CLOSE_TOO_BIG : CLOSE_PROTOCOL_ERROR;
        this.open = false;
        const body = Buffer.alloc(2);
        body.writeUInt16BE(code);
        try {
          socket.write(encodeFrame(OP.close, body, true));
        } catch {
        }
        socket.destroy();
        return;
      }
      for (const m of messages) {
        if (m.opcode === OP.text) this.deliver(m.payload.toString("utf8"));
        else if (m.opcode === OP.ping) socket.write(encodeFrame(OP.pong, m.payload, true));
        else if (m.opcode === OP.close) this.close();
      }
    });
    socket.on("close", () => {
      this.open = false;
      if (this.closeTimer) clearTimeout(this.closeTimer);
      this.emit("close");
    });
    socket.on("error", () => socket.destroy());
  }
  socket;
  open = true;
  handler;
  held = [];
  closeTimer;
  closeTimeoutMs;
  /** Called with whatever a message handler threw. */
  onError = () => {
  };
  deliver(text2) {
    if (!this.handler) {
      this.held.push(text2);
      return;
    }
    try {
      this.handler(text2);
    } catch (err) {
      this.onError(err);
    }
  }
  onMessage(handler) {
    this.handler = handler;
    for (const text2 of this.held.splice(0)) this.deliver(text2);
  }
  get isOpen() {
    return this.open;
  }
  send(text2) {
    if (!this.open) throw new Error("websocket closed");
    this.socket.write(encodeFrame(OP.text, Buffer.from(text2, "utf8"), true));
  }
  /**
   * Sends the close frame and FIN, then waits for the peer to hang up, but only for
   * closeTimeoutMs: a peer that never does would otherwise hold close() forever (#64).
   */
  close() {
    if (this.open) {
      this.open = false;
      try {
        this.socket.write(encodeFrame(OP.close, Buffer.alloc(0), true));
      } catch {
      }
      this.socket.end();
      this.closeTimer = setTimeout(() => this.socket.destroy(), this.closeTimeoutMs);
      this.closeTimer.unref();
    }
  }
  /** Drops the connection at once, without the closing handshake. */
  destroy() {
    this.open = false;
    this.socket.destroy();
  }
  /** Hands over bytes that arrived with the upgrade response. */
  feed(head) {
    if (head.length) this.socket.emit("data", head);
  }
};
function openWebSocket(target, path, timeoutMs = 1e4, opts = {}) {
  return new Promise((resolve, reject) => {
    const key = newKey();
    const req = httpRequest({
      ...target.socketPath ? { socketPath: target.socketPath } : { host: target.host, port: target.port },
      path,
      headers: {
        connection: "Upgrade",
        upgrade: "websocket",
        "sec-websocket-version": "13",
        "sec-websocket-key": key
      },
      timeout: timeoutMs
    });
    req.on("upgrade", (res, socket, head) => {
      if (res.headers["sec-websocket-accept"] !== acceptKey(key)) {
        socket.destroy();
        reject(new Error("websocket: bad accept key"));
        return;
      }
      socket.setTimeout(0);
      const ws = new WsConnection(socket, opts);
      ws.feed(head);
      resolve(ws);
    });
    req.on("response", (res) => {
      res.resume();
      reject(new HttpStatusError(res.statusCode ?? 0, path));
    });
    req.on(
      "timeout",
      () => req.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" }))
    );
    req.on("error", reject);
    req.end();
  });
}

// src/core/transport.ts
import { existsSync } from "fs";
function candidates(env, exists = existsSync) {
  const out = [];
  const direct = env.HOMEASSISTANT_API_SOCKET;
  if (direct && exists(direct)) {
    out.push({
      kind: "direct-socket",
      socketPath: direct,
      host: "localhost",
      port: 80,
      restBase: "/api",
      wsPath: "/api/websocket"
    });
  }
  if (env.SUPERVISOR_SOCKET) {
    out.push({
      kind: "proxy-socket",
      socketPath: env.SUPERVISOR_SOCKET,
      host: "localhost",
      port: 80,
      restBase: "/core/api",
      wsPath: "/core/websocket"
    });
  }
  if (env.SUPERVISOR_TOKEN) {
    out.push({
      kind: "proxy-tcp",
      host: env.SUPERVISOR_HOST ?? "supervisor",
      port: Number(env.SUPERVISOR_PORT ?? 80),
      restBase: "/core/api",
      wsPath: "/core/websocket",
      token: env.SUPERVISOR_TOKEN
    });
  }
  return out;
}
function isUnreachable(err) {
  const code = err?.code;
  return code === "ECONNREFUSED" || code === "ENOENT" || code === "ENOTSOCK" || code === "ENOTFOUND";
}

// src/core/adapter.ts
var CoreUnavailableError = class extends Error {
};
var CoreAuthError = class extends Error {
};
var CoreCallError = class extends Error {
};
var UPDATE_ENTITY = /^update\.[a-z0-9_]{1,200}$/;
var MAINTENANCE_CALL_MS = Object.freeze({ install: 30 * 6e4, restart: 6e4 });
var ADMIN_PROBE = { method: "POST", path: "/template", body: { template: "ok" } };
var describe = describeError;
var CoreAdapter = class {
  constructor(opts) {
    this.opts = opts;
  }
  opts;
  async connect() {
    const list2 = candidates(this.opts.env, this.opts.exists);
    if (list2.length === 0) {
      throw new CoreUnavailableError(
        "no way to reach Core: none of HOMEASSISTANT_API_SOCKET, SUPERVISOR_SOCKET, SUPERVISOR_TOKEN"
      );
    }
    let last;
    for (const ep of list2) {
      try {
        return await this.open(ep);
      } catch (err) {
        if (ep.kind === "direct-socket" && !isUnreachable(err)) {
          this.opts.log?.(`core: ${ep.kind} failed before auth_ok (${describe(err)}), trying next`);
        } else if (isUnreachable(err)) {
          this.opts.log?.(`core: ${ep.kind} unreachable (${describe(err)}), trying next`);
        } else {
          throw err;
        }
        last = err;
      }
    }
    throw new CoreUnavailableError(`core unreachable on every transport: ${describe(last)}`);
  }
  async open(ep) {
    const timeoutMs = this.opts.timeoutMs ?? 1e4;
    let ws;
    try {
      ws = await openWebSocket(ep, ep.wsPath, timeoutMs, {
        closeTimeoutMs: this.opts.closeTimeoutMs,
        maxMessageBytes: this.opts.maxMessageBytes
      });
    } catch (err) {
      if (err instanceof HttpStatusError && err.status === 502)
        throw new CoreUnavailableError(`${ep.kind}: proxy says Core is unavailable`);
      throw err;
    }
    try {
      const inbox = new Inbox(ws, timeoutMs);
      const coreVersion = await handshake(ws, inbox, ep);
      const access = await probeAccess(ep, timeoutMs, this.opts.log);
      return new WsSession(ws, inbox, ep.kind, coreVersion, access, {
        timeoutMs,
        pingEveryMs: this.opts.pingEveryMs ?? 3e4,
        pingTimeoutMs: this.opts.pingTimeoutMs ?? 1e4,
        log: this.opts.log ?? (() => {
        })
      });
    } catch (err) {
      ws.destroy();
      throw err;
    }
  }
};
async function handshake(ws, inbox, ep) {
  let msg = await inbox.next();
  if (msg.type === "auth_required") {
    ws.send(JSON.stringify({ type: "auth", access_token: ep.token ?? "" }));
    msg = await inbox.next();
  }
  if (msg.type === "auth_ok") return String(msg.ha_version ?? "unknown");
  if (msg.type === "auth_invalid") throw new CoreAuthError(`${ep.kind}: ${String(msg.message)}`);
  throw new Error(`${ep.kind}: unexpected handshake message ${String(msg.type)}`);
}
async function probeAccess(ep, timeoutMs, log2) {
  try {
    const basic = await httpCall(ep, "GET", `${ep.restBase}/`, void 0, timeoutMs);
    if (basic.status === 401 || basic.status === 403) return "none";
    if (basic.status !== 200) throw new HttpStatusError(basic.status, `${ep.restBase}/`);
    const admin = await httpCall(
      ep,
      ADMIN_PROBE.method,
      `${ep.restBase}${ADMIN_PROBE.path}`,
      ADMIN_PROBE.body,
      timeoutMs
    );
    if (admin.status === 200) return "admin";
    if (admin.status === 401 || admin.status === 403) return "user";
    throw new HttpStatusError(admin.status, `${ep.restBase}${ADMIN_PROBE.path}`);
  } catch (err) {
    log2?.(`core: access probe failed (${describe(err)}); access unknown`);
    return "unknown";
  }
}
var Inbox = class {
  constructor(ws, timeoutMs) {
    this.timeoutMs = timeoutMs;
    ws.onMessage((text2) => {
      let m;
      try {
        m = JSON.parse(text2);
      } catch {
        return;
      }
      if (!m || typeof m !== "object") return;
      if (this.route) this.route(m);
      else if (this.waiters.length) this.waiters.shift().resolve(m);
      else this.queue.push(m);
    });
    ws.on("close", () => {
      this.ended = true;
      for (const w of this.waiters.splice(0)) w.reject(new CoreUnavailableError("socket closed"));
    });
  }
  timeoutMs;
  queue = [];
  waiters = [];
  ended = false;
  route;
  next() {
    const queued = this.queue.shift();
    if (queued) return Promise.resolve(queued);
    if (this.ended) return Promise.reject(new CoreUnavailableError("socket closed"));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new CoreUnavailableError("handshake timed out")),
        this.timeoutMs
      );
      this.waiters.push({
        resolve: (m) => (clearTimeout(timer), resolve(m)),
        reject: (e) => (clearTimeout(timer), reject(e))
      });
    });
  }
};
var isObject = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
var isStateOrNull = (x) => x === null || isObject(x) && typeof x.entity_id === "string" && typeof x.state === "string" && (x.attributes === void 0 || isObject(x.attributes));
function isStateChangedEvent(x) {
  if (!isObject(x) || x.event_type !== "state_changed" || typeof x.time_fired !== "string")
    return false;
  const d = x.data;
  return isObject(d) && typeof d.entity_id === "string" && "old_state" in d && "new_state" in d && isStateOrNull(d.old_state) && isStateOrNull(d.new_state);
}
var WsSession = class {
  constructor(ws, inbox, transport, coreVersion, access, opts) {
    this.ws = ws;
    this.transport = transport;
    this.coreVersion = coreVersion;
    this.access = access;
    this.opts = opts;
    inbox.route = (m) => this.onMessage(m);
    ws.onError = (err) => this.opts.log(`core: message handling failed (${describeBug(err)})`);
    this.closed = new Promise((resolve) => {
      if (!ws.isOpen) return resolve();
      ws.on("close", () => {
        this.stopPing();
        for (const p of this.pending.values()) p.reject(new CoreUnavailableError("socket closed"));
        this.pending.clear();
        resolve();
      });
    });
    if (ws.isOpen) this.startPing();
  }
  ws;
  transport;
  coreVersion;
  access;
  opts;
  nextId = 1;
  pending = /* @__PURE__ */ new Map();
  subscriptions = /* @__PURE__ */ new Map();
  pingTimer;
  pongTimer;
  pingId;
  closed;
  /**
   * Liveness (#64): Core's websocket `ping` on a timer. No `pong` in time means Core is
   * hung, and the socket is dropped so the agent reports it and reconnects.
   */
  startPing() {
    this.pingTimer = setInterval(() => {
      if (this.pingId !== void 0) return;
      const id = this.nextId++;
      this.pingId = id;
      try {
        this.ws.send(JSON.stringify({ id, type: "ping" }));
      } catch {
        this.ws.destroy();
        return;
      }
      this.pongTimer = setTimeout(() => {
        this.opts.log(`core: no pong in ${this.opts.pingTimeoutMs} ms; dropping the session`);
        this.ws.destroy();
      }, this.opts.pingTimeoutMs);
      this.pongTimer.unref();
    }, this.opts.pingEveryMs);
    this.pingTimer.unref();
  }
  stopPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.pongTimer) clearTimeout(this.pongTimer);
    this.pingTimer = this.pongTimer = void 0;
  }
  onMessage(m) {
    if (typeof m.id !== "number") return;
    if (m.type === "pong") {
      if (m.id === this.pingId) {
        if (this.pongTimer) clearTimeout(this.pongTimer);
        this.pongTimer = this.pingId = void 0;
      }
      return;
    }
    if (m.type === "event") {
      const handler = this.subscriptions.get(m.id);
      if (!handler) return;
      if (!isStateChangedEvent(m.event)) {
        this.opts.log("core: malformed event dropped");
        return;
      }
      const failed = (err) => this.opts.log(`core: event handler failed (${describeBug(err)})`);
      try {
        const r = handler(m.event);
        if (r instanceof Promise) r.catch(failed);
      } catch (err) {
        failed(err);
      }
      return;
    }
    if (m.type !== "result") return;
    const p = this.pending.get(m.id);
    if (!p) return;
    this.pending.delete(m.id);
    if (m.success) p.resolve(m.result);
    else {
      const e = m.error ?? {};
      p.reject(new CoreCallError(`core: ${e.code ?? "error"}: ${e.message ?? ""}`));
    }
  }
  command(type, extra = {}, timeoutMs = this.opts.timeoutMs) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`core: ${type} timed out`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => (clearTimeout(timer), resolve(v)),
        reject: (e) => (clearTimeout(timer), reject(e))
      });
      try {
        this.ws.send(JSON.stringify({ id, type, ...extra }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(new CoreUnavailableError(String(err)));
      }
    });
  }
  getStates() {
    return this.command("get_states");
  }
  listEntities() {
    return this.command("config/entity_registry/list");
  }
  async onStateChanged(handler) {
    const id = this.nextId;
    this.subscriptions.set(id, handler);
    try {
      await this.command("subscribe_events", { event_type: "state_changed" });
    } catch (err) {
      this.subscriptions.delete(id);
      throw err;
    }
  }
  /**
   * The one write, fixed in code: domain, service and the three data keys are literals here,
   * and the values come only from `notificationFor`'s table (record 0096). No target, no
   * entity. What Core answers is not read.
   */
  async createNotification(n) {
    await this.command("call_service", {
      domain: "persistent_notification",
      service: "create",
      service_data: { notification_id: n.notificationId, title: n.title, message: n.message }
    });
  }
  /**
   * Core answers `{ exposed_entities: { <entity id>: { <assistant>: true | false } } }` [read:
   * `homeassistant/components/homeassistant/exposed_entities.py`, branch `dev`, 16 Dec 2026;
   * belief until seen on B00]. Anything else reads as an empty list: nothing exposed.
   */
  async listExposed() {
    const r = await this.command("homeassistant/expose_entity/list");
    const list2 = isObject(r) ? r.exposed_entities : void 0;
    if (!isObject(list2)) return {};
    const out = {};
    for (const [id, v] of Object.entries(list2)) if (isObject(v)) out[id] = v;
    return out;
  }
  async listAreas() {
    const r = await this.command("config/area_registry/list");
    return Array.isArray(r) ? r.filter(
      (a) => isObject(a) && typeof a.area_id === "string" && typeof a.name === "string"
    ) : [];
  }
  async listDevices() {
    const r = await this.command("config/device_registry/list");
    return Array.isArray(r) ? r.filter((d) => isObject(d) && typeof d.id === "string") : [];
  }
  /**
   * The entity action (record 0110, A2). The domain, the service and the one data key come
   * only from the frozen table in `act-table.ts`, looked up by the step's key; the target is the
   * one entity, which must be of the row's domain; the only data value is the step's number.
   */
  async actOnEntity(step) {
    if (!Object.hasOwn(ACT_SERVICES, step.key)) throw new Error("not an action this hub knows");
    const row = ACT_SERVICES[step.key];
    const id = ENTITY_ID.exec(step.entityId);
    if (!id || id[1] !== row.domain) throw new Error("entity of another kind");
    if (row.slot === null ? step.value !== null : !isActValue(step.value))
      throw new Error("parameter does not fit");
    const data = row.slot === null ? {} : { [row.slot]: step.value };
    await this.command("call_service", {
      domain: row.domain,
      service: row.service,
      service_data: data,
      target: { entity_id: step.entityId }
    });
  }
  /**
   * Record 0168, `agent.update` (Security on #849, B2): the domain, the service and the one data
   * key are literals; the target is one whole update entity id, found by the caller on our own
   * App's device.
   */
  async installAppUpdate(entityId2) {
    if (!UPDATE_ENTITY.test(entityId2)) throw new Error("not an update entity");
    await this.command(
      "call_service",
      {
        domain: "update",
        service: "install",
        service_data: { backup: true },
        target: { entity_id: entityId2 }
      },
      MAINTENANCE_CALL_MS.install
    );
  }
  /**
   * Record 0168, `agent.update`, Security's ruling on #849 (refresh before install): asks our
   * App's own update entity to refresh, which reloads the App store as Core and installs
   * nothing. Literals only; the target is one whole update entity id found by the caller.
   * Core answers before the reload runs, so the caller polls the offer afterwards.
   */
  async refreshAppUpdate(entityId2) {
    if (!UPDATE_ENTITY.test(entityId2)) throw new Error("not an update entity");
    await this.command("call_service", {
      domain: "homeassistant",
      service: "update_entity",
      service_data: {},
      target: { entity_id: entityId2 }
    });
  }
  /** Record 0168, `core.restart`: literals only, no data, so never safe mode. */
  async restartCore() {
    await this.command(
      "call_service",
      { domain: "homeassistant", service: "restart", service_data: {} },
      MAINTENANCE_CALL_MS.restart
    );
  }
  async close() {
    this.stopPing();
    this.ws.close();
    await this.closed;
  }
};

// src/commands/maintain.ts
var NO_UPDATE_ENTITY = "the App's update entity is missing; restart Home Assistant first (#846)";
var isObject2 = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
function hasOwnIdentifier(identifiers, slug) {
  return Array.isArray(identifiers) && identifiers.some(
    (pair) => Array.isArray(pair) && pair.length === 2 && pair[0] === "hassio" && pair[1] === slug
  );
}
function restartReason(err) {
  return /config/i.test(err.message) ? "config-invalid" : "platform-refused";
}
function installReason(err) {
  if (/backup/i.test(err.message)) return "backup-failed";
  if (/space|disk full|no room/i.test(err.message)) return "no-space";
  return "platform-refused";
}
var Maintainer = class {
  constructor(deps) {
    this.deps = deps;
    this.log = deps.log ?? (() => {
    });
  }
  deps;
  log;
  /** Nothing updates or restarts: no Supervisor job, no update entity in progress. */
  async idle() {
    const s = this.deps.session();
    const sv = this.deps.supervisor;
    if (!s || !sv) return false;
    const [jobs, states] = await Promise.all([sv.jobsRunning(), s.getStates()]);
    if (jobs) return false;
    return !states.some(
      (e) => e.entity_id.startsWith("update.") && isObject2(e.attributes) && (e.attributes.in_progress === true || typeof e.attributes.in_progress === "number")
    );
  }
  /**
   * Our App's own update entity, or null. Found by device identifier only; an id that is not
   * one whole `update.*` id is never returned.
   */
  async ownUpdateEntity(s, slug) {
    const devices = (await s.listDevices()).filter((d) => hasOwnIdentifier(d.identifiers, slug));
    if (devices.length !== 1) return null;
    const device2 = devices[0].id;
    const entities = (await s.listEntities()).filter(
      (e) => e.device_id === device2 && e.platform === "hassio" && UPDATE_ENTITY.test(e.entity_id) && !e.disabled_by
    );
    if (entities.length !== 1) return null;
    const id = entities[0].entity_id;
    const state = (await s.getStates()).find((e) => e.entity_id === id);
    if (!state || state.state === "unavailable") return null;
    return id;
  }
  async prepare(name, options = {}) {
    const sv = this.deps.supervisor;
    if (!sv) return { ok: false, why: "no Supervisor access" };
    switch (name) {
      case "agent.restart":
        return { ok: true, installed: null, offered: null };
      case "core.restart":
        return this.deps.session() ? { ok: true, installed: null, offered: null } : { ok: false, why: "Core is not connected" };
      case "agent.update": {
        const s = this.deps.session();
        if (!s) return { ok: false, why: "Core is not connected" };
        try {
          let self = await sv.self();
          const entity = await this.ownUpdateEntity(s, self.slug);
          if (!entity) return { ok: false, why: NO_UPDATE_ENTITY };
          const to = options.to;
          let refresh = "not-needed";
          if (to && to !== HUB_MAINTENANCE_LATEST && to !== self.versionLatest) {
            if (!options.mayRefresh) refresh = "skipped-recent";
            else if (options.beforeRefresh?.() !== false) {
              refresh = "asked";
              await s.refreshAppUpdate(entity).catch(() => {
              });
              self = await this.waitOffered(sv, to, self);
            }
          }
          return { ok: true, installed: self.version, offered: self.versionLatest, refresh };
        } catch (err) {
          return { ok: false, why: `not read (${describeError(err)})` };
        }
      }
      default:
        return { ok: false, why: "not built in this version" };
    }
  }
  /** Reads the offer again until it is `to`, for at most the bound; returns the last read. */
  async waitOffered(sv, to, last) {
    const every = this.deps.refreshPollMs ?? MAINTENANCE_WAIT.refreshPollMs;
    const end = Date.now() + (this.deps.refreshWaitMs ?? MAINTENANCE_WAIT.refreshWaitMs);
    while (last.versionLatest !== to && Date.now() < end) {
      await new Promise((r) => setTimeout(r, every));
      last = await sv.self().catch(() => last);
    }
    return last;
  }
  async start(name, to) {
    try {
      switch (name) {
        case "agent.update": {
          const s = this.deps.session();
          const sv = this.deps.supervisor;
          if (!s || !sv) return { ok: false, reason: "platform-refused" };
          const self = await sv.self();
          if (!to || self.versionLatest !== to || self.version === to)
            return { ok: false, reason: "platform-refused" };
          const entity = await this.ownUpdateEntity(s, self.slug);
          if (!entity) return { ok: false, reason: "platform-refused" };
          try {
            await s.installAppUpdate(entity);
            return { ok: true };
          } catch (err) {
            if (err instanceof CoreCallError) return { ok: false, reason: installReason(err) };
            return { ok: "unknown" };
          }
        }
        case "core.restart": {
          const s = this.deps.session();
          if (!s) return { ok: false, reason: "platform-refused" };
          try {
            await s.restartCore();
            return { ok: true };
          } catch (err) {
            if (err instanceof CoreCallError) return { ok: false, reason: restartReason(err) };
            return { ok: "unknown" };
          }
        }
        case "agent.restart": {
          const r = await this.deps.supervisor?.restartSelf();
          if (r === "refused" || r === void 0) return { ok: false, reason: "platform-refused" };
          return r === "accepted" ? { ok: true } : { ok: "unknown" };
        }
        default:
          return { ok: false, reason: "platform-refused" };
      }
    } catch (err) {
      this.log(`maintenance: ${name} call not made (${describeError(err)})`);
      return { ok: false, reason: "platform-refused" };
    }
  }
  async facts() {
    const sv = this.deps.supervisor;
    const [agentVersion, supervisorBusy] = await Promise.all([
      sv ? sv.self().then(
        (x) => x.version,
        () => null
      ) : null,
      sv ? sv.jobsRunning().catch(() => null) : null
    ]);
    return {
      agentVersion,
      supervisorBusy,
      coreConnectedMs: this.deps.session() ? this.deps.sessionSince() ?? null : null,
      coreDroppedMs: this.deps.coreDroppedAt?.() ?? null
    };
  }
};

// src/outbound.ts
var EXCLUDED_INTEGRATIONS = /* @__PURE__ */ new Set([
  "mobile_app",
  "person",
  "device_tracker",
  "zone",
  "icloud",
  "owntracks",
  "gpslogger",
  "locative",
  "geofency",
  "traccar",
  "traccar_server",
  "google_maps",
  "life360",
  // Security, Low on #173: they follow a phone or a tag a person carries.
  "ios",
  "ibeacon",
  "private_ble_device",
  "nmap_tracker",
  "bluetooth_tracker",
  "bluetooth_le_tracker"
]);
function isExcludedIntegration(platform) {
  return !!platform && EXCLUDED_INTEGRATIONS.has(platform);
}
var SENSOR_CLASSES = /* @__PURE__ */ new Set([
  "temperature",
  "humidity",
  "battery",
  "moisture",
  "power",
  "energy"
]);
var SAFETY_BINARY_CLASSES = /* @__PURE__ */ new Set([
  "moisture",
  "smoke",
  "carbon_monoxide",
  "gas"
]);
var UNLISTED_BINARY_CLASSES = /* @__PURE__ */ new Set([
  "moisture",
  "smoke",
  "carbon_monoxide",
  "gas"
]);
function isSafetyBinarySensor(domain, deviceClass) {
  return domain === "binary_sensor" && SAFETY_BINARY_CLASSES.has(String(deviceClass));
}
function isUnlistedSafetySensor(domain, deviceClass) {
  return isSafetyBinarySensor(domain, deviceClass) && UNLISTED_BINARY_CLASSES.has(String(deviceClass));
}
var STATELESS_KINDS = /* @__PURE__ */ new Set([
  "alarm_control_panel",
  "cover",
  "lock",
  "media_player"
]);
var COMMON = ["unavailable", "unknown"];
var ON_OFF = ["on", "off"];
var OPEN_CLOSED = ["open", "closed", "opening", "closing"];
var STATES = Object.fromEntries(
  Object.entries({
    binary_sensor: ON_OFF,
    light: ON_OFF,
    switch: ON_OFF,
    fan: ON_OFF,
    valve: OPEN_CLOSED,
    climate: ["off", "heat", "cool", "heat_cool", "auto", "dry", "fan_only"],
    vacuum: ["cleaning", "docked", "idle", "paused", "returning", "error"],
    water_heater: ["off", "eco", "electric", "gas", "heat_pump", "high_demand", "performance"]
  }).map(([domain, words]) => [domain, /* @__PURE__ */ new Set([...words, ...COMMON])])
);
var NUMBER = /^-?[0-9]{1,9}(\.[0-9]{1,6})?$/;
function outboundState(domain, deviceClass, state) {
  const s = String(state ?? "");
  if (COMMON.includes(s)) return s;
  if (domain === "sensor") {
    return SENSOR_CLASSES.has(String(deviceClass)) && NUMBER.test(s) ? s : "other";
  }
  return STATES[domain]?.has(s) ? s : "other";
}
var MAC = /(?<![0-9a-z])(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}(?![0-9a-z])/gi;
var MAC_DOTTED = /(?<![0-9a-z])[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}(?![0-9a-z])/gi;
var IPV4 = /(?<![0-9.])[0-9]{1,3}(?:\.[0-9]{1,3}){3}(?![0-9.])/g;
var IPV6 = /(?<![0-9a-z:])(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}(?![0-9a-z:])/gi;
var TOKEN = /(?<![0-9a-z])[0-9a-z]+(?![0-9a-z])/gi;
var OWNER = new RegExp("^\\s*\\p{Lu}[\\p{L}-]*['\u2019]s\\s+", "u");
var INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
var CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;
function cleanName(raw) {
  let s = String(raw ?? "");
  s = s.replace(INVISIBLE, "").replace(CONTROL, " ");
  s = s.replace(MAC, " ").replace(MAC_DOTTED, " ").replace(IPV4, " ");
  s = s.replace(IPV6, (m) => m.includes("::") || m.split(":").length >= 5 ? " " : m);
  s = s.replace(TOKEN, (t) => {
    const digits = t.replace(/[^0-9]/g, "").length;
    const serialHex = t.length >= 6 && /^[0-9a-f]+$/i.test(t) && digits > 0;
    return serialHex || digits >= 6 ? " " : t;
  });
  s = s.replace(OWNER, "");
  s = s.replace(/\(\s*\)|\[\s*\]/g, " ");
  s = s.replace(/\s+/g, " ");
  s = s.replace(/^[\s\-_:.,;/]+|[\s\-_:.,;/(]+$/g, "");
  s = Array.from(s).slice(0, 80).join("").trimEnd();
  return s;
}
var LOCATION_KEYS = /* @__PURE__ */ new Set([
  "latitude",
  "longitude",
  "lat",
  "lon",
  "lng",
  "gps",
  "gps_accuracy",
  "altitude",
  "location",
  "source",
  "source_type",
  "user_id",
  "person",
  "device_trackers",
  // Security, Low on #173.
  "position",
  "coordinates",
  "geo",
  "address",
  "in_zones"
]);
var PEOPLE_VALUE = /(?<![\p{L}\p{N}_])(device_tracker|person|zone)\.[\p{L}\p{N}_]/iu;
var MAX_DEPTH = 4;
function hasLocationAttributes(attributes, depth = 0) {
  if (attributes === null || attributes === void 0) return false;
  if (typeof attributes === "string") return PEOPLE_VALUE.test(attributes);
  if (typeof attributes !== "object") return false;
  if (depth > MAX_DEPTH) return true;
  if (Array.isArray(attributes)) return attributes.some((v) => hasLocationAttributes(v, depth + 1));
  return Object.entries(attributes).some(
    ([k, v]) => LOCATION_KEYS.has(k.toLowerCase()) || hasLocationAttributes(v, depth + 1)
  );
}

// src/commands/context.ts
var ASSIST = "conversation";
function isExposed(exposed, entityId2) {
  return Object.hasOwn(exposed, entityId2) && exposed[entityId2][ASSIST] === true;
}
var ORDINARY = HUB_DEVICE_KINDS;
var WIDE = HUB_CONTEXT_WIDE_KINDS;
var STATELESS = HUB_CONTEXT_STATELESS_KINDS;
var ATTRS = HUB_CONTEXT_ATTRS;
var TEXT_ATTRS = new Set(HUB_CONTEXT_TEXT_ATTRS);
var COORDINATES = /* @__PURE__ */ new Set(["latitude", "longitude"]);
var WORD = /^[a-z0-9_]{1,40}$/;
var STATE_WORD = /^(?:[a-z][a-z0-9_]{0,31}|-?\d{1,6}(?:\.\d{1,2})?)$/;
var AREA_ID = /^[a-z0-9_]{1,64}$/;
var UNIT = /^[A-Za-z°%µ³²/·.]{1,12}$/u;
function contextState(kind, raw) {
  if (STATELESS.includes(kind)) return null;
  if (kind === "person" || kind === "device_tracker") return cleanHubName(raw);
  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    const s = String(Math.round(Number(raw) * 100) / 100);
    return STATE_WORD.test(s) ? s : null;
  }
  return STATE_WORD.test(raw) ? raw : null;
}
function attrsOf(kind, a, wide) {
  const allowed = [
    ...WIDE.includes(kind) ? [] : ATTRS,
    ...wide ? HUB_CONTEXT_WIDE_ATTRS_BY_KIND[kind] ?? [] : []
  ];
  const out = {};
  for (const key of allowed) {
    const v = a[key];
    if (v === void 0 || v === null) continue;
    if (TEXT_ATTRS.has(key)) {
      const t = cleanHubName(v);
      if (t) out[key] = t;
    } else if (key === "device_class" || key === "fan_mode" || key === "source_type") {
      if (typeof v === "string" && WORD.test(v)) out[key] = v;
    } else if (typeof v === "number" && Number.isFinite(v)) {
      out[key] = COORDINATES.has(key) ? roundHubCoordinate(v) : Math.round(v * 100) / 100;
    }
  }
  return out;
}
function changedAt(s) {
  const t = s.last_changed ? Date.parse(s.last_changed) : NaN;
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}
function rowPasses(e, area, wide) {
  try {
    encodeHubMessage("reply", {
      v: HUB_WIRE_VERSION,
      kind: "hub.reply",
      hubId: "hub-00000000",
      bootId: "row-check",
      commandId: "row-check",
      assignment: 0,
      // Any time the contract reads; only the row is being checked.
      at: "2026-01-01T00:00:00.000Z",
      name: "context.read",
      ok: true,
      result: {
        entities: [e],
        areas: area && e.area !== null ? [area] : [],
        next: null,
        total: 1,
        wide
      }
    });
    return true;
  } catch {
    return false;
  }
}
async function collectHomeContext(session, wide) {
  const exposed = await session.listExposed();
  const states = await session.getStates();
  const [registry, devices, areaList] = await Promise.all([
    session.listEntities(),
    session.listDevices(),
    session.listAreas()
  ]);
  const byId = new Map(registry.map((e) => [e.entity_id, e]));
  const deviceArea = new Map(devices.map((d) => [d.id, d.area_id ?? null]));
  const areaNames = /* @__PURE__ */ new Map();
  for (const a of areaList) {
    const name = cleanHubName(a.name);
    if (AREA_ID.test(a.area_id) && name) areaNames.set(a.area_id, name);
  }
  const entities = [];
  let refused = 0;
  for (const s of states) {
    const kind = s.entity_id.split(".")[0] ?? "";
    const listed = ORDINARY.includes(kind) || wide && WIDE.includes(kind);
    if (!listed || !isExposed(exposed, s.entity_id)) continue;
    const reg = byId.get(s.entity_id);
    const attributes = s.attributes ?? {};
    if (!wide && (isExcludedIntegration(reg?.platform) || hasLocationAttributes(attributes)))
      continue;
    const areaId = reg?.area_id ?? (reg?.device_id ? deviceArea.get(reg.device_id) : null) ?? null;
    const unit = attributes.unit_of_measurement;
    const row = {
      id: s.entity_id,
      name: cleanHubName(attributes.friendly_name) ?? kind.replace(/_/g, " "),
      kind,
      area: areaId && areaNames.has(areaId) ? areaId : null,
      state: contextState(kind, s.state),
      unit: typeof unit === "string" && UNIT.test(unit) ? unit : null,
      attrs: attrsOf(kind, attributes, wide),
      available: s.state !== "unavailable",
      changedAt: changedAt(s)
    };
    const area = row.area ? { id: row.area, name: areaNames.get(row.area) } : void 0;
    if (rowPasses(row, area, wide)) entities.push(row);
    else refused++;
  }
  const used = new Set(entities.map((e) => e.area).filter((a) => a !== null));
  const areas = [...areaNames].filter(([id]) => used.has(id)).map(([id, name]) => ({ id, name }));
  return { entities, areas, refused };
}

// src/commands/act.ts
async function actOnEntities(session, args) {
  const exposed = await session.listExposed();
  const states = await session.getStates();
  const registry = await session.listEntities();
  const platform = new Map(registry.map((e) => [e.entity_id, e.platform]));
  const targets = states.filter((s) => args.ids.includes(s.entity_id)).map((s) => {
    const dc = s.attributes?.device_class;
    return {
      id: s.entity_id,
      exposed: isExposed(exposed, s.entity_id) && !isExcludedIntegration(platform.get(s.entity_id)),
      deviceClass: typeof dc === "string" ? dc : null
    };
  });
  if (entityActRefusal(args, targets)) return { refused: "not-allowed" };
  const steps = [];
  for (const id of args.ids) {
    const step = actStep(args.intent, id, args.slots);
    if (!step) return { refused: "not-allowed" };
    steps.push(step);
  }
  const ok = [];
  for (const step of steps) {
    try {
      await session.actOnEntity(step);
      ok.push(true);
    } catch {
      ok.push(false);
    }
  }
  let after = null;
  try {
    after = new Map((await session.getStates()).map((s) => [s.entity_id, s.state]));
  } catch {
  }
  return {
    results: args.ids.map((id, i) => {
      const raw = after?.get(id);
      const gone = after !== null && raw === void 0;
      return {
        id,
        ok: ok[i] && !gone,
        state: raw === void 0 ? null : contextState(id.slice(0, id.indexOf(".")), raw)
      };
    })
  };
}

// src/commands/notify.ts
var WORDS = Object.freeze({
  "link-check": {
    notificationId: "hub_agent_link_check",
    // No product or device name in these words: they are in the public bundle (#629).
    title: "Hub link check",
    text: "The home service reached this hub, and the hub reached Home Assistant. Nothing else was changed."
  }
});
var SUFFIX = /^[A-Za-z0-9_-]{8}/;
function notificationFor(key, commandId) {
  if (!HUB_NOTIFICATION_MESSAGES.includes(key) || !Object.hasOwn(WORDS, key))
    throw new Error("not a notification this hub knows");
  const row = WORDS[key];
  const suffix = SUFFIX.exec(commandId)?.[0];
  return Object.freeze({
    notificationId: row.notificationId,
    title: row.title,
    message: suffix ? `${row.text}

Command \`${suffix}\`` : row.text
  });
}
var NOTIFICATION_IDS = Object.freeze(
  Object.values(WORDS).map((w) => w.notificationId)
);

// src/commands/read.ts
var DEVICE_DOMAINS = /* @__PURE__ */ new Set([
  "alarm_control_panel",
  "binary_sensor",
  "climate",
  "cover",
  "fan",
  "light",
  "lock",
  "media_player",
  "sensor",
  "switch",
  "valve",
  "vacuum",
  "water_heater"
]);
function toHubDevice(s, platform) {
  const domain = s.entity_id.split(".")[0] ?? "";
  if (!DEVICE_DOMAINS.has(domain)) return void 0;
  if (isExcludedIntegration(platform)) return void 0;
  const deviceClass = s.attributes?.device_class;
  if (domain === "sensor" && !SENSOR_CLASSES.has(String(deviceClass))) return void 0;
  if (domain === "binary_sensor" && !isSafetyBinarySensor(domain, deviceClass)) return void 0;
  return {
    id: s.entity_id,
    name: cleanName(s.attributes?.friendly_name) || domain,
    kind: domain,
    state: STATELESS_KINDS.has(domain) ? null : outboundState(domain, deviceClass, s.state),
    available: s.state !== "unavailable"
  };
}
function unlistedMayLeave(s, unlistedPath) {
  const domain = s.entity_id.split(".")[0] ?? "";
  return unlistedPath && isUnlistedSafetySensor(domain, s.attributes?.device_class) && !hasLocationAttributes(s.attributes);
}
var READ_COMMANDS = {
  /** The alpha's read command: what's in the home and its state now. */
  "devices.list": async (ctx) => {
    const s = ctx.session();
    if (!s) throw new Error("not connected to Core");
    const states = await s.getStates();
    const entities = await s.listEntities();
    const platform = new Map(entities.map((e) => [e.entity_id, e.platform]));
    const unlistedPath = ctx.unlistedPath ?? true;
    return states.filter((st) => platform.has(st.entity_id) || unlistedMayLeave(st, unlistedPath)).map((st) => toHubDevice(st, platform.get(st.entity_id))).filter((d) => !!d);
  },
  /**
   * Record 0110, A1: the rows a page is cut from. `args.wide` is the request's word; the read
   * is wide only if the hub's own option is on as well. The link pages the rows.
   */
  "context.read": async (ctx, args) => {
    if (ctx.contextOn !== true) throw new Error("context read is off");
    const s = ctx.session();
    if (!s) throw new Error("not connected to Core");
    const wide = args.wide === true && ctx.wideOn?.() === true;
    return { ...await collectHomeContext(s, wide), wide };
  }
  // No `network.search`: the local device search was dropped by the founder (record 0086).
};
var ACTION_COMMANDS = {
  "notification.create": async (ctx, args, commandId) => {
    if (ctx.actionsOn !== true) throw new Error("actions are off");
    const s = ctx.session();
    if (!s) throw new Error("not connected to Core");
    await s.createNotification(notificationFor(String(args.message), commandId));
    return { created: true };
  },
  /** Record 0110, A2: the verb and ids only; the link has parsed them with the contract. */
  "entity.act": async (ctx, args) => {
    if (ctx.actionsOn !== true || ctx.entityActOn !== true) throw new Error("actions are off");
    const s = ctx.session();
    if (!s) throw new Error("not connected to Core");
    return actOnEntities(s, args);
  }
};
async function runCommand(ctx, cmd) {
  const handler = Object.hasOwn(READ_COMMANDS, cmd.name) ? READ_COMMANDS[cmd.name] : Object.hasOwn(ACTION_COMMANDS, cmd.name) ? ACTION_COMMANDS[cmd.name] : void 0;
  if (!handler) return { id: cmd.id, ok: false, error: `unknown command: ${cmd.name}` };
  try {
    return { id: cmd.id, ok: true, result: await handler(ctx, cmd.args ?? {}, cmd.id) };
  } catch (err) {
    return { id: cmd.id, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// src/events/allowlist.ts
var UNAVAILABLE = "unavailable";
var EVENT_STATES = ["on", "off", "unavailable", "unknown"];
function isEventState(s) {
  return EVENT_STATES.includes(s);
}
var RULES = [
  { kind: "leak", domain: "binary_sensor", deviceClasses: ["moisture"] },
  { kind: "alarm", domain: "binary_sensor", deviceClasses: ["smoke", "carbon_monoxide", "gas"] }
];
function classify(state) {
  const domain = state.entity_id.split(".")[0];
  const deviceClass = state.attributes?.device_class;
  for (const r of RULES) {
    if (r.domain !== domain) continue;
    if (!r.deviceClasses.includes(String(deviceClass))) continue;
    return r.kind;
  }
  return void 0;
}
var UNREGISTERED = null;
function safetyClass(event2) {
  const { entity_id, old_state, new_state } = event2.data;
  const domain = entity_id.split(".")[0] ?? "";
  const classes = [new_state?.attributes?.device_class, old_state?.attributes?.device_class].filter((c) => c !== void 0 && c !== null).map(String);
  const cls = classes.find((c) => isSafetyBinarySensor(domain, c));
  return { cls, changed: new Set(classes).size > 1 };
}
function decide(event2, origin, { registryRead = true, unlistedPath = true } = {}) {
  if (!event2?.data || typeof event2.data.entity_id !== "string") return void 0;
  const { entity_id, old_state, new_state } = event2.data;
  if (!new_state) return void 0;
  const from = old_state?.state ?? null;
  const to = new_state.state;
  if (from === to) return void 0;
  const kind = classify(new_state) ?? (old_state ? classify(old_state) : void 0);
  const { cls: deviceClass, changed } = safetyClass(event2);
  if (!kind || !deviceClass) return void 0;
  if (changed) return { keep: "class-changed", deviceClass };
  if (!registryRead) return { keep: "registry-unread", deviceClass };
  const domain = entity_id.split(".")[0] ?? "";
  if (origin === void 0) return { wait: true, deviceClass };
  if (origin === UNREGISTERED) {
    if (!unlistedPath || !isUnlistedSafetySensor(domain, deviceClass))
      return { keep: "unlisted-off", deviceClass };
    if (hasLocationAttributes(new_state.attributes) || hasLocationAttributes(old_state?.attributes))
      return { keep: "location-attributes", deviceClass };
  } else if (isExcludedIntegration(origin)) {
    return { keep: "phone-or-person", deviceClass };
  }
  const outTo = outboundState(domain, deviceClass, to);
  if (!isEventState(outTo)) return { keep: "state-other", deviceClass };
  const outFrom = from === null ? null : outboundState(domain, deviceClass, from);
  const fromMapped = outFrom !== null && !isEventState(outFrom);
  const base = {
    entityId: entity_id,
    from: outFrom === null ? null : isEventState(outFrom) ? outFrom : "unknown",
    to: outTo,
    at: event2.time_fired
  };
  const more = fromMapped ? { fromMapped: deviceClass } : {};
  if (to === UNAVAILABLE) return { forward: { kind: "offline", ...base }, ...more };
  if (from === UNAVAILABLE) return { forward: { kind: "online", ...base }, ...more };
  return { forward: { kind, ...base }, ...more };
}

// src/events/forwarder.ts
var EventForwarder = class {
  constructor(link, opts = {}) {
    this.link = link;
    this.opts = opts;
    this.flushMs = opts.flushMs ?? 2e3;
    this.maxBatch = opts.maxBatch ?? 50;
    this.maxQueued = opts.maxQueued ?? 1e3;
    this.maxHeld = opts.maxHeld ?? 50;
    this.unlistedPath = opts.unlistedPath ?? true;
  }
  link;
  opts;
  queue = [];
  timer;
  flushing;
  flushMs;
  maxBatch;
  maxQueued;
  maxHeld;
  unlistedPath;
  /** Which integration made each entity; undefined until the registry has been read. */
  platforms;
  /** Entities a read that began after one of their events did not list (this session). */
  unregistered = /* @__PURE__ */ new Set();
  /** Events about unlisted entities, waiting for a read that began after them. */
  held = [];
  /** Counts each event handled, so a read can say which events it is newer than. */
  seq = 0;
  /** What was kept home since the last report: `reason class` to count. No names. */
  kept = /* @__PURE__ */ new Map();
  /** Events sent with an earlier state outside the list, as `unknown` (#182): class to count. */
  mapped = /* @__PURE__ */ new Map();
  /** Take this before a registry read starts, and pass it to `setRegistry` with the result. */
  mark() {
    return this.seq;
  }
  /**
   * Sets the entity registry the events are checked against. `readFrom` is the `mark()` taken
   * before the read began; the read can only speak for events handled before that mark, and
   * the held ones among them are decided now. Without it, the read counts as newer than every
   * event so far. `undefined` clears it (the session ended): nothing is forwarded until the
   * next read, and what was learnt about unlisted entities is forgotten.
   */
  setRegistry(entities, readFrom = this.seq) {
    if (!entities) {
      this.platforms = void 0;
      this.unregistered.clear();
      return;
    }
    this.platforms = new Map(entities.map((e) => [e.entity_id, e.platform]));
    for (const id of this.unregistered) if (this.platforms.has(id)) this.unregistered.delete(id);
    const held = this.held;
    this.held = [];
    for (const h of held) {
      const id = h.event.data.entity_id;
      if (h.seq <= readFrom && !this.platforms.has(id)) this.unregistered.add(id);
      const origin = this.platforms.has(id) ? this.platforms.get(id) : this.unregistered.has(id) ? UNREGISTERED : void 0;
      if (origin === void 0) this.held.push(h);
      else this.apply(decide(h.event, origin, { unlistedPath: this.unlistedPath }));
    }
    if (this.held.length) this.opts.onUnknownEntity?.();
  }
  handle = (event2) => {
    const seq2 = ++this.seq;
    const id = event2?.data?.entity_id;
    const behind = typeof id === "string" && this.held.some((h) => h.event.data.entity_id === id);
    const origin = typeof id !== "string" || behind ? void 0 : this.platforms?.has(id) ? this.platforms.get(id) : this.unregistered.has(id) ? UNREGISTERED : void 0;
    const d = decide(event2, origin, {
      registryRead: this.platforms !== void 0,
      unlistedPath: this.unlistedPath
    });
    if (d && "wait" in d) {
      this.held.push({ seq: seq2, event: event2, deviceClass: d.deviceClass });
      if (this.held.length > this.maxHeld)
        for (const h of this.held.splice(0, this.held.length - this.maxHeld))
          this.count("awaiting-registry", h.deviceClass);
      this.opts.onUnknownEntity?.();
      return;
    }
    this.apply(d);
  };
  apply(d) {
    if (!d || "wait" in d) return;
    if ("keep" in d) return this.count(d.keep, d.deviceClass);
    if (d.fromMapped) this.mapped.set(d.fromMapped, (this.mapped.get(d.fromMapped) ?? 0) + 1);
    this.queue.push(d.forward);
    if (this.queue.length > this.maxQueued)
      this.queue.splice(0, this.queue.length - this.maxQueued);
    if (this.queue.length >= this.maxBatch) void this.flush();
    else this.timer ??= setTimeout(() => void this.flush(), this.flushMs);
  }
  count(reason, deviceClass) {
    const key = `${reason} ${deviceClass}`;
    this.kept.set(key, (this.kept.get(key) ?? 0) + 1);
  }
  /**
   * Logs what was kept home since the last report, by reason and device class, with counts
   * and never an entity or a name, so a sensor that never raises an event can be found
   * (#165). Says nothing when nothing was kept. The counts start again after each report.
   */
  reportKept() {
    const line = (counts) => {
      const parts = [...counts].sort().map(([k, n]) => `${k} ${n}`);
      counts.clear();
      return parts.join("; ");
    };
    if (this.kept.size)
      this.opts.log?.(`events: kept home since the last report: ${line(this.kept)}`);
    if (this.mapped.size)
      this.opts.log?.(
        `events: sent with an earlier state outside the list, as unknown, since the last report: ${line(this.mapped)}`
      );
  }
  get pending() {
    return this.queue.length;
  }
  /** Events about unlisted entities waiting for a registry read. */
  get waiting() {
    return this.held.length;
  }
  async flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = void 0;
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      while (this.queue.length) {
        const batch = this.queue.slice(0, this.maxBatch);
        try {
          await this.link.publishEvents(batch);
          this.queue.splice(0, batch.length);
        } catch (err) {
          this.opts.log?.(
            `events: publish failed (${describeError(err)}), ${this.queue.length} kept`
          );
          this.timer ??= setTimeout(() => void this.flush(), this.flushMs);
          break;
        }
      }
    })().finally(() => this.flushing = void 0);
    return this.flushing;
  }
  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = void 0;
  }
};

// src/shadow/last-backup.ts
var BACKUP_SENSOR_KEY = "last_successful_automatic_backup";
var BACKUP_SENSOR_DEFAULT_ID = "sensor.backup_last_successful_automatic_backup";
function findBackupSensor(entities) {
  const ours = entities.filter((e) => e.platform === "backup");
  const hit = ours.find((e) => e.translation_key === BACKUP_SENSOR_KEY) ?? ours.find((e) => e.entity_id === BACKUP_SENSOR_DEFAULT_ID);
  return hit?.entity_id ?? null;
}
async function lastBackupFromCore(s, entityId2) {
  if (!entityId2) return null;
  const state = (await s.getStates()).find((x) => x.entity_id === entityId2);
  if (!state) return null;
  const t = Date.parse(state.state);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

// src/shadow/system.ts
function systemShadow(hubId, facts, session, now = /* @__PURE__ */ new Date()) {
  return {
    hubId,
    reportedAt: now.toISOString(),
    versions: {
      // Core's own answer wins; the Supervisor's may lag during an update.
      core: session.coreVersion !== "unknown" ? session.coreVersion : facts.coreVersion,
      supervisor: facts.supervisorVersion,
      os: facts.osVersion,
      agent: facts.agentVersion
    },
    core: { transport: session.transport, access: session.access, connected: true },
    machine: facts.machine,
    arch: facts.arch,
    disk: { freeGb: facts.diskFreeGb, totalGb: facts.diskTotalGb },
    lastBackupAt: facts.lastBackupAt
  };
}

// src/supervisor/client.ts
var isSupervisorMaintenance = (s) => typeof s === "object" && s !== null && typeof s.self === "function" && typeof s.jobsRunning === "function" && typeof s.restartSelf === "function";
function supervisorTarget(env) {
  if (env.SUPERVISOR_SOCKET)
    return { socketPath: env.SUPERVISOR_SOCKET, host: "localhost", port: 80 };
  if (env.SUPERVISOR_TOKEN)
    return {
      host: env.SUPERVISOR_HOST ?? "supervisor",
      port: Number(env.SUPERVISOR_PORT ?? 80),
      token: env.SUPERVISOR_TOKEN
    };
  throw new Error("no way to reach the Supervisor: neither SUPERVISOR_SOCKET nor SUPERVISOR_TOKEN");
}
var SupervisorClient = class {
  constructor(env) {
    this.env = env;
  }
  env;
  async get(path) {
    const res = await getJson(supervisorTarget(this.env), path);
    if (res.result !== "ok") throw new Error(`supervisor: ${path} returned ${res.result}`);
    return res.data;
  }
  async facts() {
    const [info, host, self] = await Promise.all([
      this.get("/info"),
      this.get("/host/info"),
      this.get("/addons/self/info")
    ]);
    return {
      supervisorVersion: info.supervisor,
      coreVersion: info.homeassistant,
      osVersion: info.hassos ?? null,
      agentVersion: self.version,
      machine: info.machine ?? null,
      arch: info.arch ?? null,
      diskFreeGb: host.disk_free ?? null,
      diskTotalGb: host.disk_total ?? null,
      lastBackupAt: null
    };
  }
  async self() {
    const d = await this.get(
      "/addons/self/info"
    );
    if (typeof d.slug !== "string" || typeof d.version !== "string")
      throw new Error("supervisor: /addons/self/info has no slug or version");
    return {
      slug: d.slug,
      version: d.version,
      versionLatest: typeof d.version_latest === "string" ? d.version_latest : null
    };
  }
  async jobsRunning() {
    const d = await this.get("/jobs/info");
    if (!Array.isArray(d.jobs)) throw new Error("supervisor: /jobs/info has no job list");
    return d.jobs.some(
      (j) => typeof j !== "object" || j === null || j.done !== true
    );
  }
  async restartSelf() {
    let res;
    try {
      res = await httpCall(
        supervisorTarget(this.env),
        "POST",
        "/addons/self/restart",
        void 0,
        6e4
      );
    } catch {
      return "unknown";
    }
    if (res.status !== 200) return "refused";
    try {
      return JSON.parse(res.body).result === "ok" ? "accepted" : "refused";
    } catch {
      return "refused";
    }
  }
};

// src/agent.ts
var coreDroppedAt;
function within2(p, ms) {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), ms);
    t.unref?.();
    p.then(
      () => (clearTimeout(t), resolve(true)),
      () => (clearTimeout(t), resolve(true))
    );
  });
}
var UNKNOWN_FACTS = {
  supervisorVersion: "unknown",
  coreVersion: "unknown",
  osVersion: null,
  agentVersion: "unknown",
  machine: null,
  arch: null,
  diskFreeGb: null,
  diskTotalGb: null,
  lastBackupAt: null
};
var Agent = class {
  constructor(opts) {
    this.opts = opts;
    this.log = opts.log ?? (() => {
    });
    this.forwarder = new EventForwarder(opts.cloud, {
      log: this.log,
      ...opts.events,
      unlistedPath: opts.unlistedPath ?? opts.events?.unlistedPath ?? true,
      // An event about an entity the last read did not list waits for a newer read (#165).
      onUnknownEntity: () => {
        if (this.session) void this.refreshRegistry(this.session);
      }
    });
  }
  opts;
  session;
  /** When the current Core session connected (ms): record 0168 tells a restarted Core by it. */
  sessionSince;
  stopped = false;
  loopDone;
  wake;
  lastShadow;
  forwarder;
  log;
  /** Sessions opened so far; tests use it to see reconnects. */
  connects = 0;
  get currentSession() {
    return this.session;
  }
  /**
   * Starts the Core loop and the cloud link side by side. The hub must work offline for
   * hours (#64): a link that can't connect is logged, never fatal, and nothing here waits
   * on it.
   */
  async start() {
    try {
      this.opts.cloud.onCommand(
        (cmd) => runCommand(
          {
            session: () => this.session,
            unlistedPath: this.opts.unlistedPath ?? this.opts.events?.unlistedPath ?? true,
            actionsOn: this.opts.actionsOn === true,
            contextOn: this.opts.contextOn === true,
            wideOn: () => this.opts.wideOn?.() === true,
            entityActOn: this.opts.entityActOn === true
          },
          cmd
        )
      );
    } catch (err) {
      this.log(`commands: not registered (${describeBug(err)}); none will run`);
    }
    try {
      this.opts.cloud.onMaintenance?.(
        new Maintainer({
          session: () => this.session,
          sessionSince: () => this.session ? this.sessionSince : void 0,
          coreDroppedAt: () => coreDroppedAt,
          supervisor: isSupervisorMaintenance(this.opts.supervisor) ? this.opts.supervisor : void 0,
          log: this.log
        })
      );
    } catch (err) {
      this.log(`maintenance: not registered (${describeBug(err)}); none will run`);
    }
    const notConnected = (err) => this.log(`cloud: not connected (${describeError(err)})`);
    try {
      this.opts.cloud.connect().catch(notConnected);
    } catch (err) {
      notConnected(err);
    }
    this.loopDone = this.loop();
  }
  async loop() {
    const { min, max } = this.opts.backoffMs ?? { min: 1e3, max: 6e4 };
    let wait = min;
    while (!this.stopped) {
      try {
        const s = await this.opts.core.connect();
        if (this.stopped) {
          await s.close().catch(() => {
          });
          break;
        }
        this.connects++;
        this.session = s;
        this.sessionSince = Date.now();
        wait = min;
        this.log(`core: connected over ${s.transport}, access ${s.access}, Core ${s.coreVersion}`);
        await this.refreshRegistry(s);
        await s.onStateChanged(this.forwarder.handle);
        void this.reportShadow(s);
        const every = this.opts.shadowEveryMs ?? 15 * 6e4;
        const timer = setInterval(() => {
          void this.reportShadow(s);
          void this.refreshRegistry(s);
          this.forwarder.reportKept();
        }, every);
        await s.closed;
        clearInterval(timer);
        clearTimeout(this.registryRetryTimer);
        this.registryRetryTimer = void 0;
        this.registryRetries = 0;
        this.session = void 0;
        this.forwarder.setRegistry(void 0);
        this.forwarder.reportKept();
        if (this.stopped) break;
        coreDroppedAt = Date.now();
        this.log("core: connection closed, reconnecting");
        void this.reportDisconnected();
      } catch (err) {
        await this.session?.close().catch(() => {
        });
        this.session = void 0;
        this.log(`core: ${err instanceof Error ? err.message : String(err)}; retry in ${wait} ms`);
      }
      if (this.stopped) break;
      await this.sleep(wait);
      wait = Math.min(wait * 2, max);
    }
  }
  sleep(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      this.wake = () => (clearTimeout(t), resolve());
    });
  }
  /**
   * Reads which integration made each entity, so events from phones and people stay home.
   * Never rejects; says whether the read succeeded. If it fails, the last good read of this
   * session stays in use (#165); with none, no event is forwarded until a read succeeds.
   */
  async loadRegistry(s) {
    const mark = this.forwarder.mark();
    try {
      const entities = await s.listEntities();
      if (this.session !== s) return false;
      this.forwarder.setRegistry(entities, mark);
      this.registryOf = s;
      this.backupSensor = findBackupSensor(entities);
      return true;
    } catch (err) {
      const kept = this.registryOf === s && this.session === s;
      this.log(
        `core: entity registry not read (${describeError(err)}); ` + (kept ? "the last good read stays in use" : "no events forwarded")
      );
      return false;
    }
  }
  /** Core's last-backup sensor, found in the last good registry read (#480). */
  backupSensor = null;
  /** The session the forwarder's registry was read in. */
  registryOf;
  /** The registry read in flight, per session, and whether another was asked for during it. */
  refresh;
  /**
   * Reads the registry again, one read at a time per session. A request made during a read is
   * served by one more read after it, since that read may have begun before the event. A
   * failed read ends the run; the periodic read tries again.
   */
  refreshRegistry(s) {
    if (this.refresh?.s === s) {
      this.refresh.again = true;
      return this.refresh.done;
    }
    const run = { s, again: false, done: Promise.resolve() };
    run.done = (async () => {
      let ok;
      do {
        run.again = false;
        ok = await this.loadRegistry(s);
      } while (ok && run.again && this.session === s);
      if (ok) this.registryRetries = 0;
      else this.retryRegistrySoon(s);
    })().finally(() => {
      if (this.refresh === run) this.refresh = void 0;
    });
    this.refresh = run;
    return run.done;
  }
  registryRetries = 0;
  registryRetryTimer;
  /**
   * After a failed read with events waiting on it: one more read after a short wait, a bounded
   * number of times (2, 5, 15, 30 and 60 seconds by default), then the periodic read.
   */
  retryRegistrySoon(s) {
    const waits = this.opts.registryRetryMs ?? [2e3, 5e3, 15e3, 3e4, 6e4];
    if (this.registryRetryTimer || !this.forwarder.waiting) return;
    const ms = waits[this.registryRetries];
    if (ms === void 0) return;
    this.registryRetries++;
    this.registryRetryTimer = setTimeout(() => {
      this.registryRetryTimer = void 0;
      if (this.session === s && !this.stopped) void this.refreshRegistry(s);
    }, ms);
    this.registryRetryTimer.unref?.();
  }
  /** Never rejects: a failed publish is logged and the next report carries the state. */
  async reportShadow(s) {
    let facts = UNKNOWN_FACTS;
    try {
      facts = await this.opts.supervisor.facts();
    } catch (err) {
      this.log(`supervisor: facts not read (${describeError(err)})`);
    }
    try {
      facts = { ...facts, lastBackupAt: await lastBackupFromCore(s, this.backupSensor) };
    } catch (err) {
      this.log(`core: last backup date not read (${describeError(err)})`);
    }
    this.lastShadow = systemShadow(this.opts.hubId, facts, s);
    try {
      await this.opts.cloud.reportShadow("system", this.lastShadow);
    } catch (err) {
      this.log(`cloud: shadow not sent (${describeError(err)})`);
    }
  }
  async reportDisconnected() {
    if (!this.lastShadow) return;
    this.lastShadow = {
      ...this.lastShadow,
      reportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      core: { ...this.lastShadow.core, connected: false }
    };
    await this.opts.cloud.reportShadow("system", this.lastShadow).catch(() => {
    });
  }
  /**
   * Returns within about twice `stopTimeoutMs` plus Core's close limit, whatever the cloud
   * link does: events still waiting after that are dropped, and the link is left to close
   * on its own (#64, item 10).
   */
  async stop() {
    const ms = this.opts.stopTimeoutMs ?? 5e3;
    try {
      this.stopped = true;
      this.wake?.();
      await this.session?.close().catch(() => {
      });
      await this.loopDone;
      if (!await within2(this.forwarder.flush(), ms))
        this.log(`events: not sent within ${ms} ms of stop, ${this.forwarder.pending} dropped`);
      this.forwarder.stop();
    } finally {
      if (!await within2(this.opts.cloud.close(), ms))
        this.log(`cloud: link did not close within ${ms} ms of stop`);
    }
  }
};

// src/cloud/device-broker-link.ts
import { X509Certificate, randomUUID } from "crypto";
import { readFileSync as readFileSync3 } from "fs";
import { join as join4 } from "path";
import { connect as tlsConnect, rootCertificates } from "tls";

// src/cloud/link-state.ts
import {
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  writeSync
} from "fs";
import { join as join2 } from "path";
var FRESH = {
  assignment: { n: 0, assigned: false },
  cleanToAssign: true,
  ran: [],
  nextEvent: 1,
  approvals: [],
  actionTimes: [],
  actionsLost: false,
  maintenance: null,
  lastRefreshMs: null
};
var LOST = () => ({
  ...structuredClone(FRESH),
  cleanToAssign: false,
  actionsLost: true
});
var MAX_RAN = 5e4;
var MAX_APPROVALS = 5e4;
var inWindow = (t, now) => hubActionsInWindow([new Date(t)], new Date(now)) === 1;
var LinkStateStore = class {
  path;
  state;
  constructor(dir) {
    mkdirSync(dir, { recursive: true, mode: 448 });
    this.path = join2(dir, "link-state.json");
    this.state = this.read();
  }
  get() {
    return this.state;
  }
  hasRun(commandId) {
    return this.state.ran.includes(commandId);
  }
  /**
   * The gate's view of the actions this hub has run (record 0096): both values left out when
   * the hub cannot tell, which refuses every action as `not-ready`.
   */
  actionGate(now) {
    const s = this.state;
    if (s.actionsLost || s.approvals.length >= MAX_APPROVALS) return {};
    return {
      approvalUsed: (id) => s.approvals.includes(id),
      actionsInWindow: hubActionsInWindow(
        s.actionTimes.map((t) => new Date(t)),
        new Date(now)
      )
    };
  }
  /**
   * Keeps the command id, the approval id and the start time in one write, before the action
   * runs. Times out of the window are dropped in the same write.
   */
  startAction(commandId, approvalId, now) {
    this.update((st) => {
      st.ran.push(commandId);
      st.approvals.push(approvalId);
      st.actionTimes = [...st.actionTimes.filter((t) => inWindow(t, now)), now];
    });
  }
  /**
   * Record 0168: the approval id and the maintenance record in one write, before the call.
   * Not counted toward the action cap: maintenance does not act in the home.
   */
  startMaintenance(approvalId, record) {
    this.update((st) => {
      st.approvals.push(approvalId);
      st.maintenance = structuredClone(record);
    });
  }
  update(change) {
    const next = structuredClone(this.state);
    change(next);
    this.state = next;
    const tmp = `${this.path}.tmp`;
    const fd = openSync(tmp, "w", 384);
    try {
      writeSync(fd, JSON.stringify(next));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, this.path);
  }
  /** Takes `count` event numbers and keeps the counter on disk before they are used. */
  takeEventIds(count) {
    const first = this.state.nextEvent;
    this.update((s) => s.nextEvent += count);
    return Array.from({ length: count }, (_, i) => first + i);
  }
  /**
   * Only a missing file (ENOENT) starts fresh. Any other read error (permissions, a folder in
   * its place, an I/O error) and a file that does not parse both count as unreadable: fresh
   * but not clean to assign, and no action until a reset (fail closed). A hub that cannot
   * tell where it was must be reset before it is placed in a home (record 0028, `needs-reset`).
   */
  read() {
    let raw;
    try {
      raw = readFileSync(this.path, "utf8");
    } catch (err) {
      if (err.code === "ENOENT") return structuredClone(FRESH);
      return LOST();
    }
    try {
      const s = JSON.parse(raw);
      const n = s.assignment?.n;
      const assignmentOk = Number.isInteger(n) && n >= 0 && n <= HUB_ASSIGNMENT_MAX && typeof s.assignment.assigned === "boolean";
      const ranOk = Array.isArray(s.ran) && s.ran.every((x) => typeof x === "string");
      const nextOk = Number.isInteger(s.nextEvent) && s.nextEvent >= 1;
      const pre = !("approvals" in s) && !("actionTimes" in s) && !("actionsLost" in s);
      const approvalsOk = pre || Array.isArray(s.approvals) && s.approvals.every((x) => typeof x === "string");
      const timesOk = pre || Array.isArray(s.actionTimes) && s.actionTimes.every((x) => Number.isFinite(x));
      const lostOk = pre || typeof s.actionsLost === "boolean";
      const m = s.maintenance;
      const maintenanceOk = m === void 0 || m === null || isMaintenanceRecord(m);
      const lr = s.lastRefreshMs;
      const refreshOk = lr === void 0 || lr === null || Number.isFinite(lr);
      if (!assignmentOk || typeof s.cleanToAssign !== "boolean" || !ranOk || !nextOk || !approvalsOk || !timesOk || !lostOk || !maintenanceOk || !refreshOk)
        throw new Error("bad state");
      return {
        assignment: { n, assigned: s.assignment.assigned },
        cleanToAssign: s.cleanToAssign,
        ran: s.ran.slice(-MAX_RAN),
        nextEvent: s.nextEvent,
        approvals: pre ? [] : s.approvals,
        actionTimes: pre ? [] : s.actionTimes,
        actionsLost: pre ? false : s.actionsLost,
        maintenance: isMaintenanceRecord(m) ? m : null,
        lastRefreshMs: typeof lr === "number" ? lr : null
      };
    } catch {
      return LOST();
    }
  }
};

// src/cloud/mqtt/packet.ts
import { Buffer as Buffer2 } from "buffer";
var PACKET = {
  CONNECT: 1,
  CONNACK: 2,
  PUBLISH: 3,
  PUBACK: 4,
  SUBSCRIBE: 8,
  SUBACK: 9,
  PINGREQ: 12,
  PINGRESP: 13,
  DISCONNECT: 14
};
var MqttProtocolError = class extends Error {
  constructor(code) {
    super(`MQTT protocol error: ${code}`);
    this.code = code;
    this.name = "MqttProtocolError";
  }
  code;
};
function encodeLength(n) {
  if (!Number.isInteger(n) || n < 0 || n > 268435455) throw new RangeError("length out of range");
  const out = [];
  do {
    let byte = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) byte |= 128;
    out.push(byte);
  } while (n > 0);
  return Buffer2.from(out);
}
function utf8(s) {
  const b = Buffer2.from(s, "utf8");
  if (b.length > 65535) throw new RangeError("string too long for MQTT");
  const head = Buffer2.alloc(2);
  head.writeUInt16BE(b.length);
  return Buffer2.concat([head, b]);
}
function packet(type, flags, body) {
  return Buffer2.concat([Buffer2.from([type << 4 | flags]), encodeLength(body.length), body]);
}
function u16(n) {
  const b = Buffer2.alloc(2);
  b.writeUInt16BE(n);
  return b;
}
function checkTopic(topic, filter) {
  if (!topic || topic.includes("\0")) throw new RangeError("not a topic");
  if (!filter && /[#+]/.test(topic)) throw new RangeError("wildcard in a topic name");
}
function connectPacket(clientId, keepAliveS, cleanSession = true) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(clientId)) throw new RangeError("not a client id");
  if (!Number.isInteger(keepAliveS) || keepAliveS < 0 || keepAliveS > 65535)
    throw new RangeError("keep alive out of range");
  const variable = Buffer2.concat([
    utf8("MQTT"),
    Buffer2.from([4, cleanSession ? 2 : 0]),
    u16(keepAliveS)
  ]);
  return packet(PACKET.CONNECT, 0, Buffer2.concat([variable, utf8(clientId)]));
}
function publishPacket(topic, payload, qos, packetId) {
  checkTopic(topic, false);
  const body = typeof payload === "string" ? Buffer2.from(payload, "utf8") : payload;
  if (qos === 1 && (packetId === null || packetId < 1 || packetId > 65535))
    throw new RangeError("QoS 1 needs a packet id");
  const parts = [utf8(topic)];
  if (qos === 1) parts.push(u16(packetId));
  parts.push(body);
  return packet(PACKET.PUBLISH, qos << 1, Buffer2.concat(parts));
}
function pubackPacket(packetId) {
  return packet(PACKET.PUBACK, 0, u16(packetId));
}
function subscribePacket(packetId, filters) {
  if (!filters.length) throw new RangeError("nothing to subscribe to");
  const parts = [u16(packetId)];
  for (const f of filters) {
    checkTopic(f.topic, true);
    parts.push(utf8(f.topic), Buffer2.from([f.qos]));
  }
  return packet(PACKET.SUBSCRIBE, 2, Buffer2.concat(parts));
}
var pingreqPacket = () => Buffer2.from([PACKET.PINGREQ << 4, 0]);
var disconnectPacket = () => Buffer2.from([PACKET.DISCONNECT << 4, 0]);
var FATAL_UTF8 = new TextDecoder("utf-8", { fatal: true });
var PacketReader = class {
  constructor(maxPacket) {
    this.maxPacket = maxPacket;
  }
  maxPacket;
  buf = Buffer2.alloc(0);
  /** Bytes still to skip of an oversized packet, and what it was. */
  skipping;
  push(chunk) {
    const out = [];
    this.buf = this.buf.length ? Buffer2.concat([this.buf, chunk]) : chunk;
    for (; ; ) {
      if (this.skipping) {
        const n = Math.min(this.skipping.left, this.buf.length);
        this.skipping.left -= n;
        this.buf = this.buf.subarray(n);
        if (this.skipping.left > 0) break;
        out.push({ type: "skipped", packetType: this.skipping.type, bytes: this.skipping.bytes });
        this.skipping = void 0;
        continue;
      }
      if (this.buf.length < 2) break;
      let len = 0;
      let mult = 1;
      let i = 1;
      let complete = false;
      for (; i <= 4 && i < this.buf.length; i++) {
        const byte = this.buf[i];
        len += (byte & 127) * mult;
        mult *= 128;
        if ((byte & 128) === 0) {
          complete = true;
          break;
        }
      }
      if (!complete) {
        if (i > 4) throw new MqttProtocolError("LENGTH");
        break;
      }
      const head = i + 1;
      const type = this.buf[0] >> 4;
      if (len > this.maxPacket) {
        this.skipping = { left: len, type, bytes: len };
        this.buf = this.buf.subarray(head);
        continue;
      }
      if (this.buf.length < head + len) break;
      const body = this.buf.subarray(head, head + len);
      out.push(decodeBody(this.buf[0], body));
      this.buf = this.buf.subarray(head + len);
    }
    if (this.buf.length) this.buf = Buffer2.from(this.buf);
    return out;
  }
};
function decodeBody(first, body) {
  const type = first >> 4;
  const flags = first & 15;
  switch (type) {
    case PACKET.CONNACK:
      if (flags !== 0 || body.length !== 2) throw new MqttProtocolError("CONNACK");
      return { type: "connack", sessionPresent: (body[0] & 1) === 1, code: body[1] };
    case PACKET.PUBLISH: {
      const qos = flags >> 1 & 3;
      if (qos > 1) throw new MqttProtocolError("QOS");
      if (body.length < 2) throw new MqttProtocolError("PUBLISH");
      const tlen = body.readUInt16BE(0);
      if (body.length < 2 + tlen + (qos ? 2 : 0)) throw new MqttProtocolError("PUBLISH");
      let topic;
      try {
        topic = FATAL_UTF8.decode(body.subarray(2, 2 + tlen));
      } catch {
        throw new MqttProtocolError("TOPIC");
      }
      if (!topic || topic.includes("\0") || /[#+]/.test(topic))
        throw new MqttProtocolError("TOPIC");
      let at = 2 + tlen;
      let packetId = null;
      if (qos === 1) {
        packetId = body.readUInt16BE(at);
        if (packetId === 0) throw new MqttProtocolError("PACKET_ID");
        at += 2;
      }
      return {
        type: "publish",
        topic,
        payload: Buffer2.from(body.subarray(at)),
        qos,
        retain: (flags & 1) === 1,
        packetId
      };
    }
    case PACKET.PUBACK:
      if (flags !== 0 || body.length !== 2) throw new MqttProtocolError("PUBACK");
      return { type: "puback", packetId: body.readUInt16BE(0) };
    case PACKET.SUBACK:
      if (flags !== 0 || body.length < 3) throw new MqttProtocolError("SUBACK");
      return {
        type: "suback",
        packetId: body.readUInt16BE(0),
        granted: [...body.subarray(2)]
      };
    case PACKET.PINGRESP:
      if (flags !== 0 || body.length !== 0) throw new MqttProtocolError("PINGRESP");
      return { type: "pingresp" };
    default:
      throw new MqttProtocolError("UNEXPECTED_PACKET");
  }
}

// src/cloud/mqtt/connection.ts
var MqttError = class extends Error {
  constructor(code) {
    super(`MQTT: ${code}`);
    this.code = code;
    this.name = "MqttError";
  }
  code;
};
var MqttConnection = class {
  constructor(stream, opts) {
    this.stream = stream;
    this.opts = opts;
    this.reader = new PacketReader(opts.maxInboundPacket);
    this.closed = new Promise((r) => this.resolveClosed = r);
    stream.on("data", (chunk) => this.onData(chunk));
    stream.on("error", (err) => this.end(codeOf(err)));
    stream.on("close", () => this.end("closed"));
    stream.on("end", () => this.end("ended"));
  }
  stream;
  opts;
  reader;
  waiting = /* @__PURE__ */ new Map();
  nextId = 1;
  pingTimer;
  pingWait;
  lastSent = Date.now();
  ended = false;
  /** Resolves when the stream has closed, for any reason. Never rejects. */
  closed;
  resolveClosed;
  /** Why it closed, as a code: never a message from the peer. */
  closeReason = "closed";
  get isOpen() {
    return !this.ended;
  }
  /** Sends CONNECT and waits for an accepting CONNACK. */
  async open(clientId) {
    const ack = this.expect("connack");
    this.write(connectPacket(clientId, this.opts.keepAliveS, true));
    const p = await ack;
    if (p.type === "connack" && p.code !== 0) {
      this.end(`CONNACK_${p.code}`);
      throw new MqttError(`CONNACK_${p.code}`);
    }
    if (this.opts.keepAliveS > 0) {
      const every = Math.max(1e3, this.opts.keepAliveS * 1e3 / 2);
      this.pingTimer = setInterval(() => this.keepAlive(), every);
      this.pingTimer.unref?.();
    }
  }
  /** Subscribes at QoS 1; resolves with the granted codes (0x80 is a refusal). */
  async subscribe(topics) {
    const id = this.packetId();
    const ack = this.expect(`suback:${id}`);
    this.write(
      subscribePacket(
        id,
        topics.map((topic) => ({ topic, qos: 1 }))
      )
    );
    const p = await ack;
    return p.type === "suback" ? p.granted : [];
  }
  /** Publishes at QoS 1 and resolves on the broker's PUBACK. */
  async publish(topic, payload) {
    const id = this.packetId();
    const ack = this.expect(`puback:${id}`);
    this.write(publishPacket(topic, payload, 1, id));
    await ack;
  }
  /** Sends DISCONNECT and ends the stream. */
  close() {
    if (this.ended) return;
    try {
      this.stream.write(disconnectPacket());
    } catch {
    }
    this.stream.end();
    this.end("closed-by-hub");
  }
  keepAlive() {
    if (this.ended || this.pingWait) return;
    if (Date.now() - this.lastSent < this.opts.keepAliveS * 1e3 / 2) return;
    this.write(pingreqPacket());
    this.pingWait = setTimeout(() => this.end("PING_TIMEOUT"), this.opts.ackTimeoutMs);
    this.pingWait.unref?.();
  }
  packetId() {
    for (let n = 0; n < 65535; n++) {
      const id = this.nextId;
      this.nextId = this.nextId === 65535 ? 1 : this.nextId + 1;
      if (!this.waiting.has(`puback:${id}`) && !this.waiting.has(`suback:${id}`)) return id;
    }
    throw new MqttError("NO_PACKET_ID");
  }
  expect(key) {
    if (this.ended) return Promise.reject(new MqttError(this.closeReason));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiting.delete(key);
        reject(new MqttError("ACK_TIMEOUT"));
        this.end("ACK_TIMEOUT");
      }, this.opts.ackTimeoutMs);
      timer.unref?.();
      this.waiting.set(key, { resolve, reject, timer });
    });
  }
  settle(key, p) {
    const w = this.waiting.get(key);
    if (!w) return;
    this.waiting.delete(key);
    clearTimeout(w.timer);
    w.resolve(p);
  }
  write(buf) {
    if (this.ended) throw new MqttError(this.closeReason);
    this.lastSent = Date.now();
    this.stream.write(buf);
  }
  onData(chunk) {
    if (this.ended) return;
    let packets;
    try {
      packets = this.reader.push(chunk);
    } catch (err) {
      this.end(err instanceof MqttProtocolError ? `PROTOCOL_${err.code}` : "PROTOCOL");
      return;
    }
    for (const p of packets) {
      if (this.ended) return;
      switch (p.type) {
        case "connack":
          this.settle("connack", p);
          break;
        case "suback":
          this.settle(`suback:${p.packetId}`, p);
          break;
        case "puback":
          this.settle(`puback:${p.packetId}`, p);
          break;
        case "pingresp":
          clearTimeout(this.pingWait);
          this.pingWait = void 0;
          break;
        case "skipped":
          this.opts.onSkipped?.(p.packetType, p.bytes);
          break;
        case "publish":
          try {
            this.opts.onPublish(p.topic, p.payload, p.retain);
          } catch {
            this.end("HANDLER");
            return;
          }
          if (p.qos === 1 && p.packetId !== null) this.write(pubackPacket(p.packetId));
          break;
      }
    }
  }
  end(reason) {
    if (this.ended) return;
    this.ended = true;
    this.closeReason = reason;
    clearInterval(this.pingTimer);
    clearTimeout(this.pingWait);
    for (const [key, w] of this.waiting) {
      clearTimeout(w.timer);
      w.reject(new MqttError(reason));
      this.waiting.delete(key);
    }
    this.stream.destroy();
    this.resolveClosed();
  }
};
function codeOf(err) {
  const code = err?.code;
  return typeof code === "string" && /^[A-Z0-9_]{1,40}$/.test(code) ? code : "STREAM_ERROR";
}

// src/cloud/outbox.ts
import { mkdirSync as mkdirSync2, readFileSync as readFileSync2, readdirSync, renameSync as renameSync2, rmSync, writeFileSync } from "fs";
import { join as join3 } from "path";
var RANK = { reply: 0, routine: 1, report: 2, safety: 3 };
var DEFAULT_OUTBOX_LIMITS = { maxItems: 500, maxBytes: 4 * 1024 * 1024 };
var NAME = /^(\d{12})\.json$/;
var Outbox = class {
  constructor(dir, limits = DEFAULT_OUTBOX_LIMITS) {
    this.dir = dir;
    this.limits = limits;
    mkdirSync2(dir, { recursive: true, mode: 448 });
    this.load();
  }
  dir;
  limits;
  items = [];
  seq = 1;
  /** Dropped since the last `takeDropped()`, by rank name. */
  dropped = /* @__PURE__ */ new Map();
  /** Reads what a previous run left. A file that cannot be read whole is removed. */
  load() {
    for (const name of readdirSync(this.dir)) {
      const m = NAME.exec(name);
      const path = join3(this.dir, name);
      if (!m) {
        rmSync(path, { force: true, recursive: true });
        continue;
      }
      try {
        const item = JSON.parse(readFileSync2(path, "utf8"));
        if (item.seq !== Number(m[1]) || typeof item.text !== "string" || !["reported", "events", "reply"].includes(item.channel) || !Object.values(RANK).includes(item.rank))
          throw new Error("bad item");
        this.items.push(item);
      } catch {
        rmSync(path, { force: true });
      }
    }
    this.items.sort((a, b) => a.seq - b.seq);
    this.seq = (this.items.at(-1)?.seq ?? 0) + 1;
    this.fit();
  }
  get size() {
    return this.items.length;
  }
  get bytes() {
    return this.items.reduce((n, i) => n + i.text.length, 0);
  }
  list() {
    return this.items;
  }
  /**
   * Queues a message. A new state report replaces any queued one. Returns false when the
   * outbox, full, dropped this message itself.
   */
  add(item, now = Date.now()) {
    if (item.channel === "reported") {
      for (const old of this.items.filter((i) => i.channel === "reported")) this.remove(old.seq);
    }
    const full = { ...item, seq: this.seq++, at: now };
    this.items.push(full);
    this.fit();
    if (!this.items.includes(full)) return false;
    this.write(full);
    return true;
  }
  remove(seq2) {
    const i = this.items.findIndex((x) => x.seq === seq2);
    if (i < 0) return;
    this.items.splice(i, 1);
    rmSync(this.file(seq2), { force: true });
  }
  /**
   * Removes every message that carries an assignment number other than `n`: a hub that
   * changes home drops what it saw in the last one (record 0028).
   */
  dropOtherAssignments(n) {
    const gone = this.items.filter((i) => i.assignment !== null && i.assignment !== n);
    for (const i of gone) this.remove(i.seq);
    return gone.length;
  }
  /** Empties the outbox (a hub reset). */
  clear() {
    for (const i of [...this.items]) this.remove(i.seq);
  }
  /** What was dropped for space since the last call, as `rank count` pairs. */
  takeDropped() {
    const parts = [...this.dropped].sort().map(([k, n]) => `${k} ${n}`);
    this.dropped.clear();
    return parts.join("; ");
  }
  fit() {
    let bytes = this.bytes;
    while (this.items.length > this.limits.maxItems || bytes > this.limits.maxBytes) {
      let victim = this.items[0];
      for (const i of this.items) if (i.rank < victim.rank) victim = i;
      bytes -= victim.text.length;
      const name = Object.entries(RANK).find(([, r]) => r === victim.rank)[0];
      this.dropped.set(name, (this.dropped.get(name) ?? 0) + 1);
      this.remove(victim.seq);
    }
  }
  file(seq2) {
    return join3(this.dir, `${String(seq2).padStart(12, "0")}.json`);
  }
  write(item) {
    const path = this.file(item.seq);
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify(item), { mode: 384 });
    renameSync2(tmp, path);
  }
};

// src/cloud/wire.ts
function passes(channel, message2) {
  try {
    encodeHubMessage(channel, message2);
    return true;
  } catch {
    return false;
  }
}
function wireTime(value, fallback) {
  const t = value ? Date.parse(value) : NaN;
  return new Date(Number.isFinite(t) ? t : fallback.getTime()).toISOString();
}
function toReported(shadow, ctx) {
  const version = (v) => v && v !== "unknown" ? v : null;
  const base = {
    v: HUB_WIRE_VERSION,
    kind: "hub.reported",
    hubId: ctx.hubId,
    bootId: ctx.bootId,
    reportedAt: wireTime(shadow.reportedAt, /* @__PURE__ */ new Date()),
    upSince: ctx.upSince,
    wire: [HUB_WIRE_VERSION],
    assignment: { ...ctx.assignment },
    versions: {
      supervisor: version(shadow.versions.supervisor),
      os: version(shadow.versions.os),
      core: version(shadow.versions.core),
      updater: null,
      agent: version(shadow.versions.agent)
    },
    supervisorLatest: null,
    pluginsBehind: null,
    floor: { updater: null, agent: null },
    supervisorAutoUpdate: null,
    core: { ...shadow.core },
    machine: shadow.machine,
    arch: shadow.arch,
    disk: { freeGb: shadow.disk.freeGb, totalGb: shadow.disk.totalGb },
    lastBackupAt: shadow.lastBackupAt ? wireTime(shadow.lastBackupAt, /* @__PURE__ */ new Date(0)) : null,
    baselineAt: null,
    health: { healthy: null, supported: null, reasons: [] },
    update: { id: null, part: null, state: "idle", from: null, to: null, reason: null, at: null },
    reset: null,
    ...ctx.features ? { features: [...ctx.features] } : {},
    ...ctx.reportEveryS !== void 0 ? { reportEveryS: ctx.reportEveryS } : {},
    ...ctx.maintenance !== void 0 ? { maintenance: ctx.maintenance } : {},
    ...ctx.maintenanceKinds ? { maintenanceKinds: [...ctx.maintenanceKinds] } : {}
  };
  const blank = {
    ...base,
    versions: { supervisor: null, os: null, core: null, updater: null, agent: null },
    machine: null,
    arch: null,
    disk: { freeGb: null, totalGb: null },
    lastBackupAt: null
  };
  const out = structuredClone(blank);
  for (const k of ["supervisor", "os", "core", "agent"]) {
    const v = base.versions[k];
    if (v !== null && passes("reported", { ...blank, versions: { ...blank.versions, [k]: v } }))
      out.versions[k] = v;
  }
  for (const k of ["machine", "arch", "lastBackupAt"]) {
    if (base[k] !== null && passes("reported", { ...blank, [k]: base[k] }))
      out[k] = base[k];
  }
  for (const k of ["freeGb", "totalGb"]) {
    if (base.disk[k] !== null && passes("reported", { ...blank, disk: { ...blank.disk, [k]: base.disk[k] } }))
      out.disk[k] = base.disk[k];
  }
  return out;
}
function toEntityEvent(e, id, now) {
  return {
    id,
    type: "entity",
    at: wireTime(e.at, now),
    kind: e.kind,
    entityId: e.entityId,
    from: e.from,
    to: e.to
  };
}
function isSafetyStart(e) {
  return e.type === "entity" && (e.kind === "leak" || e.kind === "alarm") && e.to === "on";
}
var eventId = (n) => `ev-${String(n).padStart(10, "0")}`;
function toBatches(events, head) {
  const ok = events.filter((e) => passes("events", { ...head, events: [e] }));
  const batches = [];
  let current = [];
  for (const e of ok) {
    const next = [...current, e];
    if (next.length > HUB_WIRE_LIMITS.eventsPerBatch || !passes("events", { ...head, events: next })) {
      batches.push({ ...head, events: current });
      current = [e];
    } else current = next;
  }
  if (current.length) batches.push({ ...head, events: current });
  return { batches, refused: events.length - ok.length };
}
function wireState(state) {
  if (state === null) return null;
  if (!/^-?\d+(\.\d+)?$/.test(state)) return state;
  const n = Number(state);
  const s = String(Math.round(n * 100) / 100);
  return /^-?\d{1,6}(\.\d{1,2})?$/.test(s) ? s : null;
}
var plainName = (kind) => kind.replace(/_/g, " ");
function devicesReply(head, devices) {
  const wrap = (list2, truncated) => ({
    v: HUB_WIRE_VERSION,
    kind: "hub.reply",
    ...head,
    name: "devices.list",
    ok: true,
    result: { devices: list2, truncated }
  });
  const mapped = devices.map((d) => ({
    id: d.id,
    name: cleanHubName(d.name) ?? plainName(d.kind),
    kind: d.kind,
    state: wireState(d.state),
    available: d.available
  }));
  const ok = mapped.filter((d) => passes("reply", wrap([d], false)));
  return {
    reply: fit(ok, HUB_WIRE_LIMITS.devicesPerReply, wrap),
    refused: devices.length - ok.length
  };
}
function fit(items, max, wrap) {
  let n = Math.min(items.length, max);
  while (n > 0 && !passes("reply", wrap(items.slice(0, n), n < items.length)))
    n = Math.floor(n * 0.9);
  return wrap(items.slice(0, n), n < items.length);
}
function failedReply(head, name, error) {
  return { v: HUB_WIRE_VERSION, kind: "hub.reply", ...head, name, ok: false, error };
}
function pingReply(head) {
  return {
    v: HUB_WIRE_VERSION,
    kind: "hub.reply",
    ...head,
    name: "health.ping",
    ok: true,
    result: {}
  };
}
function notificationReply(head, approvalId, message2) {
  return {
    v: HUB_WIRE_VERSION,
    kind: "hub.reply",
    ...head,
    name: "notification.create",
    ok: true,
    result: { created: true, approvalId, message: message2 }
  };
}

// src/cloud/device-broker-link.ts
var PROCESS_BOOT_ID = randomUUID();
var BROKER_PORT = 8883;
function stateTopics(hubId) {
  const base = `$aws/things/${hubId}/shadow/name/${HUB_STATE_DOCUMENT}/update`;
  return { update: base, accepted: `${base}/accepted`, rejected: `${base}/rejected` };
}
function linkTopics(hubId) {
  const state = stateTopics(hubId);
  return {
    publish: {
      reported: state.update,
      events: hubTopics.events(hubId),
      reply: hubTopics.replies(hubId)
    },
    subscribe: [
      hubTopics.commands(hubId),
      hubTopics.desired(hubId),
      state.accepted,
      state.rejected
    ]
  };
}
function isBrokerHost(value) {
  return value.length <= 253 && /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?){2,}$/.test(value);
}
function brokerRoots() {
  return rootCertificates.filter((pem) => {
    try {
      const subject = new X509Certificate(pem).subject;
      return /CN=Amazon Root CA [1-4]\b/.test(subject) || /CN=Starfield Services Root Certificate Authority - G2/.test(subject);
    } catch {
      return false;
    }
  });
}
function backoffMs(attempt, random, { min, max } = HUB_PUBLISH_CAPS.reconnectBackoffMs) {
  const ceiling = Math.min(max, min * 2 ** Math.min(attempt, 30));
  return Math.round(ceiling / 2 + random() * (ceiling / 2));
}
var MINUTE = 6e4;
var WIDE_UNTIL = Date.parse(HUB_BENCH_WIDE_UNTIL);
var STEADY_MS = 6e4;
var HOUR = 60 * 6e4;
var DeviceBrokerLink = class {
  constructor(opts) {
    this.opts = opts;
    this.hubId = opts.hubId;
    this.bootId = opts.bootId ?? PROCESS_BOOT_ID;
    this.topics = linkTopics(opts.hubId);
    this.log = opts.log ?? (() => {
    });
    this.now = opts.now ?? (() => /* @__PURE__ */ new Date());
    this.random = opts.random ?? Math.random;
    this.upSince = this.now().toISOString();
    this.outbox = new Outbox(join4(opts.dataDir, "outbox"), opts.outbox ?? DEFAULT_OUTBOX_LIMITS);
    this.state = new LinkStateStore(opts.dataDir);
  }
  opts;
  hubId;
  topics;
  log;
  now;
  random;
  outbox;
  state;
  bootId;
  upSince;
  handler;
  conn;
  /** The connection being set up (before SUBACK), so close() can end it too (#310). */
  opening;
  running = false;
  loopDone;
  wakeLoop;
  draining;
  drainTimer;
  /** Set once the broker's clock has agreed with ours since this start (record 0028). */
  clockSet = false;
  /** Times (ms) entity events were sent, for the hourly cap. */
  sentEvents = [];
  lastReport;
  lastShadow;
  /** Event batches wait until this time (ms, wall clock) after a connect; see `settleMs`. */
  eventsFrom = 0;
  /** What was dropped or refused since the last summary: reason to count. No content. */
  counts = /* @__PURE__ */ new Map();
  /** When each `context.read` of the last minute started (ms, hub clock); in memory only. */
  contextReads = [];
  /** Whether the link has connected since this start; tests and the bench read it. */
  connectedOnce = false;
  /** Record 0168: the agent's way to maintain the hub; none means no maintenance runs. */
  maintainer;
  /** The cloud's `hold` from the last `HubDesired` of this run; unknown reads as held. */
  hold;
  /** True while a maintenance command is between its gate and its record on disk. */
  maintaining = false;
  maintenanceTimer;
  checking;
  closed = false;
  /**
   * The one place the wide read's switch is worked out: the bench-only option on AND before the
   * contract's end date. The gate, the runner, the pager and `features` all use this.
   */
  wideNow(now = this.now()) {
    return this.opts.contextOn === true && this.opts.wideContextOn === true && now.getTime() < WIDE_UNTIL;
  }
  /** What the report lists: only the options that are on now. */
  features(now = this.now()) {
    const out = [];
    if (this.opts.contextOn === true) out.push("context.read");
    if (this.wideNow(now)) out.push("context.read.wide");
    if (this.opts.entityActOn === true && this.opts.actionsOn === true) out.push("entity.act");
    return out;
  }
  /** `context.read` commands started in the minute before `now`; drops older ones. */
  contextReadsLastMinute(now) {
    this.contextReads = this.contextReads.filter((t) => !(now - t >= MINUTE));
    return this.contextReads.length;
  }
  get connected() {
    return !!this.conn?.isOpen;
  }
  get queued() {
    return this.outbox.size;
  }
  get assignment() {
    return this.state.get().assignment;
  }
  /** Starts connecting in the background; never waits for the broker (#64). */
  async connect() {
    if (this.running) return;
    this.running = true;
    if (this.outbox.size)
      this.log(`cloud: ${this.outbox.size} messages waiting from before this start`);
    this.queueEvents([{ id: "", type: "boot", at: this.now().toISOString() }]);
    this.loopDone = this.loop();
  }
  async reportShadow(_name, reported) {
    this.lastShadow = reported;
    this.queueReport(false);
    this.summarize();
  }
  /**
   * Accepts the events once they are on disk. Home events are kept only while the hub is
   * assigned (record 0028); otherwise they are counted and dropped.
   */
  async publishEvents(events) {
    if (!events.length) return;
    if (!this.state.get().assignment.assigned) {
      this.count("events not assigned", events.length);
      return;
    }
    const now = this.now();
    this.queueEvents(events.map((e) => toEntityEvent(e, "", now)));
  }
  onCommand(handler) {
    this.handler = handler;
  }
  onMaintenance(host) {
    this.maintainer = host;
    if (isOpen(this.state.get().maintenance)) this.scheduleCheck(0);
  }
  /** The last maintenance command as the report carries it. */
  get maintenance() {
    return this.state.get().maintenance;
  }
  async close() {
    this.running = false;
    this.closed = true;
    clearTimeout(this.maintenanceTimer);
    this.maintenanceTimer = void 0;
    clearTimeout(this.drainTimer);
    this.wakeLoop?.();
    this.opening?.close();
    this.conn?.close();
    await this.loopDone;
    this.summarize();
  }
  // ---- connection loop -------------------------------------------------------------------
  async loop() {
    let attempt = 0;
    while (this.running) {
      let openedAt = 0;
      try {
        const stream = await this.dial();
        const conn = new MqttConnection(stream, {
          maxInboundPacket: this.opts.maxInboundPacket ?? 32 * 1024,
          keepAliveS: this.opts.keepAliveS ?? 120,
          ackTimeoutMs: this.opts.ackTimeoutMs ?? 2e4,
          onPublish: (topic, payload) => this.onInbound(topic, payload),
          onSkipped: (type, bytes) => this.log(
            `cloud: skipped an inbound packet over the size limit (type ${type}, ${bytes} bytes)`
          )
        });
        if (!this.running) {
          conn.close();
          break;
        }
        this.opening = conn;
        let granted;
        try {
          await conn.open(this.hubId);
          granted = await conn.subscribe([...this.topics.subscribe]);
        } finally {
          this.opening = void 0;
        }
        if (!this.running) {
          conn.close();
          break;
        }
        if (granted.length !== this.topics.subscribe.length || granted.some((g) => g > 1)) {
          this.log(
            "cloud: the broker refused a subscription; check the hub policy (hub/bench/real-cloud-link.md)"
          );
          conn.close();
          throw Object.assign(new Error("subscribe refused"), { code: "SUBSCRIBE_REFUSED" });
        }
        this.conn = conn;
        openedAt = Date.now();
        this.eventsFrom = openedAt + (this.opts.settleMs ?? 1e3);
        this.connectedOnce = true;
        this.log(`cloud: connected as ${this.hubId}; ${this.outbox.size} messages waiting`);
        this.queueReport(true);
        this.kick();
        await conn.closed;
        this.conn = void 0;
        if (this.running) this.log(`cloud: connection ended (${conn.closeReason})`);
      } catch (err) {
        this.conn = void 0;
        if (this.running) this.log(`cloud: not connected (${describeError(err)})`);
      }
      if (!this.running) break;
      if (openedAt && Date.now() - openedAt >= STEADY_MS) attempt = 0;
      const wait = backoffMs(attempt++, this.random, this.opts.backoff);
      this.log(`cloud: next try in ${Math.round(wait / 1e3)} s`);
      await new Promise((resolve) => {
        const t = setTimeout(resolve, wait);
        t.unref?.();
        this.wakeLoop = () => (clearTimeout(t), resolve());
      });
      this.wakeLoop = void 0;
    }
  }
  async dial() {
    if (this.opts.dial) return this.opts.dial();
    const key = readFileSync3(join4(this.opts.identityDir, "key.pem"));
    const socket = tlsConnect({
      host: this.opts.host,
      port: this.opts.port ?? BROKER_PORT,
      servername: this.opts.host,
      key,
      cert: this.opts.certificatePem,
      ca: this.opts.ca ?? brokerRoots(),
      minVersion: "TLSv1.2",
      rejectUnauthorized: true
    });
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        socket.destroy();
        reject(Object.assign(new Error("connect timeout"), { code: "CONNECT_TIMEOUT" }));
      }, this.opts.ackTimeoutMs ?? 2e4);
      socket.once("secureConnect", () => {
        clearTimeout(t);
        resolve(socket);
      });
      socket.once("error", (err) => {
        clearTimeout(t);
        reject(err);
      });
    });
  }
  // ---- outbound --------------------------------------------------------------------------
  /** Queues the state report: on connect, on a change, or when the last is 5 minutes old. */
  queueReport(force) {
    if (!this.lastShadow) return;
    const reported = toReported(this.lastShadow, {
      hubId: this.hubId,
      bootId: this.bootId,
      upSince: this.upSince,
      assignment: this.state.get().assignment,
      features: this.features(),
      ...this.opts.reportEveryS !== void 0 ? { reportEveryS: this.opts.reportEveryS } : {},
      maintenance: this.maintenance ? toWire(this.maintenance) : null,
      maintenanceKinds: this.maintainer ? maintenanceKindsOn() : []
    });
    const body = JSON.stringify({ ...reported, reportedAt: null });
    const nowMs = this.now().getTime();
    if (!force && this.lastReport?.body === body && nowMs - this.lastReport.at < HUB_PUBLISH_CAPS.reportEveryMs) {
      this.count("report within the cap", 1);
      return;
    }
    let text2;
    try {
      text2 = encodeHubMessage("reported", reported);
    } catch (err) {
      this.count(`report refused (${wireReason(err)})`, 1);
      return;
    }
    this.lastReport = { body, at: nowMs };
    this.outbox.add(
      { channel: "reported", rank: RANK.report, assignment: null, events: 0, text: text2 },
      nowMs
    );
    this.afterAdd();
  }
  /** Numbers, batches and queues events (ids are given here, in order, and kept on disk). */
  queueEvents(events) {
    const ids = this.state.takeEventIds(events.length);
    const numbered = events.map((e, i) => ({ ...e, id: eventId(ids[i]) }));
    const n = this.state.get().assignment.n;
    const { batches, refused } = toBatches(numbered, {
      v: HUB_WIRE_VERSION,
      kind: "hub.events",
      hubId: this.hubId,
      bootId: this.bootId,
      assignment: n,
      sentAt: this.now().toISOString()
    });
    if (refused) this.count("events refused by the contract", refused);
    for (const batch of batches) {
      const text2 = encodeHubMessage("events", batch);
      this.outbox.add({
        channel: "events",
        rank: batch.events.some(isSafetyStart) ? RANK.safety : RANK.routine,
        assignment: n,
        events: batch.events.filter((e) => e.type === "entity").length,
        text: text2
      });
    }
    this.afterAdd();
  }
  queueReply(reply) {
    let text2;
    try {
      text2 = encodeHubMessage("reply", reply);
    } catch (err) {
      this.count(`reply refused (${wireReason(err)})`, 1);
      return;
    }
    this.outbox.add({
      channel: "reply",
      rank: RANK.reply,
      assignment: reply.assignment,
      events: 0,
      text: text2
    });
    this.afterAdd();
  }
  afterAdd() {
    const dropped = this.outbox.takeDropped();
    if (dropped) this.log(`cloud: outbox full, dropped ${dropped}`);
    this.kick();
  }
  /** Sends what waits, one message at a time, while connected. */
  kick() {
    if (this.draining || !this.conn?.isOpen) return;
    this.draining = this.drain().finally(() => this.draining = void 0);
  }
  async drain() {
    for (; ; ) {
      const conn = this.conn;
      if (!conn?.isOpen || !this.running) return;
      const next = this.nextToSend();
      if (!next) return;
      if ("waitMs" in next) {
        clearTimeout(this.drainTimer);
        this.drainTimer = setTimeout(() => this.kick(), next.waitMs);
        this.drainTimer.unref?.();
        return;
      }
      const item = next.item;
      const payload = item.channel === "reported" ? `{"state":{"reported":${item.text}}}` : item.text;
      try {
        await conn.publish(this.topics.publish[item.channel], payload);
      } catch (err) {
        this.log(`cloud: send failed (${describeError(err)}); ${this.outbox.size} waiting`);
        return;
      }
      if (item.events) {
        const t = this.now().getTime();
        for (let i = 0; i < item.events; i++) this.sentEvents.push(t);
      }
      this.outbox.remove(item.seq);
    }
  }
  /**
   * The next message to send: replies and the report first, then event batches with a leak
   * or alarm starting, then the rest in order. Event batches wait while the hour's cap of
   * entity events would be passed (record 0028, the publish caps).
   */
  nextToSend() {
    const items = this.outbox.list();
    const first = items.find((i) => i.channel !== "events");
    if (first) return { item: first };
    const events = [...items].sort((a, b) => b.rank - a.rank || a.seq - b.seq);
    const head = events[0];
    if (!head) return void 0;
    const settle = this.eventsFrom - Date.now();
    if (settle > 0) return { waitMs: settle };
    const nowMs = this.now().getTime();
    this.sentEvents = this.sentEvents.filter((t) => nowMs - t < HOUR);
    if (head.events && this.sentEvents.length + head.events > HUB_PUBLISH_CAPS.eventsPerHour) {
      const freeAt = this.sentEvents[this.sentEvents.length + head.events - HUB_PUBLISH_CAPS.eventsPerHour - 1];
      return { waitMs: Math.max(1e3, (freeAt ?? nowMs) + HOUR - nowMs) };
    }
    return { item: head };
  }
  // ---- inbound ---------------------------------------------------------------------------
  onInbound(topic, payload) {
    const t = this.topics.subscribe;
    if (topic === t[0]) {
      this.onCommandMessage(payload).catch(
        (err) => this.log(`cloud: command not handled (${describeError(err)})`)
      );
      return;
    }
    if (topic === t[1]) return this.onDesired(payload);
    if (topic === t[2]) return this.onReportAccepted(payload);
    if (topic === t[3]) return this.onReportRejected(payload);
    this.count("inbound on a topic not accepted", 1);
    this.log("cloud: dropped a message on a topic this hub does not accept");
  }
  text(payload) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(payload);
    } catch {
      return void 0;
    }
  }
  onDesired(payload) {
    let desired;
    try {
      desired = decodeHubMessage("desired", this.text(payload) ?? "\0");
    } catch (err) {
      this.log(`cloud: desired refused (${wireReason(err)})`);
      return;
    }
    if (desired.hubId !== this.hubId) {
      this.log("cloud: desired refused (another hub's)");
      return;
    }
    this.hold = desired.hold;
    const s = this.state.get();
    const change = assignmentChange(s.assignment, desired.assignment, s.cleanToAssign);
    if (desired.update)
      this.log("cloud: an update order is not run by this build (no updater yet)");
    if (change === "same") return;
    if (change !== "newer") {
      this.log(
        `cloud: assignment ${desired.assignment.n} not taken (${change}); holding ${s.assignment.n}`
      );
      return;
    }
    this.state.update((st) => {
      st.assignment = { ...desired.assignment };
      if (desired.assignment.assigned) st.cleanToAssign = false;
      st.ran = [];
    });
    const dropped = this.outbox.dropOtherAssignments(desired.assignment.n);
    this.log(
      `cloud: assignment now ${desired.assignment.n} (${desired.assignment.assigned ? "assigned" : "not assigned"})` + (dropped ? `; ${dropped} messages of the last one dropped` : "")
    );
    this.queueReport(true);
  }
  async onCommandMessage(payload) {
    let request;
    try {
      request = decodeHubMessage("command", this.text(payload) ?? "\0");
    } catch (err) {
      this.log(`cloud: command refused (${wireReason(err)})`);
      return;
    }
    if (isHubMaintenanceCommand(request)) return this.onMaintenanceCommand(request);
    const s = this.state.get();
    const now = this.now();
    const head = {
      hubId: this.hubId,
      bootId: this.bootId,
      commandId: request.commandId,
      assignment: s.assignment.n,
      at: now.toISOString()
    };
    const refusal = commandRefusal(request, {
      hubId: this.hubId,
      held: s.assignment,
      now,
      clockSet: this.clockSet,
      alreadyRan: (id) => this.state.hasRun(id),
      actionsOn: this.opts.actionsOn === true,
      ...this.state.actionGate(now.getTime()),
      contextOn: this.opts.contextOn === true,
      wideContextOn: this.wideNow(now),
      contextReadsLastMinute: this.contextReadsLastMinute(now.getTime()),
      entityActOn: this.opts.entityActOn === true
    });
    if (refusal) {
      if (isHubActionCommand(request)) this.logAction(request, refusal);
      else this.log(`cloud: command ${request.name} not run (${refusal})`);
      if (refusal !== "wrong-hub") this.queueReply(failedReply(head, request.name, refusal));
      return;
    }
    if (isHubActionCommand(request)) {
      this.state.startAction(request.commandId, request.approvalId, now.getTime());
    } else {
      this.state.update((st) => void st.ran.push(request.commandId));
      if (request.name === "context.read") this.contextReads.push(now.getTime());
      this.log(`cloud: running ${request.name}`);
    }
    this.queueReply(await this.run(request, head));
  }
  /** Every name the contract knows, each handled here; a new name fails typecheck. */
  async run(request, head) {
    switch (request.name) {
      case "health.ping":
        return pingReply(head);
      // No reset in this build: it needs the updater and its self-checks (0013).
      case "reset":
        return failedReply(head, "reset", "not-ready");
      // The local device search was dropped (record 0086). The contract still names it until
      // the Architect takes it out; this build never runs it.
      case "network.search":
        return failedReply(head, request.name, "not-ready");
      case "context.read":
        return this.runContextRead(request, head);
      case "devices.list":
        return this.runDevicesList(head);
      case "notification.create":
        return this.runNotification(request, head);
      case "entity.act":
        return this.runEntityAct(request, head);
      // Record 0168: maintenance never comes here (`onMaintenanceCommand`); a slip is refused.
      case "agent.update":
      case "agent.restart":
      case "core.restart":
      case "core.update":
      case "supervisor.update":
        return failedReply(head, request.name, "not-ready");
      default: {
        const unhandled = request;
        void unhandled;
        return failedReply(head, request.name, "not-ready");
      }
    }
  }
  async runDevicesList(head) {
    if (this.opts.devicesListOn !== true) return failedReply(head, "devices.list", "not-ready");
    if (!this.handler) return failedReply(head, "devices.list", "not-ready");
    let reply;
    try {
      reply = await this.handler({ id: head.commandId, name: "devices.list" });
    } catch {
      return failedReply(head, "devices.list", "failed");
    }
    if (!reply.ok) return failedReply(head, "devices.list", "failed");
    const at = { ...head, at: this.now().toISOString() };
    const out = devicesReply(at, Array.isArray(reply.result) ? reply.result : []);
    if (out.refused) this.count("devices left out by the contract", out.refused);
    return out.reply;
  }
  /**
   * Record 0110, A1. The agent collects the rows (it checks `home_context` again, and reads
   * wide only when the request asks and `wideNow` holds); the page is cut here by the
   * contract's own function with the hub's switch, then held to `hubContextReplyFits` and the
   * encoder. Any failure is one word, never Core's text; the log line holds counts only.
   */
  async runContextRead(request, head) {
    if (!this.handler) return failedReply(head, request.name, "not-ready");
    const now = this.now();
    const wideOn = this.wideNow(now);
    let rows;
    try {
      const reply2 = await this.handler({
        id: request.commandId,
        name: request.name,
        args: request.args.wide === true ? { wide: true } : {}
      });
      if (!reply2.ok) return failedReply(head, request.name, "failed");
      rows = reply2.result;
    } catch {
      return failedReply(head, request.name, "failed");
    }
    const result = hubContextPage(rows.entities, rows.areas, request.args, { wideOn, now });
    const at = { ...head, at: this.now().toISOString() };
    if (!hubContextReplyFits(request, result)) {
      this.log("cloud: context.read not sent (the page did not fit the request)");
      return failedReply(at, request.name, "failed");
    }
    const reply = {
      v: HUB_WIRE_VERSION,
      kind: "hub.reply",
      ...at,
      name: "context.read",
      ok: true,
      result
    };
    try {
      encodeHubMessage("reply", reply);
    } catch (err) {
      this.log(`cloud: context.read not sent (${wireReason(err)})`);
      return failedReply(at, request.name, "too-large");
    }
    if (rows.refused) this.count("context rows left out by the contract", rows.refused);
    this.log(
      `cloud: context.read ${result.entities.length} of ${result.total} rows, ${result.wide ? "wide" : "ordinary"}${result.next ? ", more pages" : ""}`
    );
    return reply;
  }
  /**
   * The one action. The agent gets the command id and the key only, never the approval id.
   * Any failure is `failed`, never Core's words; one log line says what happened.
   */
  async runNotification(request, head) {
    let ok = false;
    if (this.handler) {
      try {
        const reply = await this.handler({
          id: request.commandId,
          name: request.name,
          args: { message: request.args.message }
        });
        ok = reply.ok;
      } catch {
        ok = false;
      }
    }
    const result = ok ? "created" : "failed";
    this.logAction(request, result);
    const at = { ...head, at: this.now().toISOString() };
    if (result === "created")
      return notificationReply(at, request.approvalId, request.args.message);
    return failedReply(at, request.name, "failed");
  }
  /**
   * One line per action (Security on #603): command id, approval id, name, what was asked,
   * result. Every value was checked by the contract's parser or is a word from a closed list.
   * For `entity.act`: the verb and how many entities, never their ids or names.
   */
  logAction(request, result) {
    const what = request.name === "notification.create" ? `key ${request.args.message}` : `intent ${request.args.intent} entities ${request.args.ids.length}`;
    this.log(
      `action: command ${request.commandId} approval ${request.approvalId} name ${request.name} ${what} result ${result}`
    );
  }
  /**
   * Record 0110, A2. The approval is already used and counted (written before this runs). The
   * agent re-checks every id and refuses the whole command (`not-allowed`) before any call, or
   * runs one call per id. Any other failure is `failed`, never Core's words.
   */
  async runEntityAct(request, head) {
    let outcome = "failed";
    let results = [];
    if (this.handler) {
      try {
        const reply2 = await this.handler({
          id: request.commandId,
          name: request.name,
          args: {
            intent: request.args.intent,
            ids: [...request.args.ids],
            slots: { ...request.args.slots }
          }
        });
        if (reply2.ok) {
          const r = reply2.result;
          if (r.refused === "not-allowed") outcome = "not-allowed";
          else if (Array.isArray(r.results)) {
            results = r.results;
            outcome = "done";
          }
        }
      } catch {
        outcome = "failed";
      }
    }
    const at = { ...head, at: this.now().toISOString() };
    if (outcome !== "done") {
      this.logAction(request, outcome);
      return failedReply(at, request.name, outcome);
    }
    const build = (rs) => ({
      v: HUB_WIRE_VERSION,
      kind: "hub.reply",
      ...at,
      name: "entity.act",
      ok: true,
      result: {
        approvalId: request.approvalId,
        intent: request.args.intent,
        slots: request.args.slots,
        results: rs
      }
    });
    let reply = build(results);
    try {
      encodeHubMessage("reply", reply);
    } catch {
      reply = build(results.map((r) => ({ ...r, state: null })));
    }
    if (!reply.ok || reply.name !== "entity.act" || !hubActReplyFits(request, reply.result)) {
      this.logAction(request, "failed");
      return failedReply(at, request.name, "failed");
    }
    const okCount = reply.result.results.filter((r) => r.ok).length;
    this.logAction(request, `done ${okCount} of ${reply.result.results.length} ok`);
    return reply;
  }
  // ---- maintenance (record 0168) ---------------------------------------------------------
  /**
   * One maintenance command, in this order:
   * 1. the gate (`commandRefusal`) with the hub's own view: idle only when nothing of its own is
   *    open, nothing else is between gate and disk, and the agent finds no Supervisor job and no
   *    update in progress;
   * 2. the command id kept as run;
   * 3. the kind checked (`prepare`) and, for an update, the target (`hubMaintenanceTarget`):
   *    refusals here leave the approval unused;
   * 4. the approval id and the record (`started`) in one write;
   * 5. the accepted reply and a report, and a wait for them to leave;
   * 6. the call; its outcome comes from the record (`checkMaintenance`).
   */
  async onMaintenanceCommand(request) {
    const host = this.maintainer;
    const now = this.now();
    const head = () => ({
      hubId: this.hubId,
      bootId: this.bootId,
      commandId: request.commandId,
      assignment: this.state.get().assignment.n,
      at: this.now().toISOString()
    });
    const refuse = (error, why) => {
      this.logMaintenance(request, `refused ${error}${why ? ` (${why})` : ""}`);
      if (error !== "wrong-hub") this.queueReply(failedReply(head(), request.name, error));
    };
    const mine = !this.maintaining;
    if (mine) this.maintaining = true;
    try {
      let idle = false;
      if (mine && host && !isOpen(this.state.get().maintenance)) {
        try {
          idle = await host.idle();
        } catch {
          idle = false;
        }
      }
      if (this.closed) return;
      const s = this.state.get();
      const last = s.maintenance;
      const refusal = commandRefusal(request, {
        hubId: this.hubId,
        held: s.assignment,
        now,
        clockSet: this.clockSet,
        alreadyRan: (id) => this.state.hasRun(id),
        ...this.state.actionGate(now.getTime()),
        maintenanceOn: host ? maintenanceKindsOn() : [],
        maintenanceIdle: idle,
        ...last ? { lastMaintenanceAt: new Date(last.startedMs) } : {},
        updatesHeld: this.hold ?? true
      });
      if (refusal) return refuse(refusal);
      this.state.update((st) => void st.ran.push(request.commandId));
      const isUpdate = HUB_MAINTENANCE_UPDATES.includes(request.name);
      const asked = "to" in request.args ? request.args.to : void 0;
      if (isUpdate && typeof asked !== "string") return refuse("not-ready", "no target");
      const lastRefresh = this.state.get().lastRefreshMs;
      const prepared = await host.prepare(request.name, {
        ...asked !== void 0 ? { to: asked } : {},
        mayRefresh: lastRefresh === null || !(this.now().getTime() - lastRefresh < MAINTENANCE_WAIT.refreshGapMs),
        beforeRefresh: () => {
          if (this.closed) return false;
          this.state.update((st) => void (st.lastRefreshMs = this.now().getTime()));
          return true;
        }
      });
      if (this.closed) return;
      if (prepared.ok && prepared.refresh && prepared.refresh !== "not-needed")
        this.log(
          `maintenance: command ${request.commandId} refresh ${prepared.refresh === "asked" ? "asked" : "skipped (recent)"}`
        );
      if (!prepared.ok) return refuse("not-ready", prepared.why);
      let to2 = null;
      if (isUpdate && asked !== void 0) {
        const target = hubMaintenanceTarget(asked, prepared);
        if (!target.ok) return refuse(target.error);
        to2 = target.to;
      }
      const startedMs = this.now().getTime();
      if (!(startedMs < Date.parse(request.expiresAt))) return refuse("expired", "after prepare");
      const record = {
        commandId: request.commandId,
        name: request.name,
        state: "started",
        from: isUpdate ? prepared.installed : null,
        to: to2,
        reason: null,
        at: new Date(startedMs).toISOString(),
        boot: this.bootId,
        startedMs
      };
      this.state.startMaintenance(request.approvalId, record);
      this.logMaintenance(request, `started${to2 ? ` to ${to2}` : ""}`);
      this.queueReply({
        v: HUB_WIRE_VERSION,
        kind: "hub.reply",
        ...head(),
        name: request.name,
        ok: true,
        result: { accepted: true, approvalId: request.approvalId, to: to2 }
      });
      this.queueReport(true);
    } finally {
      if (mine) this.maintaining = false;
    }
    await this.waitSent(MAINTENANCE_WAIT.replySentMs);
    if (this.closed) return;
    const to = this.state.get().maintenance?.to ?? null;
    const result = await host.start(request.name, to).catch(() => ({ ok: "unknown" }));
    if (this.closed) return;
    if (result.ok === false) return this.finishMaintenance("failed", result.reason);
    this.setMaintenanceState("waiting-health");
    this.scheduleCheck(0);
  }
  /** Waits until no reply or report waits in the outbox, at most `ms`. */
  async waitSent(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end && this.outbox.list().some((i) => i.channel !== "events")) {
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  setMaintenanceState(state) {
    if (this.closed) return;
    const r = this.state.get().maintenance;
    if (!r || !isOpen(r) || r.state === state) return;
    this.state.update((st) => {
      st.maintenance = { ...r, state, at: this.now().toISOString() };
    });
    this.queueReport(true);
  }
  /** Closes the open record once: a closed record is never decided again. */
  finishMaintenance(state, reason) {
    if (this.closed) return;
    const r = this.state.get().maintenance;
    if (!r || !isOpen(r)) return;
    this.state.update((st) => {
      st.maintenance = { ...r, state, reason, at: this.now().toISOString() };
    });
    clearTimeout(this.maintenanceTimer);
    this.maintenanceTimer = void 0;
    this.log(
      `maintenance: command ${r.commandId} name ${r.name} result ${state}${reason ? ` ${reason}` : ""}`
    );
    this.queueReport(true);
  }
  scheduleCheck(ms = this.opts.maintenanceCheckMs ?? MAINTENANCE_WAIT.checkEveryMs) {
    if (!this.maintainer || this.closed) return;
    clearTimeout(this.maintenanceTimer);
    this.maintenanceTimer = setTimeout(() => {
      this.maintenanceTimer = void 0;
      void this.checkMaintenance();
    }, ms);
    this.maintenanceTimer.unref?.();
  }
  /** Decides an open record from what the hub reads now; checks again later while open. */
  checkMaintenance() {
    if (this.checking) return this.checking;
    this.checking = (async () => {
      const host = this.maintainer;
      const r = this.state.get().maintenance;
      if (!host || !r || !isOpen(r)) return;
      let facts;
      try {
        facts = { ...await host.facts(), boot: this.bootId };
      } catch {
        facts = {
          boot: this.bootId,
          agentVersion: null,
          supervisorBusy: null,
          coreConnectedMs: null,
          coreDroppedMs: null
        };
      }
      if (this.closed) return;
      const v = verdict(r, facts, this.now().getTime());
      if (v) this.finishMaintenance(v.state, v.state === "failed" ? v.reason : null);
      else {
        if (r.boot !== this.bootId && r.name !== "core.restart")
          this.setMaintenanceState("waiting-health");
        if (!this.closed) this.scheduleCheck();
      }
    })().finally(() => this.checking = void 0);
    return this.checking;
  }
  /**
   * One line per maintenance command (as for actions, Security on #603): command id, approval
   * id, name, what came of it. Every value was checked by the contract's parser or is a word
   * from a closed list.
   */
  logMaintenance(request, result) {
    this.log(
      `maintenance: command ${request.commandId} approval ${request.approvalId} name ${request.name} result ${result}`
    );
  }
  /**
   * The broker's answer to this hub's own report carries the broker's time. When it agrees
   * with the hub's clock within two minutes, the clock counts as set for this start, and
   * commands may run (record 0028: no command before the clock is set). Only `timestamp` is
   * read.
   */
  onReportAccepted(payload) {
    const text2 = this.text(payload);
    let ts;
    try {
      ts = text2 === void 0 ? void 0 : JSON.parse(text2)?.timestamp;
    } catch {
      ts = void 0;
    }
    if (typeof ts !== "number" || !Number.isInteger(ts)) return;
    const skew = Math.abs(ts * 1e3 - this.now().getTime());
    if (skew <= HUB_COMMAND_MAX_SKEW_MS) {
      if (!this.clockSet) this.log("cloud: clock agrees with the broker's; commands may run");
      this.clockSet = true;
    } else {
      this.clockSet = false;
      this.log(`cloud: clock is ${Math.round(skew / 1e3)} s off the broker's; no command runs`);
    }
  }
  /** The broker refused a report: its numeric code only. */
  onReportRejected(payload) {
    let code;
    try {
      code = JSON.parse(this.text(payload) ?? "")?.code;
    } catch {
      code = void 0;
    }
    this.log(
      `cloud: the broker refused a report (code ${Number.isInteger(code) ? code : "unknown"})`
    );
  }
  count(reason, n) {
    this.counts.set(reason, (this.counts.get(reason) ?? 0) + n);
  }
  /** Logs the counts of what was dropped or refused, then starts them again. */
  summarize() {
    if (!this.counts.size) return;
    const parts = [...this.counts].sort().map(([k, n]) => `${k} ${n}`);
    this.counts.clear();
    this.log(`cloud: since the last summary: ${parts.join("; ")}`);
  }
};
function wireReason(err) {
  return err instanceof HubWireError ? `${err.channel}: ${err.rule ?? err.reason}` : describeError(err);
}

// src/cloud/log-link.ts
var LogCloudLink = class {
  constructor(write = (l) => console.log(l)) {
    this.write = write;
  }
  write;
  async connect() {
    this.write("cloud(log): no cloud link configured; reporting to this log only");
  }
  async reportShadow(name, reported) {
    this.write(`cloud(log): shadow ${name} ${JSON.stringify(reported)}`);
  }
  async publishEvents(events) {
    for (const e of events) this.write(`cloud(log): event ${JSON.stringify(e)}`);
  }
  onCommand(_handler) {
  }
  async close() {
  }
};

// src/identity/store.ts
import {
  existsSync as existsSync2,
  mkdirSync as mkdirSync3,
  readdirSync as readdirSync2,
  readFileSync as readFileSync5,
  renameSync as renameSync3,
  rmSync as rmSync2,
  writeFileSync as writeFileSync2
} from "fs";
import { dirname, join as join5 } from "path";

// src/options.ts
import { readFileSync as readFileSync4 } from "fs";
var REPORT_EVERY_MINUTES = Object.freeze({ min: 5, max: 15, default: 15 });
var UNPROVISIONED = "unprovisioned";
var OPTIONS_PATH = "/data/options.json";
var HUB_ID_PATTERN = /^hub-[0-9a-hjkmnp-tv-z]{8}$/;
function isHubId(value) {
  return HUB_ID_PATTERN.test(value);
}
function parseOptions(raw, fallbackHubId) {
  const o = raw ?? {};
  const set2 = typeof o.hub_id === "string" ? o.hub_id.trim() : "";
  if (set2 && !isHubId(set2)) {
    throw new Error(
      `hub_id must be "hub-" and 8 characters from hub/bench/new-hub-id.mjs, not ${JSON.stringify(set2)}`
    );
  }
  const hubId = set2 || fallbackHubId;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(hubId)) throw new Error(`hub_id is not a valid id: ${hubId}`);
  const level = o.log_level;
  const endpoint = typeof o.cloud_endpoint === "string" ? o.cloud_endpoint.trim().toLowerCase() : "";
  if (endpoint && !isBrokerHost(endpoint)) {
    throw new Error("cloud_endpoint must be a host name only: no scheme, port or path");
  }
  return {
    hubId,
    cloudLink: endpoint ? "device-broker" : "log",
    cloudEndpoint: endpoint || null,
    logLevel: level === "debug" || level === "warning" || level === "error" ? level : "info",
    deviceCertificate: typeof o.device_certificate === "string" && o.device_certificate.trim() ? o.device_certificate : null,
    // On when absent or `true`; anything else, a hand-edited "false" included, reads as off,
    // the safe direction (Security, Low on #173).
    unlistedSafetySensors: !("unlisted_safety_sensors" in o) || o.unlisted_safety_sensors === true,
    // Off when absent; on only for `true` itself, so a hand-edited "true" stays off.
    allowActions: o.allow_actions === true,
    // Bench-only switches: on only for `true` itself, the same as allow_actions.
    contextOn: o.home_context === true,
    wideContextOn: o.bench_wide_context === true,
    entityActOn: o.home_actions === true,
    devicesListOn: o.home_devices_list === true,
    reportEveryMinutes: Number.isInteger(o.report_every_minutes) && o.report_every_minutes >= REPORT_EVERY_MINUTES.min && o.report_every_minutes <= REPORT_EVERY_MINUTES.max ? o.report_every_minutes : REPORT_EVERY_MINUTES.default
  };
}
function readOptions(path = OPTIONS_PATH, fallbackHubId = UNPROVISIONED) {
  let raw = {};
  try {
    raw = JSON.parse(readFileSync4(path, "utf8"));
  } catch {
  }
  return parseOptions(raw, fallbackHubId);
}

// src/identity/csr.ts
import {
  createHash as createHash2,
  createPublicKey,
  generateKeyPairSync,
  sign,
  X509Certificate as X509Certificate2
} from "crypto";
var ECDSA_SHA256 = [42, 134, 72, 206, 61, 4, 3, 2];
var COMMON_NAME = [85, 4, 3];
function tlv(tag, content) {
  const n = content.length;
  let len;
  if (n < 128) len = Buffer.from([n]);
  else {
    const bytes = [];
    for (let v = n; v > 0; v >>= 8) bytes.unshift(v & 255);
    len = Buffer.from([128 | bytes.length, ...bytes]);
  }
  return Buffer.concat([Buffer.from([tag]), len, content]);
}
var seq = (...parts) => tlv(48, Buffer.concat(parts));
var set = (...parts) => tlv(49, Buffer.concat(parts));
var oid = (bytes) => tlv(6, Buffer.from(bytes));
function toPem(der, label) {
  const b64 = der.toString("base64").replace(/(.{64})/g, "$1\n").replace(/\n$/, "");
  return `-----BEGIN ${label}-----
${b64}
-----END ${label}-----
`;
}
function buildCsr(commonName, privateKey) {
  const publicKey = createPublicKey(privateKey);
  const spki = publicKey.export({ type: "spki", format: "der" });
  const subject = seq(set(seq(oid(COMMON_NAME), tlv(12, Buffer.from(commonName, "utf8")))));
  const info = seq(
    tlv(2, Buffer.from([0])),
    // version 0
    subject,
    spki,
    tlv(160, Buffer.alloc(0))
    // attributes [0], empty
  );
  const signature = sign("sha256", info, { key: privateKey, dsaEncoding: "der" });
  return seq(
    info,
    seq(oid(ECDSA_SHA256)),
    tlv(3, Buffer.concat([Buffer.from([0]), signature]))
    // BIT STRING, no unused bits
  );
}
function newIdentity(hubId) {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    privateKeyPem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    csrPem: toPem(buildCsr(hubId, privateKey), "CERTIFICATE REQUEST")
  };
}
function keyFingerprint(privateKeyPem) {
  const spki = createPublicKey(privateKeyPem).export({ type: "spki", format: "der" });
  return createHash2("sha256").update(spki).digest("hex");
}
function shortFingerprint(hex) {
  return (hex.slice(0, 16).match(/.{4}/g) ?? []).join("-");
}
function normalizeCertificatePem(text2) {
  const raw = (text2 ?? "").trim();
  if (!raw) return null;
  const m = /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/.exec(raw);
  if (!m) throw new Error("device_certificate is not a PEM certificate");
  const body = m[1].replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+=*$/.test(body))
    throw new Error("device_certificate has invalid characters");
  const pem = toPem(Buffer.from(body, "base64"), "CERTIFICATE");
  new X509Certificate2(pem);
  return pem;
}
function checkCertificate(certPem, privateKeyPem, hubId, now) {
  const cert = new X509Certificate2(certPem);
  if (!certificateMatchesKey(certPem, privateKeyPem)) {
    return "was not issued for this hub's key (wrong hub, or the hub was re-keyed)";
  }
  const named = /CN=(hub-[0-9a-z]+)/.exec(cert.subject)?.[1];
  if (named && named !== hubId) return `names ${named}, not ${hubId}`;
  if (now < new Date(cert.validFrom)) return `is not valid before ${cert.validFrom}`;
  if (now > new Date(cert.validTo)) return `expired on ${cert.validTo}`;
  return null;
}
function certificateMatchesKey(certPem, privateKeyPem) {
  const cert = new X509Certificate2(certPem);
  const key = createPublicKey(privateKeyPem);
  return cert.publicKey.equals(key);
}

// src/identity/store.ts
var IDENTITY_DIR = "/data/identity";
var START_AGAIN = 'see "Start again" in hub/bench/README.md';
function create(dir, hubId, now) {
  const parent = dirname(dir);
  mkdirSync3(parent, { recursive: true });
  const tmp = `${dir}.tmp-${process.pid}`;
  rmSync2(tmp, { recursive: true, force: true });
  mkdirSync3(tmp, { mode: 448 });
  const id = newIdentity(hubId);
  writeFileSync2(join5(tmp, "key.pem"), id.privateKeyPem, { mode: 384 });
  writeFileSync2(join5(tmp, "csr.pem"), id.csrPem);
  const meta = { hubId, createdAt: now.toISOString() };
  writeFileSync2(join5(tmp, "identity.json"), JSON.stringify(meta, null, 2) + "\n");
  renameSync3(tmp, dir);
}
function loadIdentity(dir, hubId, certificateOption, now = () => /* @__PURE__ */ new Date()) {
  if (!isHubId(hubId)) throw new Error(`no key made: ${JSON.stringify(hubId)} is not a hub id`);
  const parent = dirname(dir);
  if (existsSync2(parent)) {
    const prefix = `${dir.slice(parent.length + 1)}.tmp-`;
    for (const name of readdirNames(parent)) {
      if (name.startsWith(prefix)) rmSync2(join5(parent, name), { recursive: true, force: true });
    }
  }
  let created = false;
  if (existsSync2(dir) && readdirNames(dir).length === 0) rmSync2(dir, { recursive: true });
  if (!existsSync2(dir)) {
    create(dir, hubId, now());
    created = true;
  }
  const keyPath = join5(dir, "key.pem");
  let meta;
  let csrPem;
  let keyPem;
  try {
    meta = JSON.parse(readFileSync5(join5(dir, "identity.json"), "utf8"));
    csrPem = readFileSync5(join5(dir, "csr.pem"), "utf8");
    keyPem = readFileSync5(keyPath, "utf8");
  } catch {
    throw new Error(`the identity in ${dir} is incomplete; ${START_AGAIN}`);
  }
  if (meta.hubId !== hubId) {
    throw new Error(
      `this hub's key was made for ${meta.hubId}, not ${hubId}; set hub_id back to ${meta.hubId}, or ${START_AGAIN}`
    );
  }
  const fingerprint = keyFingerprint(keyPem);
  const certificatePem = normalizeCertificatePem(certificateOption);
  if (!certificatePem) {
    return { status: "needs-certificate", hubId, csrPem, created, keyFingerprint: fingerprint };
  }
  const problem = checkCertificate(certificatePem, keyPem, hubId, now());
  if (problem) throw new Error(`device_certificate ${problem}`);
  return { status: "ready", hubId, keyPath, certificatePem, keyFingerprint: fingerprint };
}
function readdirNames(path) {
  try {
    return readdirSync2(path);
  } catch {
    return [];
  }
}

// src/start.ts
var START_RETRY_MS = Object.freeze({ min: 5e3, max: 3e5 });
var STABLE_MS = 30 * 6e4;
var message = (err) => err instanceof Error ? err.message : String(err);
var AppStart = class {
  constructor(deps) {
    this.deps = deps;
  }
  deps;
  stopped = false;
  runner;
  /** What the last read of the options and identity found wrong. */
  planReasons = [];
  /** What went wrong building the cloud link or the agent on the last try. */
  buildReasons = [];
  wakeSleep;
  /** Tries so far; tests read it. */
  tries = 0;
  /** True once a try found nothing wrong. */
  up = false;
  /** Rebuilds after contained errors since the App was last stable; tests read it. */
  rebuilds = 0;
  /** The wait before each such rebuild, in ms; tests read it. */
  rebuildWaits = [];
  /** An error was contained since the last build: the next try rebuilds whatever it reads. */
  contained = false;
  recovering = false;
  upAt = 0;
  /** Why the App is degraded now; empty when it is not. */
  get degraded() {
    return [...this.planReasons, ...this.buildReasons];
  }
  /**
   * Starts the App and, while anything failed, tries again with backoff. Never rejects.
   * Resolves once a try finds nothing wrong, or after `stop()`.
   */
  async run() {
    const { min, max } = this.deps.retryMs ?? START_RETRY_MS;
    let wait = min;
    let plan = this.plan();
    while (!this.stopped) {
      this.tries++;
      await this.build(plan);
      if (this.stopped) break;
      const reasons = this.degraded.join("; ");
      if (!reasons) {
        this.up = true;
        this.upAt = Date.now();
        this.deps.log(this.tries > 1 ? `start: up after ${this.tries} tries` : "start: up");
        return;
      }
      const running = this.runner ? "running with what works; " : "";
      this.deps.log(`start: degraded (${reasons}); ${running}next try in ${seconds(wait)} s`);
      for (; ; ) {
        await this.sleep(wait);
        wait = Math.min(wait * 2, max);
        if (this.stopped) break;
        plan = this.plan();
        if (!this.runner || this.contained || this.buildReasons.length || !same(plan.reasons, this.planReasons))
          break;
        this.deps.log(`start: still degraded (${reasons}); next try in ${seconds(wait)} s`);
      }
      if (this.stopped) break;
      await this.stopRunner();
    }
  }
  /**
   * Called by the safety net after an error nothing caught (Architect on #853). The error may
   * have left part of the agent dead with the process alive, which the Supervisor's watchdog
   * never sees, so the agent is torn down and built again through the same contained start.
   * Before the start is up, the start loop's next try rebuilds. Once up, the rebuild waits
   * `retryMs.min`, doubling with each rebuild to `retryMs.max`, so a repeating error cannot
   * spin; `STABLE_MS` up without an error resets the wait. Never rejects, never exits.
   */
  async recover() {
    if (this.stopped) return;
    this.contained = true;
    if (!this.up || this.recovering) return;
    this.recovering = true;
    try {
      const { min, max } = this.deps.retryMs ?? START_RETRY_MS;
      if (Date.now() - this.upAt >= STABLE_MS) this.rebuilds = 0;
      const wait = Math.min(min * 2 ** this.rebuilds, max);
      this.rebuilds++;
      this.rebuildWaits.push(wait);
      this.up = false;
      this.deps.log(`start: rebuilding after a contained error, in ${seconds(wait)} s`);
      await this.sleep(wait);
      if (this.stopped) return;
      await this.stopRunner();
      this.tries = 0;
      await this.run();
    } finally {
      this.recovering = false;
    }
  }
  /** Stops the retries and the agent. Never rejects. */
  async stop() {
    this.stopped = true;
    this.wakeSleep?.();
    await this.stopRunner();
  }
  sleep(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      this.wakeSleep = () => (clearTimeout(t), resolve());
    });
  }
  async stopRunner() {
    const r = this.runner;
    this.runner = void 0;
    if (!r) return;
    try {
      await r.stop();
    } catch (err) {
      this.deps.log(`start: agent did not stop cleanly (${describeBug(err)})`);
    }
  }
  /** Reads the options and the identity. Never throws. */
  plan() {
    const reasons = [];
    let config;
    try {
      config = this.deps.readOptions();
    } catch (err) {
      return { reasons: [`options: ${message(err)}`] };
    }
    if (config.hubId === UNPROVISIONED) return { config, reasons };
    try {
      return {
        config,
        identity: this.deps.loadIdentity(config.hubId, config.deviceCertificate),
        reasons
      };
    } catch (err) {
      reasons.push(`identity: ${message(err)}`);
      return { config, reasons };
    }
  }
  /** Builds and starts the agent from a plan. Never throws; sets the reasons. */
  async build(plan) {
    const log2 = this.deps.log;
    this.contained = false;
    this.planReasons = [...plan.reasons];
    this.buildReasons = [];
    const config = plan.config;
    if (!config) return;
    describeStart(config, plan.identity, log2);
    let cloud;
    if (config.cloudLink !== "device-broker" || !config.cloudEndpoint) {
      log2("cloud: no cloud_endpoint set; reporting to this log only");
      cloud = this.deps.logLink();
    } else if (plan.identity?.status !== "ready") {
      log2("cloud: cloud_endpoint is set but the identity is not ready; reporting to this log only");
      cloud = this.deps.logLink();
    } else {
      try {
        cloud = this.deps.brokerLink(config, plan.identity);
      } catch (err) {
        this.buildReasons.push(`cloud: link not built (${describeBug(err)})`);
        log2(`cloud: link not built (${describeBug(err)}); reporting to this log only`);
        cloud = this.deps.logLink();
      }
    }
    let runner;
    try {
      runner = this.deps.agent(config, cloud);
      this.runner = runner;
      await runner.start();
    } catch (err) {
      this.buildReasons.push(`agent: not started (${describeBug(err)})`);
      await this.stopRunner();
      if (!runner)
        await Promise.resolve().then(() => cloud.close()).catch(() => {
        });
    }
  }
};
function same(a, b) {
  return a.length === b.length && a.every((r, i) => r === b[i]);
}
var seconds = (ms) => Math.round(ms / 1e3);
function describeStart(config, identity, log2) {
  if (config.hubId === UNPROVISIONED) {
    log2("identity: no hub_id set; no key made (test install)");
  } else if (identity) {
    log2(
      `identity: key ${shortFingerprint(identity.keyFingerprint)} (sha256 ${identity.keyFingerprint})`
    );
    if (identity.status === "ready") log2(`identity: ready for ${identity.hubId}`);
    else {
      log2(
        `identity: ${identity.created ? "made a new key" : "key exists"}; no device_certificate yet`
      );
      log2(
        `identity: register this request for ${identity.hubId}, then paste the certificate into the options`
      );
      for (const line of identity.csrPem.trimEnd().split("\n")) log2(`csr: ${line}`);
    }
  }
  log2(`actions: ${config.allowActions ? "on (allow_actions)" : "off"}`);
  const onOff = (on, option) => on ? `on (${option})` : "off";
  const context = onOff(config.contextOn, "home_context");
  const wide = onOff(config.wideContextOn, "bench_wide_context");
  const entityActions = onOff(config.entityActOn, "home_actions");
  const devicesList = onOff(config.devicesListOn, "home_devices_list");
  log2(
    `context: ${context}; wide: ${wide}; entity actions: ${entityActions}; devices list: ${devicesList}`
  );
  log2(`report every ${config.reportEveryMinutes} min`);
}
function installSafetyNet(proc, log2, onContained = () => {
}) {
  const seen = { count: 0 };
  const contain = (what, err) => {
    seen.count++;
    log2(`contained: ${what} ${describeBug(err)}; the App stays up`);
    try {
      onContained();
    } catch {
    }
  };
  proc.on("uncaughtException", (err) => contain("uncaught", err));
  proc.on("unhandledRejection", (reason) => contain("unhandled rejection", reason));
  return seen;
}

// src/main.ts
var LINK_DIR = "/data/link";
var log = (msg) => console.log(`${(/* @__PURE__ */ new Date()).toISOString()} ${msg}`);
installSafetyNet(process, log, () => void start.recover());
var start = new AppStart({
  readOptions: () => readOptions(),
  loadIdentity: (hubId, certificate) => loadIdentity(IDENTITY_DIR, hubId, certificate),
  // The key stays in IDENTITY_DIR: the link reads it there at each connect and hands it to
  // TLS only.
  brokerLink: (config, identity) => new DeviceBrokerLink({
    hubId: identity.hubId,
    host: config.cloudEndpoint,
    identityDir: IDENTITY_DIR,
    certificatePem: identity.certificatePem,
    dataDir: LINK_DIR,
    log,
    actionsOn: config.allowActions,
    contextOn: config.contextOn,
    wideContextOn: config.wideContextOn,
    entityActOn: config.entityActOn,
    devicesListOn: config.devicesListOn,
    reportEveryS: config.reportEveryMinutes * 60
  }),
  logLink: () => new LogCloudLink(log),
  agent: (config, cloud) => new Agent({
    hubId: config.hubId,
    core: new CoreAdapter({ env: process.env, log }),
    supervisor: new SupervisorClient(process.env),
    cloud,
    unlistedPath: config.unlistedSafetySensors,
    actionsOn: config.allowActions,
    contextOn: config.contextOn,
    entityActOn: config.entityActOn,
    // Only the real link answers commands; its one rule decides the wide read.
    wideOn: () => cloud instanceof DeviceBrokerLink && cloud.wideNow(),
    shadowEveryMs: config.reportEveryMinutes * 6e4,
    log
  }),
  log
});
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    log(`received ${signal}, stopping`);
    void start.stop().finally(() => process.exit(0));
  });
}
void start.run();
