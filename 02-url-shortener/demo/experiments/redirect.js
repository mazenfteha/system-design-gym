// k6 load test: 20 visitors open random short links for 30 seconds.
// Run it from the demo folder and name the result file:
//   k6 run -e OUT=experiments/01-index/without-index.json experiments/redirect.js
import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3001";
const FIRST_ID = 1000000;
const LINKS = 1000000;
const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const options = {
  vus: 20,
  duration: "30s",
  discardResponseBodies: true,
  summaryTrendStats: ["med", "p(95)", "p(99)", "max"],
};

function toBase62(n) {
  let code = "";
  while (n > 0) {
    code = ALPHABET[n % 62] + code;
    n = Math.floor(n / 62);
  }
  return code;
}

export default function () {
  const id = FIRST_ID + Math.floor(Math.random() * LINKS);
  const res = http.get(`${BASE_URL}/${toBase62(id)}`, {
    redirects: 0, // measure our server, not the destination website
    tags: { name: "GET /{short_code}" }, // one metric, not one per link
  });
  check(res, {
    "redirects to the right page": (r) =>
      r.status === 302 &&
      r.headers["Location"] === `https://www.example.com/articles/${id}`,
  });
}

export function handleSummary(data) {
  const time = data.metrics.http_req_duration.values;
  const round = (n) => Math.round(n * 100) / 100;
  const result = {
    requests: data.metrics.http_reqs.values.count,
    requests_per_second: round(data.metrics.http_reqs.values.rate),
    p50_ms: round(time["med"]),
    p95_ms: round(time["p(95)"]),
    p99_ms: round(time["p(99)"]),
    max_ms: round(time["max"]),
    error_percent: round((1 - data.metrics.checks.values.rate) * 100),
  };
  const json = JSON.stringify(result, null, 2) + "\n";
  const output = { stdout: `\n${json}` };
  if (__ENV.OUT) output[__ENV.OUT] = json;
  return output;
}
