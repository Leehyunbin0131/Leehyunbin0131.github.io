#!/usr/bin/env bash
set -euo pipefail

# Self-contained lifecycle, health, HTTP verification, and cleanup helper for
# Hyunbin's Tech Blog (leehyunbin0131-blog).
#
# Scratch runtime state lives in:  /tmp/verify-blog-run-<run-id>/   (removed by cleanup)
# Proof artifacts live in:         /tmp/verify-blog-evidence/<run-id>/  (preserved by cleanup)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null || (cd "$SCRIPT_DIR/../../../.." && pwd))"
RUN_PREFIX="/tmp/verify-blog-run-"
EVIDENCE_BASE="/tmp/verify-blog-evidence"

die() {
  echo "error: $*" >&2
  exit 1
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "missing required command: $1"
}

pick_free_port() {
  node -e '
    const net = require("node:net");
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      console.log(addr.port);
      srv.close();
    });
  '
}

count_dist_posts() {
  node -e '
    const fs = require("node:fs");
    const path = require("node:path");
    const dist = path.join(process.argv[1], "dist");
    if (!fs.existsSync(dist)) { console.log(0); process.exit(0); }
    const out = [];
    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else out.push(path.relative(dist, full).split(path.sep).join("/"));
      }
    }
    walk(dist);
    const posts = out.filter(
      f =>
        f.endsWith("/index.html") &&
        f.startsWith("posts/") &&
        f !== "posts/index.html" &&
        !/^posts\/\d+\/index\.html$/.test(f)
    );
    console.log(posts.length);
  ' "$REPO_ROOT"
}

resolve_run_id() {
  local requested="${1:-${VERIFY_BLOG_RUN:-}}"
  if [[ -n "$requested" ]]; then
    echo "$requested"
    return 0
  fi

  shopt -s nullglob
  local dirs=("${RUN_PREFIX}"*)
  shopt -u nullglob

  if [[ "${#dirs[@]}" -eq 0 ]]; then
    die "no active verify-blog runs found under ${RUN_PREFIX}*; pass --run <run-id> or run 'launch' first"
  elif [[ "${#dirs[@]}" -eq 1 ]]; then
    local only="${dirs[0]#"${RUN_PREFIX}"}"
    echo "note: auto-selected sole active run: $only" >&2
    echo "$only"
    return 0
  else
    echo "error: multiple active runs exist; pass --run <run-id> or set VERIFY_BLOG_RUN:" >&2
    for d in "${dirs[@]}"; do
      echo "  - ${d#"${RUN_PREFIX}"}" >&2
    done
    exit 1
  fi
}

state_file_for() {
  local run_id="$1"
  echo "${RUN_PREFIX}${run_id}/state.json"
}

pid_matches_preview() {
  local pid="$1"
  local port="$2"
  kill -0 "$pid" 2>/dev/null || return 1
  local args
  args="$(ps -p "$pid" -o args= 2>/dev/null || true)"
  [[ "$args" == *"astro"* && "$args" == *"preview"* && "$args" == *"--port $port"* ]]
}

wait_until_usable() {
  local pid="$1"
  local base_url="$2"
  local deadline=$((SECONDS + 25))

  while (( SECONDS < deadline )); do
    if ! kill -0 "$pid" 2>/dev/null; then
      return 1
    fi

    local home_body search_body pf_json pf_count
    home_body="$(curl -fsS --max-time 2 "${base_url}/" 2>/dev/null || true)"
    if [[ "$home_body" != *"Hyunbin&#39;s Tech Blog"* && "$home_body" != *"Hyunbin's Tech Blog"* ]]; then
      sleep 0.3
      continue
    fi

    search_body="$(curl -fsS --max-time 2 "${base_url}/search/" 2>/dev/null || true)"
    if [[ "$search_body" != *'id="pagefind-search"'* || "$search_body" == *"DEV mode Warning!"* ]]; then
      sleep 0.3
      continue
    fi

    pf_json="$(curl -fsS --max-time 2 "${base_url}/pagefind/pagefind-entry.json" 2>/dev/null || true)"
    pf_count="$(printf '%s' "$pf_json" | jq -r '.languages.ko.page_count // 0' 2>/dev/null || echo 0)"
    if [[ "$pf_count" =~ ^[0-9]+$ ]] && (( pf_count >= 1 )); then
      echo "$pf_count"
      return 0
    fi

    sleep 0.3
  done
  return 1
}

