# Demo 9.4 — Pull Requests. Builds a throwaway sandbox git repo with a seed
# history and a real `origin` on GitHub, so the lecture screencasts have a live
# repo to open PRs against. Nothing here needs ANTHROPIC_API_KEY: the demo is
# driven interactively through Claude Code, not an API script.
#
# The repo is created for you: with `gh auth login` done, the first `make
# sandbox` creates the public repo <your-login>/pr-demo-9-4 and every later run
# reuses it (`main` there gets force-pushed). Without gh login every target is
# fully local. To record into another repo: GH_DEMO_REPO=owner/repo make sandbox

.PHONY: sandbox rules perms reset clean cleanup-prs test

# SC#1 — base repo + feat/token-refresh (pushed + demo issue); no PR rules yet.
sandbox:
	bash setup.sh sandbox

# SC#2 — sandbox + PR template + `## Pull requests` in CLAUDE.md + fix-issue
#        skill + a 2nd branch feat/rate-limit (for the contrasting "second PR").
rules:
	bash setup.sh rules

# SC#3 — sandbox + .claude/settings.json (allow gh pr create / ask gh pr merge).
perms:
	bash setup.sh perms

# Rebuild a clean base sandbox from scratch (between takes).
reset: clean sandbox

# Remove the local sandbox/ (leaves the remote demo repo alone).
clean:
	rm -rf sandbox

# Close demo PRs + delete remote demo branches in the demo repo (no-op without one).
cleanup-prs:
	bash cleanup.sh

# Run the token tests inside the sandbox (green on every branch).
test:
	cd sandbox/src && python3 -m unittest discover -s tests
