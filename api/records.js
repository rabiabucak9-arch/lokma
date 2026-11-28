const { createHash, timingSafeEqual } = require("node:crypto");

const mealNames = ["breakfast", "lunch", "dinner"];
const storeKey = "lokma:records:v2";
const daySeconds = 86400;
const redisUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const acceptRecord = `
  if redis.call('EXISTS', KEYS[1]) == 1 then return 1 end
  local count = redis.call('INCR', KEYS[2])
  if count == 1 then redis.call('EXPIRE', KEYS[2], 60) end
  if count > 10 then return 0 end
  redis.call('SET', KEYS[1], 1, 'EX', ARGV[1])
  redis.call('ZADD', KEYS[3], ARGV[2], ARGV[3])
  redis.call('ZREMRANGEBYSCORE', KEYS[3], '-inf', ARGV[4])
  redis.call('ZREMRANGEBYRANK', KEYS[3], 0, -501)
  redis.call('EXPIRE', KEYS[3], ARGV[1])
  return 1
`;

async function redis(command) {
  const response = await fetch(redisUrl, {
    method: "POST",
    headers: { Authorization: "Bearer " + redisToken, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error("Storage unavailable");
  const data = await response.json();
  if (data.error) throw new Error("Storage unavailable");
  return data.result;
}

function same(a, b) {
  const digest = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

module.exports = async function records(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const { LOKMA_ADMIN_USER, LOKMA_ADMIN_PASSWORD } = process.env;
  if (req.method === "HEAD") return res.status(redisUrl && redisToken && LOKMA_ADMIN_USER && LOKMA_ADMIN_PASSWORD?.length >= 20 ? 204 : 503).end();
  if (!LOKMA_ADMIN_USER || !LOKMA_ADMIN_PASSWORD || LOKMA_ADMIN_PASSWORD.length < 20) return res.status(503).json({ error: "setup" });

  if (req.method === "GET") {
    const expected = "Basic " + Buffer.from(LOKMA_ADMIN_USER + ":" + LOKMA_ADMIN_PASSWORD).toString("base64");
    if (!same(req.headers.authorization || "", expected)) return res.status(401).json({ error: "auth" });
  } else if (req.method === "POST") {
    const origin = req.headers.origin;
    if (!origin || origin !== "https://" + req.headers.host) return res.status(403).end();
  } else {
    res.setHeader("Allow", "GET, HEAD, POST");
    return res.status(405).end();
  }

  if (!redisUrl || !redisToken) return res.status(503).json({ error: "setup" });
  const now = Date.now();
  const cutoff = now - 30 * daySeconds * 1000;
  try {
    if (req.method === "GET") {
      const items = await redis(["ZREVRANGEBYSCORE", storeKey, "+inf", "(" + cutoff, "LIMIT", 0, 500]);
      return res.status(200).json({ records: items.map((item) => JSON.parse(item)) });
    }

    const { id, name, totals } = req.body || {};
    const fullName = typeof name === "string" && name.trim().replace(/\s+/g, " ");
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id) ||
        !fullName || !fullName.includes(" ") || fullName.length > 80 ||
        !totals || mealNames.some((meal) => !Number.isFinite(totals[meal]) || totals[meal] < 0 || totals[meal] > 100000000)) {
      return res.status(400).json({ error: "invalid" });
    }
    const record = { id, name: fullName, received: new Date(now).toISOString(),
      totals: Object.fromEntries(mealNames.map((meal) => [meal, totals[meal]])) };
    const result = await redis(["EVAL", acceptRecord, 3, "lokma:record:v2:" + id, "lokma:rate", storeKey,
      30 * daySeconds, now, JSON.stringify(record), cutoff]);
    return res.status(result === 1 ? 201 : 429).json({ ok: result === 1 });
  } catch {
    return res.status(503).json({ error: "storage" });
  }
};
