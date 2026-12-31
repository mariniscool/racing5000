Area regression tests for `integration.test.py`. Each `*.js` file here is
loaded into the headless test page and registers checks with
`soraTest(name, ({check, sim}) => { ... })`. Every test starts from a fresh
ready state (`reset()`, `change('ready')`) and runs for each query
(`?lang`, `?kort&practice=2`, `?practice=5`, `?world=test`,
`?world=roads`, `?world=sunrise`, `?world=tokyo`), each in its
own browser profile. `?cup=sora`, the last round of a cup, runs only the
tests whose name starts with "cup". `?friend`, a page that opens with the
link of a friend (`LINK`), does so with "friend". Use `sunset` and `practice` to skip queries that
don't apply, or check what the test needs, such as `crossings.length`.
A test may be `async`: the next one waits for it.

For a focused run, repeat `--query` or `--suite` for the routes or test files
you need. For example, after rebuilding the offline page, run

    python3 integration.test.py --query '?world=tokyo' --suite tokyo --suite collections

The core drive always runs. All files still supply helpers. Omit the filters
to run every case. A timeout reports the query and the last case started.
