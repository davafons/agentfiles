#!/usr/bin/make -f
# Agent configuration, installed with GNU Stow: one profile per machine, the same names as dotfiles.

ROOT := $(patsubst %/,%,$(dir $(abspath $(lastword $(MAKEFILE_LIST)))))
PROFILE ?= $(shell hostname -s)
PROFILE_FILE := $(ROOT)/profiles/$(PROFILE).mk
STOW := stow --no-folding

ifneq ($(wildcard $(PROFILE_FILE)),)
include $(PROFILE_FILE)
endif

PACKAGES ?= $(PROFILE_PACKAGES)
TESTS := $(wildcard $(ROOT)/bin/tests/test_*.py)

.PHONY: help plan install uninstall doctor check skills-sync tools-status list-profiles check-profile
.DEFAULT_GOAL := help

help:
	@echo "Usage: make TARGET [PROFILE=name] [PACKAGES=\"agents claude ...\"]"
	@echo "  plan           Preview the Stow links of a profile"
	@echo "  install        Link a profile, its skills and the yuke-rust state"
	@echo "  uninstall      Remove the links of a profile"
	@echo "  doctor         Check the profile, the skill links and the harness settings"
	@echo "  check          Run the shell checks and the tests"
	@echo "  skills-sync    Link the skills and refresh the provider skills"
	@echo "  tools-status   Show the versions of the agent-facing CLIs"
	@echo "  list-profiles  List the profiles"
	@echo "Profile $(PROFILE): $(PACKAGES)"

plan: check-profile
	@set -eu; for package in $(PACKAGES); do $(STOW) -n -v -d "$(ROOT)" -t "$(HOME)" "$$package"; done

install: check-profile
	@set -eu; for package in $(PACKAGES); do echo "Installing $$package..."; $(STOW) -R -v -d "$(ROOT)" -t "$(HOME)" "$$package"; done
	@case " $(PACKAGES) " in *" agents "*) "$(ROOT)/bin/bin/agent-skills" link ;; esac
	@case " $(PACKAGES) " in *" yuke-rust "*) python3 -B "$(ROOT)/yuke-rust/scripts/setup-state.py" ;; esac

uninstall: check-profile
	@set -eu; for package in $(PACKAGES); do $(STOW) -v -d "$(ROOT)" -t "$(HOME)" -D "$$package"; done

doctor: check-profile
	@case " $(PACKAGES) " in *" agents "*) "$(ROOT)/bin/bin/agent-skills" check && "$(ROOT)/bin/bin/agent-doctor" ;; esac
	@echo "Profile '$(PROFILE)' is valid."

check:
	@shellcheck "$(ROOT)"/bin/bin/*-mcp "$(ROOT)/bin/bin/playwright-cli" "$(ROOT)/bin/bin/agent-skills" \
		"$(ROOT)/agents/.agents/davstack/skills/show-me-your-work/scripts/log.sh"
	@cd "$(ROOT)" && python3 -B -m unittest -v $(patsubst $(ROOT)/%,%,$(TESTS))

skills-sync:
	@"$(ROOT)/bin/bin/agent-skills" sync

tools-status:
	@"$(ROOT)/bin/bin/agent-skills" status

list-profiles:
	@for profile in "$(ROOT)"/profiles/*.mk; do name="$${profile##*/}"; echo "$${name%.mk}"; done

check-profile:
	@command -v stow >/dev/null || { echo "GNU Stow is missing: brew install stow" >&2; exit 1; }
	@test -f "$(PROFILE_FILE)" || { echo "Unknown profile '$(PROFILE)'. Run 'make list-profiles'." >&2; exit 1; }
