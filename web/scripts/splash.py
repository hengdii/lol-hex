"""Build-time only, optional portrait banners from Riot Data Dragon."""
import concurrent.futures, subprocess, json, re, time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
rows=json.loads((root/'src/catalog.json').read_bytes())['champions']
dest=root/'build/splash'
dest.mkdir(exist_ok=True,parents=True)
def photo(alias):
    assert re.fullmatch('[a-zA-Z0-9]{2,28}',alias)
    p=dest/(alias+'.jpg')
    if p.exists():return
    remote='Fiddlesticks' if alias=='FiddleSticks' else alias
    data=subprocess.run(['curl','--max-time','15','--retry','1','--max-filesize','2000000','-fsS',f'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/{remote}_0.jpg'],capture_output=True)
    if data.returncode or not data.stdout.startswith(b'\xff\xd8'): print(alias,data.stderr[:92],flush=True)
    else: p.write_bytes(data.stdout)
    time.sleep(.35)
photo('Brand')
if (dest/'Brand.jpg').exists():
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        list(pool.map(photo,[c['alias'] for c in rows]))
    print(len(list(dest.glob('*.jpg'))))