cmd_launch() {
  require_cmd node
  require_cmd pnpm
  require_cmd curl
  require_cmd jq

  local run_id=""
  local port=""
  local skip_build="false"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run)
        [[ $# -ge 2 ]] || die "--run requires a value"
        run_id="$2"
        shift 2
        ;;
      --port)
        [[ $# -ge 2 ]] || die "--port requires a value"
        port="$2"
        shift 2
        ;;
      --skip-build)
        skip_build="true"
        shift
        ;;
      *)
        die "unknown launch flag: $1"
        ;;
    esac
  done

  if [[ -z "$run_id" ]]; then
    run_id="$(date +%Y%m%d-%H%M%S)-$$"
  fi
  [[ "$run_id" =~ ^[A-Za-z0-9._-]+$ ]] || die "invalid run-id: $run_id"

  local run_dir="${RUN_PREFIX}${run_id}"
  local evidence_dir="${EVIDENCE_BASE}/${run_id}"
  [[ ! -e "$run_dir" ]] || die "run already exists: $run_dir (clean it up or choose another --run)"

  if [[ -z "$port" ]]; then
    port="$(pick_free_port)"
  fi
  [[ "$port" =~ ^[0-9]+$ ]] || die "invalid port: $port"

  mkdir -p "$run_dir" "$evidence_dir"

  local build_log="${run_dir}/build.log"
  if [[ "$skip_build" == "true" ]]; then
    [[ -f "${REPO_ROOT}/dist/index.html" ]] || {
      rm -rf "$run_dir"
      die "--skip-build requested, but dist/index.html is missing; run without --skip-build"
    }
    [[ -f "${REPO_ROOT}/dist/pagefind/pagefind-entry.json" ]] || {
      rm -rf "$run_dir"
      die "--skip-build requested, but dist/pagefind/pagefind-entry.json is missing; run without --skip-build"
    }
  else
    echo "building site (pnpm build)..." >&2
    if ! (cd "$REPO_ROOT" && pnpm build >"$build_log" 2>&1); then
      echo "pnpm build failed (last 40 lines of $build_log):" >&2
      tail -n 40 "$build_log" >&2 || true
      rm -rf "$run_dir"
      exit 1
    fi
  fi

  local astro_bin="${REPO_ROOT}/node_modules/.bin/astro"
  [[ -x "$astro_bin" ]] || {
    rm -rf "$run_dir"
    die "astro binary not found at $astro_bin; run pnpm install"
  }

  local server_log="${run_dir}/server.log"
  local base_url="http://127.0.0.1:${port}"

  local pid
  pid="$(node -e '
    const fs = require("node:fs");
    const { spawn } = require("node:child_process");
    const [astroBin, repoRoot, port, logPath] = process.argv.slice(1);
    const out = fs.openSync(logPath, "a");
    const child = spawn(astroBin, ["preview", "--ignore-lock", "--host", "127.0.0.1", "--port", port], {
      cwd: repoRoot,
      detached: true,
      stdio: ["ignore", out, out],
    });
    child.unref();
    console.log(child.pid);
  ' "$astro_bin" "$REPO_ROOT" "$port" "$server_log")"
  [[ "$pid" =~ ^[0-9]+$ ]] || {
    rm -rf "$run_dir"
    die "failed to capture astro preview PID"
  }

  local pf_count
  if ! pf_count="$(wait_until_usable "$pid" "$base_url")"; then
    echo "server failed usability checks within timeout; server log:" >&2
    cat "$server_log" >&2 || true
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    sleep 0.5
    kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
    rm -rf "$run_dir"
    exit 1
  fi

  local git_head git_dirty built_at
  git_head="$(git -C "$REPO_ROOT" rev-parse HEAD 2>/dev/null || echo unknown)"
  git_dirty="$(git -C "$REPO_ROOT" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  built_at="$(date -Iseconds)"

  jq -n \
    --arg runId "$run_id" \
    --argjson pid "$pid" \
    --argjson port "$port" \
    --arg baseUrl "$base_url" \
    --arg repoRoot "$REPO_ROOT" \
    --arg gitHead "$git_head" \
    --argjson gitDirtyCount "$git_dirty" \
    --arg builtAt "$built_at" \
    --argjson skipBuild "$skip_build" \
    --argjson pagefindPages "$pf_count" \
    --arg runDir "$run_dir" \
    --arg evidenceDir "$evidence_dir" \
    --arg serverLog "$server_log" \
    '{
      runId: $runId,
      pid: $pid,
      port: $port,
      baseUrl: $baseUrl,
      repoRoot: $repoRoot,
      gitHead: $gitHead,
      gitDirtyCount: $gitDirtyCount,
      builtAt: $builtAt,
      skipBuild: $skipBuild,
      pagefindPages: $pagefindPages,
      runDir: $runDir,
      evidenceDir: $evidenceDir,
      serverLog: $serverLog
    }' >"${run_dir}/state.json"

  cat "${run_dir}/state.json"
}

