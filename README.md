# Git Windows Paths

Check a Git tree for common filename problems before a Windows contributor tries to check it out. The checker reads Git objects, so it also works on Linux, macOS, and in bare repositories.

With Node.js 18 or newer and Git on your PATH, run these commands from a repository.

```sh
node /path/to/check.mjs HEAD
node /path/to/check.mjs origin/main
```

For example, a tracked file named `docs/NUL.txt` produces this diagnostic.

```text
"docs/NUL.txt" — reserved device name
```

The checker reports reserved device names, forbidden characters, trailing dots or spaces, and case collisions in files or directories. Exit status 0 means the checks passed, 1 means the tree contains findings, and 2 means the command failed.

The input defaults to HEAD and covers committed paths. Case comparison uses JavaScript lowercase conversion on UTF-8 names. Filesystem-specific Unicode rules, path length limits, and non-UTF-8 names are outside the scope of this check.

Run the integration test with `node --test test.mjs`. It builds Git objects in a temporary bare repository so the same fixtures work on Windows.
