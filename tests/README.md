Area regression tests for `integration.test.py`. Each `*.js` file here is
loaded into the headless test page and registers checks with
`soraTest(name, ({check, sim}) => { ... })`. Every test starts from a fresh
ready state (`reset()`, `change('ready')`) and runs for each query
(`?kort`, `?lang`, `?kort&practice=2`, `?practice=5`, `?world=test`,
`?world=roads`, `?world=sunrise`), each in its
own browser profile. Use `sunset`, `shortRide` and `practice` to skip queries that
don't apply, or check what the test needs, such as `crossings.length`.
