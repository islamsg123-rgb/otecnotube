# uso: python3 agenda.py AAAA-MM-DD (primeiro dia); gera pasta pronto/ com links internos e horarios
import sys,json,os,shutil
from datetime import date,timedelta
d0=date.fromisoformat(sys.argv[1])
o=["aprenda-mais-mec-como-se-inscrever","curriculo-primeiro-emprego-sem-experiencia","jovem-aprendiz-2027-como-se-inscrever","carteira-de-trabalho-digital-pdf","como-preencher-curriculo-na-gupy","escola-virtual-bradesco-cursos-gratuitos-certificado","mensagem-para-enviar-curriculo-whatsapp-email","escola-virtual-gov-cursos-certificado","curriculo-europass-como-fazer","curriculo-lattes-como-fazer"]
L={o[2]:[o[1]],o[3]:[o[2]],o[4]:[o[1]],o[5]:[o[0]],o[6]:[o[4]],o[7]:[o[0],o[5]],o[8]:[o[6]],o[9]:[o[7]]}
dia={s:d0+timedelta(days=i//2) for i,s in enumerate(o)}
m={x['slug']:x for x in json.load(open('lote/meta.json'))}
shutil.rmtree('pronto',ignore_errors=True);os.makedirs('pronto');out=[]
for i,s in enumerate(o):
    x=m[s];x['quando']=f"{dia[s]}T{'10' if i%2==0 else '18'}:00:00-03:00"
    t=open(f'lote/{s}.html').read()
    if s in L:
        a=' e '.join(f'<a href="/{dia[k]:%Y/%m/%d}/{k}/">{m[k]["seoTitulo"]}</a>' for k in L[s])
        assert t.count('<h3>Fontes</h3>')==1
        t=t.replace('<h3>Fontes</h3>',f'<p><strong>Veja também:</strong> {a}.</p>\n\n<h3>Fontes</h3>')
    open(f'pronto/{s}.html','w').write(t);shutil.copy(f'lote/{s}.jpg','pronto/');out.append(x);print(x['quando'],s)
json.dump(out,open('pronto/meta.json','w'),ensure_ascii=False,indent=1)
