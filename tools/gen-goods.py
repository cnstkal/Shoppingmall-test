# 새 상품 일러스트(SVG)와 data/catalog.json 을 만든다. 실행: python3 tools/gen-goods.py
import json,os,random
random.seed(7)
PAL=[("#ffd6e0","#ff8fab","#fff"),("#d6ecff","#6aa8ff","#fff"),("#e3f7d9","#7bd389","#fff"),("#fff2c9","#ffc94d","#fff"),("#e9dcff","#a07bff","#fff"),("#ffe0cc","#ff9a62","#fff"),("#d4f5f0","#4cc9b5","#fff"),("#f3d9ff","#d46bff","#fff")]
def face(x,y,s=1):return f'<circle cx="{x-18*s}" cy="{y}" r="{4*s}" fill="#2b2d42"/><circle cx="{x+18*s}" cy="{y}" r="{4*s}" fill="#2b2d42"/><path d="M{x-7*s} {y+9*s} Q{x} {y+17*s} {x+7*s} {y+9*s}" stroke="#2b2d42" stroke-width="{3*s}" fill="none" stroke-linecap="round"/><circle cx="{x-30*s}" cy="{y+8*s}" r="{6*s}" fill="#ff9aa2" opacity=".6"/><circle cx="{x+30*s}" cy="{y+8*s}" r="{6*s}" fill="#ff9aa2" opacity=".6"/>'
def body(t,a,b,c):
    if t=="keyring":return f'<circle cx="200" cy="90" r="38" fill="none" stroke="#9aa0b4" stroke-width="9"/><rect x="190" y="118" width="20" height="30" rx="8" fill="#b8bdd0"/><rect x="110" y="140" width="180" height="190" rx="60" fill="{b}"/><rect x="122" y="152" width="156" height="166" rx="50" fill="{c}" opacity=".35"/>{face(200,225)}'
    if t=="stand":return f'<rect x="120" y="60" width="160" height="240" rx="26" fill="{c}" opacity=".7" stroke="{b}" stroke-width="5"/><rect x="140" y="85" width="120" height="190" rx="40" fill="{b}"/>{face(200,170,.9)}<rect x="100" y="300" width="200" height="30" rx="12" fill="#cfd4e6"/>'
    if t=="badge":return f'<circle cx="200" cy="190" r="125" fill="#e4e7f2"/><circle cx="200" cy="190" r="108" fill="{b}"/><circle cx="200" cy="190" r="108" fill="none" stroke="{c}" stroke-width="6" opacity=".6"/>{face(200,185,1.2)}<rect x="170" y="320" width="60" height="10" rx="5" fill="#9aa0b4"/>'
    if t=="plush":return f'<circle cx="130" cy="100" r="42" fill="{b}"/><circle cx="270" cy="100" r="42" fill="{b}"/><circle cx="130" cy="100" r="22" fill="{c}" opacity=".6"/><circle cx="270" cy="100" r="22" fill="{c}" opacity=".6"/><ellipse cx="200" cy="230" rx="120" ry="110" fill="{b}"/><ellipse cx="200" cy="262" rx="60" ry="46" fill="{c}" opacity=".45"/>{face(200,205,1.1)}<ellipse cx="108" cy="300" rx="30" ry="22" fill="{b}"/><ellipse cx="292" cy="300" rx="30" ry="22" fill="{b}"/>'
    if t=="figure":return f'<ellipse cx="200" cy="345" rx="110" ry="22" fill="#cfd4e6"/><rect x="150" y="250" width="100" height="90" rx="24" fill="{a}" stroke="{b}" stroke-width="5"/><circle cx="200" cy="170" r="78" fill="{b}"/><path d="M122 150 Q200 40 278 150 Q250 110 200 110 Q150 110 122 150Z" fill="{c}" opacity=".7"/>{face(200,185,1.1)}'
    if t=="sticker":return ''.join(f'<rect x="{70+i%3*88}" y="{70+i//3*95}" width="76" height="82" rx="22" fill="{[b,a,c][ (i+j)%3]}" stroke="{b}" stroke-width="3"/>' for j in [0] for i in range(9))+f'<rect x="50" y="50" width="300" height="300" rx="24" fill="none" stroke="#cfd4e6" stroke-width="5"/>'
    if t=="mug":return f'<path d="M290 150 Q360 150 360 215 Q360 280 290 280" stroke="{b}" stroke-width="22" fill="none"/><rect x="90" y="110" width="210" height="210" rx="34" fill="{b}"/><rect x="104" y="124" width="182" height="40" rx="18" fill="{c}" opacity=".4"/>{face(195,230,1)}'
    if t=="pouch":return f'<rect x="70" y="120" width="260" height="190" rx="46" fill="{b}"/><rect x="70" y="120" width="260" height="34" rx="17" fill="{a}"/><rect x="170" y="108" width="60" height="22" rx="11" fill="#9aa0b4"/>{face(200,230,1.1)}'
    if t=="note":return f'<rect x="100" y="50" width="200" height="290" rx="20" fill="{b}"/><rect x="100" y="50" width="30" height="290" rx="12" fill="{a}"/><rect x="150" y="100" width="110" height="110" rx="26" fill="{c}" opacity=".8"/>{face(205,155,.7)}<rect x="270" y="50" width="16" height="140" fill="#ff6b6b"/>'
    if t=="bag":return f'<path d="M140 130 Q140 50 200 50 Q260 50 260 130" stroke="{a}" stroke-width="16" fill="none"/><path d="M90 130 H310 L335 330 H65Z" fill="{b}"/><rect x="130" y="190" width="140" height="100" rx="30" fill="{c}" opacity=".5"/>{face(200,240,1)}'
    return ''