cmd_doctor() {
  require_cmd node
  require_cmd curl
  require_cmd jq

  local run_arg=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run)
        [[ $# -ge 2 ]] || die "--run requires a value"
        run_arg="$2"
        shift 2
        ;;
      *)
        die "unknown doctor flag: $1"
        ;;
    esac
  done

  local run_id state_file
  run_id="$(resolve_run_id "$run_arg")"
  state_file="$(state_file_for "$run_id")"
  [[ -f "$state_file" ]] || die "state file missing: $state_file"

  local pid port base_url expected_head evidence_dir
  pid="$(jq -r '.pid' "$state_file")"
  port="$(jq -r '.port' "$state_file")"
  base_url="$(jq -r '.baseUrl' "$state_file")"
  expected_head="$(jq -r '.gitHead' "$state_file")"
  evidence_dir="$(jq -r '.evidenceDir' "$state_file")"

  local ok="true"
  local proc_ok="false" rev_ok="false" home_ok="false" search_ok="false" pf_ok="false" ev_ok="false"

  if pid_matches_preview "$pid" "$port"; then
    proc_ok="true"
  else
    ok="false"
  fi

  local current_head
  current_head="$(git -C "$REPO_ROOT" rev-parse HEAD 2>/dev/null || echo unknown)"
  if [[ "$current_head" == "$expected_head" && -f "${REPO_ROOT}/dist/index.html" ]]; then
    rev_ok="true"
  else
    ok="false"
  fi

  local home_code home_body
  home_body="$(curl -sS --max-time 3 -w $'\n%{http_code}' "${base_url}/" 2>/dev/null || printf '\n000')"
  home_code="${home_body##*$'\n'}"
  if [[ "$home_code" == "200" && ( "$home_body" == *"Hyunbin&#39;s Tech Blog"* || "$home_body" == *"Hyunbin's Tech Blog"* ) ]]; then
    home_ok="true"
  else
    ok="false"
  fi

  local search_code search_body
  search_body="$(curl -sS --max-time 3 -w $'\n%{http_code}' "${base_url}/search/" 2>/dev/null || printf '\n000')"
  search_code="${search_body##*$'\n'}"
  if [[ "$search_code" == "200" && "$search_body" == *'id="pagefind-search"'* && "$search_body" != *"DEV mode Warning!"* ]]; then
    search_ok="true"
  else
    ok="false"
  fi

  local pf_body pf_count dist_posts
  dist_posts="$(count_dist_posts)"
  pf_body="$(curl -fsS --max-time 3 "${base_url}/pagefind/pagefind-entry.json" 2>/dev/null || true)"
  pf_count="$(printf '%s' "$pf_body" | jq -r '.languages.ko.page_count // -1' 2>/dev/null || echo -1)"
  if [[ "$pf_count" =~ ^[0-9]+$ ]] && (( pf_count == dist_posts && pf_count >= 1 )); then
    pf_ok="true"
  else
    ok="false"
  fi

  if [[ -d "$evidence_dir" && -w "$evidence_dir" ]]; then
    ev_ok="true"
  else
    ok="false"
  fi

  jq -n \
    --arg runId "$run_id" \
    --arg baseUrl "$base_url" \
    --argjson pid "$pid" \
    --argjson port "$port" \
    --arg expectedHead "$expected_head" \
    --arg currentHead "$current_head" \
    --argjson distPosts "$dist_posts" \
    --argjson pagefindPosts "$pf_count" \
    --arg evidenceDir "$evidence_dir" \
    --argjson healthy "$ok" \
    --argjson processOwned "$proc_ok" \
    --argjson revisionMatch "$rev_ok" \
    --argjson homeOk "$home_ok" \
    --argjson searchOk "$search_ok" \
    --argjson pagefindOk "$pf_ok" \
    --argjson evidenceDirWritable "$ev_ok" \
    '{
      healthy: $healthy,
      runId: $runId,
      baseUrl: $baseUrl,
      pid: $pid,
      port: $port,
      gitHead: { expected: $expectedHead, current: $currentHead, match: $revisionMatch },
      checks: {
        processOwned: $processOwned,
        revisionMatch: $revisionMatch,
        homeOk: $homeOk,
        searchOk: $searchOk,
        pagefindOk: $pagefindOk,
        evidenceDirWritable: $evidenceDirWritable
      },
      counts: {
        distPosts: $distPosts,
        pagefindPosts: $pagefindPosts
      },
      evidenceDir: $evidenceDir
    }'

  [[ "$ok" == "true" ]]
}

