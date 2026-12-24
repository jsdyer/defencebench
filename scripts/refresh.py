"""Archive annual nominal GDP and the table's stated release date."""
import csv
import datetime as dt
import hashlib
import io
import json
import os
from pathlib import Path
import re
import ssl
import time
from urllib.request import Request,urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT/'sources.json').read_text())
DEST = ROOT/'web/gdp.json'
TODAY = dt.datetime.now(dt.timezone.utc).date().isoformat()


def require(ok,msg):
    if not ok:
        raise ValueError(msg)


def fetch(url):
    for n in range(3):
        try:
            ctx=ssl.create_default_context(cafile=os.getenv('CODEX_PROXY_CERT'))
            request=Request(url, headers={'User-Agent':'CoolCode.ca annual GDP check'})
            with urlopen(request, timeout=45, context=ctx) as response:
                content=response.read(12_000_001)
                require(1000<len(content)<=12_000_000,'Review source size')
                return content
        except OSError:
            if n==2:
                raise
            time.sleep(4)


def parse(zipped):
    with ZipFile(io.BytesIO(zipped)) as archive:
        require(archive.getinfo('36100699.csv').file_size<5_000_000,'Table size changed')
        text=archive.read('36100699.csv').decode('utf-8-sig')
    points={}
    for row in csv.DictReader(io.StringIO(text)):
        if row['VECTOR']!=CONFIG['vector']:
            continue
        require(row['Prices']=='Current Prices' and row['Estimates']=='Gross domestic product at market prices'
                and row['GEO']=='Canada' and row['SCALAR_FACTOR']=='millions' and row['UOM']=='Dollars'
                and not row['TERMINATED'] and not row['STATUS'], 'Review series definition or flags')
        year,value=row['REF_DATE'],int(row['VALUE'])
        require(year.isdigit() and year not in points and 100000<value<100000000,'Invalid GDP observation')
        points[year]=value
    require(points and sorted(map(int,points))==list(range(CONFIG['start'],int(max(points))+1)),
            'Missing observations')
    return dict(sorted(points.items()))


def collect(old):
    directory=json.loads(fetch('https://www150.statcan.gc.ca/t1/wds/rest/getAllCubesListLite'))
    [table]=[r for r in directory if str(r['productId'])=='36100699']
    release=dt.datetime.fromisoformat(table['releaseTime']).date().isoformat()
    data=fetch(CONFIG['zip'])
    values=parse(data)
    require(max(values)==table["cubeEndDate"][:4],"Metadata and GDP table end in different years")
    history=list(old.get('releases',[]))
    prev=history[-1] if history else {}
    require(release>=prev.get('released','') and release<=TODAY and max(values)>=max(prev.get('millions',{'0':0})),
            'Out-of-sequence GDP release')
    if values!=prev.get('millions') or release!=prev.get('released'):
        history.append({'released':release,'observed':TODAY,'millions':values,'sha256':hashlib.sha256(data).hexdigest()})
    for preset in CONFIG['presets']:
        require(all(0<=preset[k]<=CONFIG['limits'][k] for k in ['core','security','base']),'Invalid preset')
    require(CONFIG['presets'],'Set a default scenario')
    return {**CONFIG,'checked':TODAY,'releases':history}


if __name__=='__main__':
    result=collect(json.loads(DEST.read_text()) if DEST.exists() else {})
    tmp=DEST.with_suffix('.tmp')
    tmp.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    tmp.replace(DEST)
    print('Checked',result['checked'],'| GDP through',max(result['releases'][-1]['millions']))
