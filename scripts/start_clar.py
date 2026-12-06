"""Unified launcher for CLAR (Next.js 16 Pro UI + FastAPI backend).

Starts FastAPI on an internal loopback port (CLAR_API_PORT, default 8080/8081)
and Next.js on PORT/CLAR_PORT (default 8000) so UI routes, /api/*, /docs,
/openapi.json, and /health all serve from one unified origin.
"""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"

PUBLIC_PORT = os.environ.get("PORT") or os.environ.get("CLAR_PORT") or "8000"
PUBLIC_HOST = os.environ.get("CLAR_HOST") or (
    "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"
)
DEFAULT_API_PORT = "8081" if PUBLIC_PORT == "8080" else "8080"
INTERNAL_API_PORT = os.environ.get("CLAR_API_PORT") or DEFAULT_API_PORT
BACKEND_URL = f"http://127.0.0.1:{INTERNAL_API_PORT}"


def wait_for_health(url: str, timeout: float = 30.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2.0) as res:
                if res.status == 200:
                    return True
        except Exception:
            time.sleep(0.3)
    return False


def _load_dotenv_defaults(env: dict[str, str], path: Path) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        key = k.strip()
        val = v.strip().strip('"').strip("'")
        if key and key not in env and val:
            env[key] = val


def main() -> int:
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    _load_dotenv_defaults(env, ROOT / ".env")
    _load_dotenv_defaults(env, FRONTEND_DIR / ".env.local")
    env["BACKEND_URL"] = BACKEND_URL
    if not os.environ.get("PORT"):
        env.setdefault("NEXT_DIST_DIR", ".next-clar")
    dist_dir = env.get("NEXT_DIST_DIR") or ".next"

    uvicorn_exe = ROOT / ".venv" / "Scripts" / "uvicorn.exe"
    if uvicorn_exe.exists():
        uvicorn_cmd = [
            str(uvicorn_exe),
            "backend.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            INTERNAL_API_PORT,
        ]
    else:
        uvicorn_cmd = [
            sys.executable,
            "-m",
            "uvicorn",
            "backend.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            INTERNAL_API_PORT,
        ]

    next_bin = FRONTEND_DIR / "node_modules" / "next" / "dist" / "bin" / "next"
    if next_bin.exists():
        next_cmd = [
            "node",
            str(next_bin),
            "start",
            "-p",
            PUBLIC_PORT,
            "-H",
            PUBLIC_HOST,
        ]
    else:
        npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
        next_cmd = [
            npm_cmd,
            "run",
            "start",
            "--",
            "-p",
            PUBLIC_PORT,
            "-H",
            PUBLIC_HOST,
        ]

    dist_path = FRONTEND_DIR / dist_dir
    routes_manifest = dist_path / "routes-manifest.json"
    build_id = dist_path / "BUILD_ID"
    needs_build = not (
        build_id.is_file()
        and routes_manifest.is_file()
        and f"{BACKEND_URL}/api/" in routes_manifest.read_text(encoding="utf-8")
    )
    if needs_build and os.environ.get("CLAR_SKIP_BUILD") != "1":
        npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
        print(
            f"Building CLAR UI into {dist_dir} for {BACKEND_URL}...",
            flush=True,
        )
        build_res = subprocess.run(
            [npm_cmd, "run", "build"],
            cwd=str(FRONTEND_DIR),
            env=env,
        )
        if build_res.returncode != 0:
            print("Failed to build Next.js frontend.", file=sys.stderr)
            return build_res.returncode

    api_proc = subprocess.Popen(uvicorn_cmd, cwd=str(ROOT), env=env)
    if not wait_for_health(f"{BACKEND_URL}/api/health", timeout=30.0):
        api_proc.terminate()
        print("Failed to start FastAPI backend.", file=sys.stderr)
        return 1

    ui_proc = subprocess.Popen(next_cmd, cwd=str(FRONTEND_DIR), env=env)

    print(
        f"CLAR combined stack running at http://{PUBLIC_HOST}:{PUBLIC_PORT} "
        f"(internal API at {BACKEND_URL})",
        flush=True,
    )

    def shutdown(*_args: object) -> None:
        for proc in (ui_proc, api_proc):
            if proc.poll() is None:
                proc.terminate()

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)

    try:
        while True:
            if api_proc.poll() is not None or ui_proc.poll() is not None:
                break
            time.sleep(0.5)
    finally:
        shutdown()
        for proc in (ui_proc, api_proc):
            try:
                proc.wait(timeout=5)
            except Exception:
                proc.kill()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
