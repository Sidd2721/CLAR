# CLAR Git Repository History (Commits, Branches, Pulls & Merges)

- **Repository:** `https://github.com/Sidd2721/CLAR`
- **Repository Holder / Author Identity:** `Av27 (Avadut) <avadutsakpal6428@gmail.com>` (`Sidd2721`)
- **Primary Branch:** `main`

---

## 1. Branch & Merge Topology

```mermaid
flowchart LR
    Init["4760253 Initial commit<br/>(origin/main)"] --> M1["3eb8e83 Merge 'master' into main"]
    Base["2b36893..4eff816<br/>(master, frontend-pro-ui)"] --> M1
    M1 --> B1["40a0e52 feat/backend-engine-api"]
    M1 --> B2["9b2493f feat/frontend-ui"]
    M1 --> B3["c8a4f74 docs/architecture-and-problem-statement"]
    M1 --> M2["13c1dc3 Merge 'feat/backend-engine-api' into main"]
    B1 --> M2
    M2 --> M3["0c668ae Merge 'feat/frontend-ui' into main"]
    B2 --> M3
    M3 --> M4["01f5134 Merge 'docs/architecture-and-problem-statement' into main"]
    B3 --> M4
    M4 --> B4["e52831e docs/git-log"]
    B4 --> M5["2ed971f Merge 'docs/git-log' into main"]
    M4 --> M5
    M5 --> B5["99dc203 fix/ci-backend-tests"]
    B5 --> M6["9965a3e Merge 'fix/ci-backend-tests' into main"]
    M5 --> M6
```

---

## 2. Active Branches

```text
  docs/architecture-and-problem-statement
  docs/git-log
  feat/backend-engine-api
  feat/frontend-ui
  fix/ci-backend-tests
  frontend-pro-ui
* main
  master
  remotes/origin/HEAD -> origin/main
  remotes/origin/main
```

---

## 3. Actual `git log --all --graph --decorate --oneline`

```text
*   9965a3e (HEAD -> main) Merge branch 'fix/ci-backend-tests' into main: green CI backend pytest suite
|\  
| * 99dc203 (fix/ci-backend-tests) fix(ci): target active v1.0.0 backend test suite and fix canonical API test assertions
|/  
*   2ed971f (origin/main, origin/HEAD) Merge branch 'docs/git-log' into main: record git commit, branch and merge history
|\  
| * e52831e (origin/docs/git-log, docs/git-log) docs(git): add repository branch, pull, merge and commit history log
|/  
*   01f5134 Merge branch 'docs/architecture-and-problem-statement' into main: problem statement, structure docs & diagrams
|\  
| * c8a4f74 (origin/docs/architecture-and-problem-statement, docs/architecture-and-problem-statement) docs: detailed problem statement, system structure, Mermaid diagrams and README
* |   0c668ae Merge branch 'feat/frontend-ui' into main: single-file UI (frontend/index.html) & Next.js updates
|\ \  
| * | 9b2493f (origin/feat/frontend-ui, feat/frontend-ui) feat(frontend): self-contained single-file UI (index.html), Next.js app and E2E specs
| |/  
* |   13c1dc3 Merge branch 'feat/backend-engine-api' into main: deterministic engine, 37-op API & tests
|\ \  
| |/  
|/|   
| * 40a0e52 (origin/feat/backend-engine-api, feat/backend-engine-api) feat(backend): deterministic 5-rule engine, 37-op FastAPI contract, CI and tests
|/  
*   3eb8e83 Merge branch 'master' into main: integrate CLAR baseline history
|\  
| * 4eff816 (origin/master, origin/frontend-pro-ui, master, frontend-pro-ui) chore(deploy): document local-only JWT_SECRET_KEY in frontend/.env.example
| * 2da868e test(e2e): commit latest Playwright visual/page specs and config
| * 512298b feat(frontend): commit latest pages, components, and robots/icon assets
| * d5eac57 feat(backend): commit latest repository, router, and schema updates
| * 82b8683 test(e2e): add remaining a11y/visual specs, lighthouse config, and frontend env example
| * a0a57e2 docs: add architecture, API contract, decision engine, benchmarks, security, and deployment docs
| * 97e8f65 chore(deploy): add Dockerfiles, production-parity compose, render.yaml, env examples, and templates
| * 4c76dc8 test(e2e): add Playwright E2E suite and screenshots
| * 6ad3487 feat(frontend): add new app pages, components, OpenAPI types, and PWA manifest
| * f19a9ae feat(backend): add alembic migrations, benchmarks, routers, and tests
| * e5b60ec fix(auth): add APP_ENV, DB user find-or-create, and clean .env.example
| * adf1fb4 fix(auth): secure config, standardize JWT/auth endpoints, and update login UI
| * 2b36893 chore: baseline CLAR repository
* 4760253 Initial commit
```

---

## 4. Commit Attribution Log (`git log --all --format="%h | %ad | %an <%ae> | %s" --date=short`)

```text
9965a3e | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'fix/ci-backend-tests' into main: green CI backend pytest suite
99dc203 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | fix(ci): target active v1.0.0 backend test suite and fix canonical API test assertions
2ed971f | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'docs/git-log' into main: record git commit, branch and merge history
e52831e | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | docs(git): add repository branch, pull, merge and commit history log
01f5134 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'docs/architecture-and-problem-statement' into main: problem statement, structure docs & diagrams
0c668ae | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'feat/frontend-ui' into main: single-file UI (frontend/index.html) & Next.js updates
13c1dc3 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'feat/backend-engine-api' into main: deterministic engine, 37-op API & tests
c8a4f74 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | docs: detailed problem statement, system structure, Mermaid diagrams and README
9b2493f | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(frontend): self-contained single-file UI (index.html), Next.js app and E2E specs
40a0e52 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(backend): deterministic 5-rule engine, 37-op FastAPI contract, CI and tests
3eb8e83 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Merge branch 'master' into main: integrate CLAR baseline history
4760253 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | Initial commit
4eff816 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | chore(deploy): document local-only JWT_SECRET_KEY in frontend/.env.example
2da868e | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | test(e2e): commit latest Playwright visual/page specs and config
512298b | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(frontend): commit latest pages, components, and robots/icon assets
d5eac57 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(backend): commit latest repository, router, and schema updates
82b8683 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | test(e2e): add remaining a11y/visual specs, lighthouse config, and frontend env example
a0a57e2 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | docs: add architecture, API contract, decision engine, benchmarks, security, and deployment docs
97e8f65 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | chore(deploy): add Dockerfiles, production-parity compose, render.yaml, env examples, and templates
4c76dc8 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | test(e2e): add Playwright E2E suite and screenshots
6ad3487 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(frontend): add new app pages, components, OpenAPI types, and PWA manifest
f19a9ae | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | feat(backend): add alembic migrations, benchmarks, routers, and tests
e5b60ec | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | fix(auth): add APP_ENV, DB user find-or-create, and clean .env.example
adf1fb4 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | fix(auth): secure config, standardize JWT/auth endpoints, and update login UI
2b36893 | 2026-12-06 | Av27 (Avadut) <avadutsakpal6428@gmail.com> | chore: baseline CLAR repository
```
