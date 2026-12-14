// Smoke test for the area test hook itself.
soraTest('harness',({check})=>{
 check(mode==='ready'&&run.s===practiceStart&&!run.speed,'fresh state');
});
