Area regression tests for `integration.test.py`. Each `*.js` file here is
loaded into the headless test page and registers checks with
`soraTest(name, ({check, sim}) => { ... })`. Every test starts from a fresh
ready state (`reset()`, `change('ready')`) and runs for each query
(`?lang`, `?kort&practice=2`, `?practice=5`, `?world=test`,
`?world=roads`, `?world=sunrise`, `?world=tokyo`), each in its
own browser profile. `?cup=sora`, the last round of a cup, runs only the
tests whose name starts with "cup". Use `sunset` and `practice` to skip queries that
don't apply, or check what the test needs, such as `crossings.length`.
