# Low-level topology

```text
TAVRO terminal create --worktree active --title <task_name> --command "<agent_command>" --json
TAVRO terminal wait --terminal <handle> --for tui-idle --timeout-ms 60000 --json
TAVRO orchestration dispatch --task <task_id> --to <handle> --inject
```

To give a Task to a terminal or chat Tavro did not start:

```text
TAVRO orchestration worker-start --task <task_id> --terminal <handle> --json
```
