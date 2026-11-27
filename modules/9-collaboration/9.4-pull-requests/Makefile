# Demo 9.4 — Pull Requests. Builds a throwaway sandbox git repo with a seed
# history and, when GH_DEMO_REPO is set, a real `origin` on GitHub, so the
# lecture screencasts have a live repo to open PRs against. Nothing here needs
# ANTHROPIC_API_KEY: the demo is driven interactively through Claude Code, not
# an API script.
#
# GH_DEMO_REPO has no default. Without it every target is fully local: no push,
# no `gh` call. To wire a remote, pass YOUR OWN throwaway repo (needs
# `gh auth login`, see README; `main` there gets force-pushed):
#   GH_DEMO_REPO=your-login/your-repo make sandbox

.PHONY: sandbox rules perms reset clean cleanup-prs test

# SC#1 — base repo + feat/token-refresh (pushed + demo issue with GH_DEMO_REPO); no PR rules yet.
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

# Close demo PRs + delete remote demo branches in GH_DEMO_REPO (no-op without it).
cleanup-prs:
	bash cleanup.sh

# Run the token tests inside the sandbox (green on every branch).
test:
	cd sandbox/src && python3 -m unittest discover -s tests
