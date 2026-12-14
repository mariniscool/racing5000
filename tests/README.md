Area regression tests for `integration.test.py`. Each `*.js` file here is
loaded into the headless test page and registers checks with
`soraTest(name, ({check, sim}) => { ... })`. Every test starts from a fresh
ready state (`reset()`, `change('ready')`) and runs for each query
(`?kort`, `?lang`, `?kort&practice=2`, `?practice=4`); use `shortRide` and
`practice` to skip queries that don't apply.
