"""Offline WebGL fields. No network. Inputs are the pinned country file and seeded noise."""
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "web/assets"
DATA = ROOT / "web/data"


def save(name, field):
    raw = np.ascontiguousarray(field, dtype=np.uint8).tobytes()
    packed = gzip.compress(raw, compresslevel=6, mtime=0)
    (ASSETS / (name + ".bin.gz")).write_bytes(packed)
    print(name, field.shape, len(packed), flush=True)
    return dict(width=field.shape[1], height=field.shape[0], sha256=hashlib.sha256(raw).hexdigest())


def countries():
    raw = (ROOT / ".cache/countries.geojson").read_bytes()
    source = json.loads((DATA / "basemap.json").read_bytes())["countries.geojson"]
    assert hashlib.sha256(raw).hexdigest() == source["sha256"]
    places = json.loads((DATA / "archive.json").read_bytes())["places"]
    reports = json.loads((DATA / "ic3.json").read_bytes())["countries"]
    codes = [""] + sorted({p["code"] for p in places + reports})
    assert len(codes) < 256
    ids = {v:i for i,v in enumerate(codes)}
    w, h = 8192, 4096
    # Categorical lookup, sampled nearest-neighbor on GPU and CPU. Keep holes
    # local to their own polygons so enclaves survive regardless of file order.
    field = np.zeros((h,w), dtype=np.uint8)
    for shape in json.loads(raw)["features"]:
        geo = shape["geometry"]
        parent = shape["properties"]["ISO_A2_EH"]
        for poly in geo["coordinates"] if geo["type"]=="MultiPolygon" else [geo["coordinates"]]:
            code = parent
            lon,lat = poly[0][0]
            if code == "FR":
                if -55 < lon < -51 and 1 < lat < 6:
                    code = "GF"
                if -61.4 < lon < -60.7 and 14 < lat < 15:
                    code = "MQ"
            if code not in ids:
                continue
            rings = [[(int((x+180)*w/360),int((90-y)*h/180)) for x,y in path] for path in poly]
            x,y = zip(*rings[0])
            left,top,right,bottom = min(x),min(y),min(w-1,max(x)),min(h-1,max(y))
            mask = Image.new('L',(right-left+1,bottom-top+1))
            draw = ImageDraw.Draw(mask)
            for j,ring in enumerate(rings):
                draw.polygon([(u-left,v-top) for u,v in ring],fill=1 if j==0 else 0)
            field[top:bottom+1,left:right+1][np.asarray(mask)>0]=ids[code]
    assert set(np.unique(field))==set(ids.values())
    return dict(**save("regions",field), codes=codes, sourceSha256=source["sha256"])


def clouds():
    # A synthetic optical density field, fixed to Earth coordinates. Band-limited
    # turbulence and latitude-dependent wind shear are purely illustrative.
    w,h = 4096,2048
    rng = np.random.default_rng(78971)
    grids = {}
    def noise(x,y,scale,ratio=.7):
        if scale not in grids:
            grids[scale]=rng.standard_normal((round(scale*ratio),scale),dtype=np.float32)
        grid=grids[scale]
        return map_coordinates(grid,[y*grid.shape[0],x*scale],order=1,mode="grid-wrap",prefilter=False)
    field=np.zeros((h,w),dtype=np.uint8)
    for i in range(0,h,128):
        u,v=np.meshgrid((np.arange(w,dtype='f')+.5)/w,(np.arange(i,i+128,dtype='f')+.5)/h)
        t=2*np.pi*u
        lat=90-180*v
        x = u + .012*noise(u,v,18)+.004*noise(u,v,54)
        y = v + .022*noise(u,v,14)+.012*np.sin(t*6+v*20)+.005*noise(u,v,47)
        for cx,cy,rad,rot in [(-34,46,19,3.7),(-48,-33,16,-3),(-148,39,22,4),
                               (146,44,18,3),(80,-36,21,-4),(-103,-49,20,-3.2),(3,-40,18,-2.5)]:
            dx=(u-.5-cx/360+.5)%1-.5
            dy=(v-.5+cy/180)*.68
            angle=rot*np.exp(-(dx*dx+dy*dy)/(rad/420)**2)
            x+=dx*(np.cos(angle)-1)-dy*np.sin(angle)
            y+=(dy*(np.cos(angle)-1)+dx*np.sin(angle))/.68
        # Break up the vortex rims at local scales instead of smearing small clouds.
        x=x*.72+u*.28+.008*np.sin(y*34)+.0027*noise(u,v,128)
        y=y*.76+v*.24+.0035*noise(u,v,103)
        density=np.zeros_like(u)
        for s,a in [(12,.43),(27,.41),(63,.34),(111,.29),(251,.24),(509,.19),(1024,.15),(2048,.12),(4096,.105)]:
            blend=max(0.,1.-s/1450)
            density+=a*noise(u+(x-u)*blend,v+(y-v)*blend,s)
            if s<260:
                x+=.092/s*noise(x,y,s+1)
                y+=.13/s*noise(x,y,s+2)
        density+=.19*np.exp(-((np.abs(lat)-49)/12)**2)+.24*np.exp(-((lat-4*np.sin(t*3))/6)**2)
        density-=.36*np.exp(-((np.abs(lat)-23)/9)**2)
        opacity=np.clip((density-.13)*.82,0,1)**1.17
        field[i:i+128]=np.round(255*opacity*np.clip((84-np.abs(lat))/17,0,1))
    return save("clouds",field)


if __name__ == '__main__':
    fields=dict(regions=countries(),clouds=clouds())
    (DATA/"fields.json").write_text(json.dumps(fields,indent=2),encoding='utf-8')
