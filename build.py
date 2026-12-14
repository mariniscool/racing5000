from pathlib import Path
import zipfile
html=Path("index.html").read_text()
for script in ["drive.js","game.js","leaderboard.js","effects.js","models.js","traffic.js","crash.js","play.js","three.min.js"]:
 t=Path(script).read_text()
 if script=="three.min.js":
  t="/*\n"+Path("THREE-LICENSE.txt").read_text()+"\n*/\n"+t
 html=html.replace('<script src="'+script+'"></script>','<script>\n'+t+'\n</script>')
Path("Sora.html").write_text(html)
with zipfile.ZipFile("Sora-source.zip","w",zipfile.ZIP_DEFLATED) as z:
 for f in ["index.html","drive.js","game.js","leaderboard.js","effects.js","models.js","traffic.js","crash.js","play.js","three.min.js","THREE-LICENSE.txt","README.md","build.py","drift.test.js"]:z.write(f)
