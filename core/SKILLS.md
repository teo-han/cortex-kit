# Cortex Action Vocabulary

Cortex skills use a platform-agnostic action vocabulary. Each adapter
translates these actions into platform-specific tool calls. Skills never
reference platform-specific tool names directly.

## Core Actions

| Action | Description | Typical Platform Translation |
|---|---|---|
| `read file` | Read the contents of a file | read, view_file, Read |
| `create file` | Write a new file | write, write_to_file, Write |
| `edit file` | Modify an existing file | edit, replace_file_content, Edit, apply_patch |
| `run shell` | Execute a shell command | bash, run_command, Bash, run_shell_command |
| `search content` | Search file contents (regex) | grep, grep_search, Grep |
| `find files` | Find files by pattern | glob, find, ls, Glob |
| `dispatch subagent` | Dispatch a subagent for isolated work | task, Agent, invoke_subagent, spawn_agent |
| `track tasks` | Create/update a task list | todowrite, update_todo, TodoList, task artifacts |
| `invoke skill` | Load and follow a skill | skill, Skill, read SKILL.md |
| `ask user` | Ask the user a question | ask_user, AskUserQuestion, ask_user_question |
| `web fetch` | Fetch a URL | webfetch, web_fetch, FetchURL |
| `web search` | Search the web | web_search, WebSearch |

## Action References in Skills

When a skill needs the agent to perform an action, it uses the generic action
name. Example:

> "Dispatch a `codebase-locator` subagent to find where the authentication
> logic lives."

The agent then translates "dispatch subagent" into its platform's tool call
using the adapter's `tool-mapping.md`.

## Bootstrap Sequence

At session start, the adapter:
1. Reads `skills/using-cortex/SKILL.md`
2. Reads the platform's `adapters/<platform>/tool-mapping.md`
3. Injects both as context (prepended to the first user message or as a
   system/context event, depending on platform)

This gives the agent the action vocabulary and the platform-specific
translations it needs to execute skills.