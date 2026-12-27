"""Build the local basemap from public data. No executable downloads."""
import datetime as dt
import hashlib
import io
import json
import urllib.request
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
assets = root / "web/assets"
cache = root / ".cache"
cache.mkdir(exist_ok=True)
manifest = {}
def acquire(path, url):
    receipt = cache / (path.name + ".json")
    if not path.exists() or not receipt.exists():
        with urllib.request.urlopen(url, timeout=90) as response:
            data = response.read()
        path.write_bytes(data)
        receipt.write_text(json.dumps(dict(url=url, retrievedAt=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
            sha256=hashlib.sha256(data).hexdigest())))
    manifest[path.name] = json.loads(receipt.read_text())
    print(path.name, path.stat().st_size, flush=True)

acquire(assets/"night.jpg", "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg")
borders = cache/"countries.geojson"
acquire(borders, "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.1/geojson/ne_50m_admin_0_countries.geojson")
# Rasterize polygons at double resolution. R = land, G = boundaries, B = hillshade.
shading = cache / "SR_50M.zip"
acquire(shading, "https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip")
w,h=16384,8192
land=Image.new('L',(w,h))
lines=Image.new('L',(w,h))
draw=ImageDraw.Draw(land)
edges=ImageDraw.Draw(lines)
for f in json.loads(borders.read_bytes())['features']:
    geo=f['geometry']
    polygons=geo['coordinates'] if geo['type']=='MultiPolygon' else [geo['coordinates']]
    for poly in polygons:
        for i,ring in enumerate(poly):
            pts=[((lon+180)*w/360,(90-lat)*h/180) for lon,lat in ring]
            draw.polygon(pts,fill=0 if i else 255)
            edges.line(pts,fill=255,width=3)
size=(8192,4096)
land=land.resize(size,Image.Resampling.LANCZOS)
lines=lines.resize(size,Image.Resampling.LANCZOS)
with zipfile.ZipFile(shading) as archive:
    manifest[shading.name]["archiveVersion"]=archive.read("SR_50M.VERSION.txt").decode().strip()
    with Image.open(io.BytesIO(archive.read("SR_50M.tif"))) as raster:
        relief=raster.resize(size,Image.Resampling.LANCZOS)
Image.merge("RGB",(land,lines,relief)).save(assets/"earth.png")
(root/'web/data/basemap.json').write_text(json.dumps(manifest,indent=2))
