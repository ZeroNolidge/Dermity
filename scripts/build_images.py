"""Curation tool: turns scripts/image_manifest.txt into public/img/*.webp and src/images.json.

Needs the curation workspace (downloaded PMC/ISIC/SCIN metadata), passed as argv[1].
Every image keeps its author, source link and licence; that metadata must ship with the app.
"""
import json,sys,os,re,requests
from PIL import Image,ImageOps
W=sys.argv[1]; HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=json.load(open(W+'/src/figs.json')); R=json.load(open(W+'/r2/src/figs.json')); S={m['n']:m for m in json.load(open(W+'/scin/meta.json'))}
T=json.load(open(W+'/r3/src/figs.json')); N={m['n']:m for m in json.load(open(W+'/scin/meta3.json'))}
I={r['isic_id'][5:]:r for _,r in json.load(open(W+'/src/isic.json'))}
CC={'CC-0':('CC0','https://creativecommons.org/publicdomain/zero/1.0/'),'CC-BY':('CC BY','https://creativecommons.org/licenses/by/4.0/'),'CC-BY-NC':('CC BY-NC','https://creativecommons.org/licenses/by-nc/4.0/')}
s=requests.Session(); cache={}
def lic(o):
    k=o['pc']
    if k not in cache:
        x=s.get(f"https://pmc-oa-opendata.s3.amazonaws.com/{k}.{o['v']}/{k}.{o['v']}.xml",timeout=30).text
        m=re.search(r'https?://creativecommons\.org/(?:licenses|publicdomain)/[a-z\-]+(?:/\d\.\d)?/?',x)
        cache[k]=m.group(0).replace('http:','https:') if m else ''
    return cache[k]
def trim(im):
    """Cuts thin white slivers (up to 3% a side) left over from journal figure panels."""
    g=im.convert('L')
    def side(size,box):
        for k in range(int(size*.03)+1):
            if g.crop(box(k)).getextrema()[0]<200 and sum(g.crop(box(k)).resize((40,1) if box(k)[3]-box(k)[1]==1 else (1,40)).getdata())/40<235: return min(k+1,size) if k else 0
        return 0
    w,h=im.size
    return im.crop((side(w,lambda k:(k,0,k+1,h)),side(h,lambda k:(0,k,w,k+1)),w-side(w,lambda k:(w-1-k,0,w-k,h)),h-side(h,lambda k:(0,h-1-k,w,h-k))))
out=[];n={}
os.makedirs(HERE+'/public/img',exist_ok=True)
for l in open(HERE+'/scripts/image_manifest.txt'):
    if l.startswith('#') or not l.strip(): continue
    c,i,*crop=l.split(); t,i=i[0],i[1:]; n[c]=n.get(c,0)+1; name=f'{c}-{n[c]}'
    if t in 'PRT':
        o={'P':P,'R':R,'T':T}[t][int(i)]; root=W+{'P':'','R':'/r2','T':'/r3'}[t]; a=json.load(open(f"{root}/src/art/{o['pc']}.json")); f=o['f']
        au=[x for x in a['authors'] if x]; who=(au[0] if au else 'Authors')+(' et al.' if len(au)>1 else '')
        j=a['citation'].split('.')[0]; y=(re.search(r'(19|20)\d\d',a['citation']) or [''])[0]
        m=dict(credit=f'{who}, {j} {y}',source=f"https://pmc.ncbi.nlm.nih.gov/articles/{o['pc']}/",license=o['lic'],licenseUrl=lic(o),title=a['title'])
    elif t=='I':
        o=I[i]; f=f'{W}/src/isic/ISIC_{i}.jpg'; b,u=CC[o['copyright_license']]
        m=dict(credit=f"{o['attribution']}, ISIC Archive",source='https://api.isic-archive.com/images/ISIC_'+i+'/',license=b,licenseUrl=u,title='ISIC_'+i+(' (histopathology-confirmed)' if o['diagnosis_confirm_type']=='histopathology' else ''))
        if o['image_type']=='dermoscopic': m['dermoscopy']=True
    else:
        o=(S if t=='S' else N)[int(i)]; f=o['f']; m=dict(credit='SCIN dataset, Google LLC',source='https://github.com/google-research-datasets/scin',license='SCIN Data Use License',licenseUrl='https://github.com/google-research-datasets/scin/blob/main/LICENSE',title=f"SCIN case {o['case']}")
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    if len(crop)>1: m['dermoscopy']=True
    if crop:
        q=[float(v) for v in crop[0].split(',')]; w,h=im.size; im=im.crop((int(q[0]*w),int(q[1]*h),int(q[2]*w),int(q[3]*h))); m['cropped']=True
    im=trim(im)
    im.thumbnail((900,900)); im.save(f'{HERE}/public/img/{name}.webp',quality=80,method=6)
    m.update(id=name,cond=c,w=im.size[0],h=im.size[1]); out.append(m)
    if not m['licenseUrl']: print('NO LICENCE URL',name,m['license'])
json.dump(out,open(HERE+'/src/images.json','w'),indent=1,ensure_ascii=False); print(len(out),len(n))
