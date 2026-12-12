#!/usr/bin/make -f
# make install, make doctor and make check, for this machine's profile or PROFILE=name.

ROOT := $(patsubst %/,%,$(dir $(abspath $(lastword $(MAKEFILE_LIST)))))
PROFILE ?= $(shell hostname -s)
AGENTFILES := "$(ROOT)/bin/agentfiles"

.PHONY: all help deps install doctor check sync status
.DEFAULT_GOAL := help

help:
	@echo "make deps      Install the Homebrew tools in the Brewfile"
	@echo "make install   Link the profile's parts into the home folder (PROFILE=$(PROFILE))"
	@echo "make doctor    Report where the home folder and the harnesses differ from agentfiles"
	@echo "make check     Run the tests and lints"
	@echo "make sync      Refresh the skills that CLIs such as wariwari ship"
	@echo "make status    Show the versions of those CLIs"

all: check

deps:
	@brew bundle --file "$(ROOT)/Brewfile"

install:
	@$(AGENTFILES) install --profile "$(PROFILE)"

doctor:
	@$(AGENTFILES) check --profile "$(PROFILE)"

check:
	@shellcheck "$(ROOT)"/mcp/*-mcp "$(ROOT)/mcp/mcp-credential" "$(ROOT)/bin/playwright-cli"
	@cd "$(ROOT)" && python3 -B -m unittest discover -s tests

sync:
	@$(AGENTFILES) sync

status:
	@$(AGENTFILES) status