def svg(t,p):
    a,b,c=PAL[p%len(PAL)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="60" cy="60" r="8" fill="#fff" opacity=".8"/><circle cx="350" cy="70" r="5" fill="#fff" opacity=".8"/><circle cx="340" cy="350" r="9" fill="#fff" opacity=".7"/>{body(t,a,b,c)}</svg>'
ITEMS=[
("별똥별 고양이 아크릴 키링","키링","keyring",4,6500,2300),("졸린 곰 아크릴 키링","키링","keyring",0,6500,2300),("구름 토끼 아크릴 키링","키링","keyring",1,6500,2300),("민트 공룡 아크릴 키링","키링","keyring",6,6900,2500),
("별똥별 고양이 아크릴 스탠드","생활소품","stand",4,9800,3600),("졸린 곰 아크릴 스탠드","생활소품","stand",3,9800,3600),("구름 토끼 아크릴 스탠드","생활소품","stand",1,9800,3600),
("꼬마 유령 캔뱃지 세트","패션잡화","badge",7,4500,1500),("딸기 우유 캔뱃지 세트","패션잡화","badge",0,4500,1500),("달빛 토끼 캔뱃지 세트","패션잡화","badge",4,4500,1500),
("졸린 곰 15cm 인형","생활소품","plush",5,18500,7200),("구름 토끼 15cm 인형","생활소품","plush",1,18500,7200),("민트 공룡 15cm 인형","생활소품","plush",6,19500,7600),("별똥별 고양이 15cm 인형","생활소품","plush",4,18500,7200),
("꼬마 마법사 미니 피규어","피규어","figure",7,15800,6000),("달빛 기사 미니 피규어","피규어","figure",1,15800,6000),("딸기 공주 미니 피규어","피규어","figure",0,16800,6400),("여우 닌자 미니 피규어","피규어","figure",5,15800,6000),
("별똥별 스티커 팩","문구","sticker",3,3500,1000),("구름 토끼 스티커 팩","문구","sticker",1,3500,1000),("민트 공룡 스티커 팩","문구","sticker",6,3500,1000),("딸기 우유 스티커 팩","문구","sticker",0,3500,1000),
("졸린 곰 머그컵","생활소품","mug",5,12800,4600),("달빛 토끼 머그컵","생활소품","mug",4,12800,4600),("딸기 우유 머그컵","생활소품","mug",0,12800,4600),
("별똥별 고양이 파우치","패션잡화","pouch",3,9500,3300),("민트 공룡 파우치","패션잡화","pouch",6,9500,3300),("졸린 곰 파우치","패션잡화","pouch",5,9500,3300),
("구름 토끼 스프링 노트","문구","note",1,4800,1600),("꼬마 유령 스프링 노트","문구","note",7,4800,1600),("딸기 우유 스프링 노트","문구","note",0,4800,1600),
("졸린 곰 에코백","패션잡화","bag",5,14500,5200),("달빛 토끼 에코백","패션잡화","bag",4,14500,5200),("민트 공룡 에코백","패션잡화","bag",6,14500,5200)]
os.makedirs("assets/goods",exist_ok=True);cat=[]
for i,(n,c,t,p,pr,co) in enumerate(ITEMS):
    f=f"assets/goods/g{i+1:02d}.svg";open(f,"w").write(svg(t,p))
    cat.append({"name":n,"category":c,"price":pr,"cost":co,"image":f,"desc":n+" · 오브젝트 오리지널 디자인 상품이에요. 귀여운 캐릭터가 그려진 새 상품!"})
json.dump(cat,open("data/catalog.json","w"),ensure_ascii=False,indent=1)
print(len(cat),"items")