cmd_evidence_dir() {
  require_cmd jq
  local run_arg=""
  local feature=""

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run)
        [[ $# -ge 2 ]] || die "--run requires a value"
        run_arg="$2"
        shift 2
        ;;
      --feature)
        [[ $# -ge 2 ]] || die "--feature requires a value"
        feature="$2"
        shift 2
        ;;
      *)
        die "unknown evidence-dir flag: $1"
        ;;
    esac
  done

  local run_id state_file evidence_dir
  run_id="$(resolve_run_id "$run_arg")"
  state_file="$(state_file_for "$run_id")"
  if [[ -f "$state_file" ]]; then
    evidence_dir="$(jq -r '.evidenceDir' "$state_file")"
  else
    evidence_dir="${EVIDENCE_BASE}/${run_id}"
  fi

  local target="$evidence_dir"
  if [[ -n "$feature" ]]; then
    [[ "$feature" =~ ^[A-Za-z0-9._-]+$ ]] || die "invalid feature name: $feature"
    target="${evidence_dir}/${feature}"
  fi

  mkdir -p "$target"
  echo "$target"
}

cmd_check_http() {
  require_cmd node
  require_cmd jq

  local run_arg=""
  local feature="feeds-seo-and-og"

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run)
        [[ $# -ge 2 ]] || die "--run requires a value"
        run_arg="$2"
        shift 2
        ;;
      --feature)
        [[ $# -ge 2 ]] || die "--feature requires a value"
        feature="$2"
        shift 2
        ;;
      *)
        die "unknown check-http flag: $1"
        ;;
    esac
  done

  local run_id state_file base_url evidence_dir out_dir report_path
  run_id="$(resolve_run_id "$run_arg")"
  state_file="$(state_file_for "$run_id")"
  [[ -f "$state_file" ]] || die "state file missing: $state_file"
  base_url="$(jq -r '.baseUrl' "$state_file")"
  evidence_dir="$(jq -r '.evidenceDir' "$state_file")"
  out_dir="${evidence_dir}/${feature}"
  mkdir -p "$out_dir"
  report_path="${out_dir}/http-checks.json"

  node - "$base_url" "$report_path" <<'NODE'
const fs = require("node:fs");

const [baseUrl, reportPath] = process.argv.slice(2);

const checks = [
  { path: "/", status: 200, contentType: "text/html", includes: ["Hyunbin", "추천 글"] },
  { path: "/posts/", status: 200, contentType: "text/html", includes: ["안녕하세요, 블로그를 시작합니다"] },
  {
    path: "/posts/hello-world/",
    status: 200,
    contentType: "text/html",
    includes: ["katex", 'class="mermaid"', "giscus-container", "application/ld+json"],
  },
  { path: "/tags/", status: 200, contentType: "text/html", includes: ["astro", "blog"] },
  { path: "/tags/astro/", status: 200, contentType: "text/html", includes: ["안녕하세요, 블로그를 시작합니다"] },
  { path: "/archives/", status: 200, contentType: "text/html", includes: ["2026"] },
  { path: "/about/", status: 200, contentType: "text/html", includes: ["Hyunbin"] },
  {
    path: "/search/",
    status: 200,
    contentType: "text/html",
    includes: ['id="pagefind-search"', 'data-locale="ko"'],
    excludes: ["DEV mode Warning!"],
  },
  {
    path: "/rss.xml",
    status: 200,
    contentType: "xml",
    includes: ["<rss", "Hyunbin", "안녕하세요, 블로그를 시작합니다"],
  },
  {
    path: "/sitemap-index.xml",
    status: 200,
    contentType: "xml",
    includes: ["sitemap-0.xml"],
  },
  {
    path: "/sitemap-0.xml",
    status: 200,
    contentType: "xml",
    includes: ["https://leehyunbin0131.github.io/posts/hello-world/"],
  },
  {
    path: "/robots.txt",
    status: 200,
    contentType: "text/plain",
    includes: ["User-agent: *", "Sitemap: https://leehyunbin0131.github.io/sitemap-index.xml"],
  },
  { path: "/og.png", status: 200, contentType: "image/png", pngMagic: true, minBytes: 1000 },
  {
    path: "/posts/hello-world/index.png",
    status: 200,
    contentType: "image/png",
    pngMagic: true,
    minBytes: 1000,
  },
  {
    path: "/pagefind/pagefind-entry.json",
    status: 200,
    contentType: "application/json",
    jsonCheck: data => data?.languages?.ko?.page_count >= 1,
  },
  {
    path: "/this-route-does-not-exist-verify/",
    status: 404,
    contentType: "text/html",
    includes: ["404", "요청하신 페이지를 찾을 수 없습니다."],
  },
];

(async () => {
  const results = [];
  let allPassed = true;

  for (const spec of checks) {
    const url = `${baseUrl}${spec.path}`;
    const res = await fetch(url, { redirect: "manual" });
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = res.headers.get("content-type") ?? "";
    const errors = [];

    if (res.status !== spec.status) {
      errors.push(`expected status ${spec.status}, got ${res.status}`);
    }
    if (spec.contentType && !ct.toLowerCase().includes(spec.contentType)) {
      errors.push(`expected content-type containing ${spec.contentType}, got ${ct}`);
    }
    if (spec.minBytes && buf.length < spec.minBytes) {
      errors.push(`expected >= ${spec.minBytes} bytes, got ${buf.length}`);
    }
    if (spec.pngMagic) {
      const magic = buf.subarray(0, 8).toString("hex");
      if (magic !== "89504e470d0a1a0a") {
        errors.push(`invalid PNG signature: ${magic}`);
      }
    }
    if (spec.includes || spec.excludes || spec.jsonCheck) {
      const text = buf.toString("utf8");
      for (const needle of spec.includes ?? []) {
        if (!text.includes(needle)) errors.push(`missing expected text: ${needle}`);
      }
      for (const needle of spec.excludes ?? []) {
        if (text.includes(needle)) errors.push(`found forbidden text: ${needle}`);
      }
      if (spec.jsonCheck) {
        try {
          const parsed = JSON.parse(text);
          if (!spec.jsonCheck(parsed)) errors.push("jsonCheck returned false");
        } catch (err) {
          errors.push(`invalid JSON: ${err.message}`);
        }
      }
    }

    const passed = errors.length === 0;
    if (!passed) allPassed = false;
    results.push({
      path: spec.path,
      status: res.status,
      contentType: ct,
      bytes: buf.length,
      passed,
      errors,
    });
  }

  const report = {
    checkedAt: new Date().toISOString(),
    baseUrl,
    allPassed,
    total: results.length,
    passedCount: results.filter(r => r.passed).length,
    results,
  };

  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  console.log(JSON.stringify({ reportPath, allPassed, total: report.total, passedCount: report.passedCount }, null, 2));
  if (!allPassed) {
    for (const r of results.filter(x => !x.passed)) {
      console.error(`FAIL ${r.path}: ${r.errors.join("; ")}`);
    }
    process.exit(1);
  }
})();
NODE
}

cmd_cleanup() {
  require_cmd jq

  local run_arg=""
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --run)
        [[ $# -ge 2 ]] || die "--run requires a value"
        run_arg="$2"
        shift 2
        ;;
      *)
        die "unknown cleanup flag: $1"
        ;;
    esac
  done

  local run_id state_file run_dir
  run_id="$(resolve_run_id "$run_arg")"
  run_dir="${RUN_PREFIX}${run_id}"
  state_file="${run_dir}/state.json"
  [[ -f "$state_file" ]] || die "state file missing: $state_file"

  local pid port evidence_dir stopped="already_exited"
  pid="$(jq -r '.pid' "$state_file")"
  port="$(jq -r '.port' "$state_file")"
  evidence_dir="$(jq -r '.evidenceDir' "$state_file")"

  if pid_matches_preview "$pid" "$port"; then
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    local waited=0
    while kill -0 "$pid" 2>/dev/null && (( waited < 25 )); do
      sleep 0.2
      waited=$((waited + 1))
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
      stopped="killed_sigkill"
    else
      stopped="stopped_sigterm"
    fi
  elif kill -0 "$pid" 2>/dev/null; then
    die "refusing to kill PID $pid: process command no longer matches astro preview on port $port"
  fi

  # Remove only scratch runtime state; NEVER touch evidenceDir.
  rm -rf "$run_dir"

  local ev_exists="false" ev_files=0
  if [[ -d "$evidence_dir" ]]; then
    ev_exists="true"
    ev_files="$(find "$evidence_dir" -type f | wc -l | tr -d ' ')"
  fi

  jq -n \
    --arg runId "$run_id" \
    --argjson pid "$pid" \
    --argjson port "$port" \
    --arg processState "$stopped" \
    --arg removedRunDir "$run_dir" \
    --arg evidenceDir "$evidence_dir" \
    --argjson evidencePreserved "$ev_exists" \
    --argjson evidenceFileCount "$ev_files" \
    '{
      runId: $runId,
      pid: $pid,
      port: $port,
      processState: $processState,
      removedRunDir: $removedRunDir,
      evidenceDir: $evidenceDir,
      evidencePreserved: $evidencePreserved,
      evidenceFileCount: $evidenceFileCount
    }'
}

usage() {
  cat <<'EOF'
Usage: verify-blog.sh <command> [options]

Commands:
  launch       [--run <id>] [--port <port>] [--skip-build]
               Build (unless --skip-build), start isolated astro preview on 127.0.0.1,
               wait until /, /search/, and /pagefind/pagefind-entry.json are usable.
  doctor       [--run <id>]
               Read-only health check: PID ownership, git revision, /, /search/, Pagefind count, evidence dir.
  check-http   [--run <id>] [--feature <name>]
               Verify HTTP status, content types, feeds, sitemap, robots.txt, PNG OG images, and 404 page;
               writes JSON report into the persistent evidence directory.
  evidence-dir [--run <id>] [--feature <name>]
               Create and print the persistent evidence directory path (preserved by cleanup).
  cleanup      [--run <id>]
               Terminate only the PID started by this run and delete /tmp/verify-blog-run-<id>/;
               preserves /tmp/verify-blog-evidence/<id>/.
EOF
}

main() {
  local subcmd="${1:-}"
  shift || true
  case "$subcmd" in
    launch) cmd_launch "$@" ;;
    doctor) cmd_doctor "$@" ;;
    check-http) cmd_check_http "$@" ;;
    evidence-dir) cmd_evidence_dir "$@" ;;
    cleanup) cmd_cleanup "$@" ;;
    -h|--help|"") usage ;;
    *) die "unknown command: $subcmd" ;;
  esac
}

main "$@"
