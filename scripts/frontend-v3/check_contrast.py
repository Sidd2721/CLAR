def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=lum(a),lum(b); hi,lo=max(la,lb),min(la,lb); return (hi+0.05)/(lo+0.05)
def blend(fg,bg,a):
    f=[int(fg.lstrip('#')[i:i+2],16) for i in (0,2,4)]; b=[int(bg.lstrip('#')[i:i+2],16) for i in (0,2,4)]
    return '#%02X%02X%02X'%tuple(round(a*x+(1-a)*y) for x,y in zip(f,b))
V_L=dict(allow='#166534',warn='#92400E',reflect='#B91C1C')
V_D=dict(allow='#4ADE80',warn='#FB923C',reflect='#FCA5A5')
T={
 'Indigo Night':{
  'light':dict(canvas='#F5F7FB',panel='#FFFFFF',raised='#FFFFFF',ink='#0C1226',ink2='#3B4560',ink3='#566080',brandtext='#4F46E5',brandbtn='#4F46E5',btntext='#FFFFFF',inputborder='#7C86A6'),
  'dark':dict(canvas='#060A17',panel='#0E1530',raised='#151D3F',ink='#EEF2FF',ink2='#B6BFDD',ink3='#8F99BD',brandtext='#A5B4FC',brandbtn='#818CF8',btntext='#060A17',inputborder='#5A6590')},
 'Ocean Ink':{
  'light':dict(canvas='#F2F8FA',panel='#FFFFFF',raised='#FFFFFF',ink='#08202B',ink2='#2F4A58',ink3='#4E6877',brandtext='#0E7490',brandbtn='#0E7490',btntext='#FFFFFF',inputborder='#6F8E9E'),
  'dark':dict(canvas='#04141C',panel='#0A2230',raised='#0F2E40',ink='#E6F6FB',ink2='#A9C8D4',ink3='#84A5B3',brandtext='#67E8F9',brandbtn='#22D3EE',btntext='#04141C',inputborder='#4F7387')},
 'Violet Dusk':{
  'light':dict(canvas='#F7F5FD',panel='#FFFFFF',raised='#FFFFFF',ink='#1A1033',ink2='#4A3F6B',ink3='#6A5F8C',brandtext='#6D28D9',brandbtn='#7C3AED',btntext='#FFFFFF',inputborder='#8A7FAE'),
  'dark':dict(canvas='#0B0714',panel='#150E26',raised='#1E1436',ink='#F3EEFF',ink2='#C4B8E6',ink3='#A396CC',brandtext='#C4B5FD',brandbtn='#A78BFA',btntext='#0B0714',inputborder='#6B5E99')},
 'Graphite Ice':{
  'light':dict(canvas='#F4F5F7',panel='#FFFFFF',raised='#FFFFFF',ink='#0F1115',ink2='#3A3F4A',ink3='#586070',brandtext='#2563EB',brandbtn='#2563EB',btntext='#FFFFFF',inputborder='#7D8594'),
  'dark':dict(canvas='#0B0C0F',panel='#14161B',raised='#1B1E25',ink='#F1F3F7',ink2='#B4BAC6',ink3='#8E95A3',brandtext='#93C5FD',brandbtn='#60A5FA',btntext='#0B0C0F',inputborder='#667082')},
 'Clarity Classic':{
  'light':dict(canvas='#F8FAFC',panel='#FFFFFF',raised='#FFFFFF',ink='#0F172A',ink2='#3B465C',ink3='#556078',brandtext='#0F766E',brandbtn='#0F766E',btntext='#FFFFFF',inputborder='#7C879E'),
  'dark':dict(canvas='#0B1220',panel='#121C30',raised='#1A2540',ink='#F1F5F9',ink2='#B5C0D3',ink3='#8F9BB3',brandtext='#5EEAD4',brandbtn='#2DD4BF',btntext='#0B1220',inputborder='#63708F')},
}
fails=0
for th,modes in T.items():
    for mode,c in modes.items():
        V=V_L if mode=='light' else V_D
        checks=[('ink/canvas',c['ink'],c['canvas'],4.5),('ink2/panel',c['ink2'],c['panel'],4.5),('ink3/panel',c['ink3'],c['panel'],4.5),
                ('ink3/raised',c['ink3'],c['raised'],4.5),('brandtext/panel',c['brandtext'],c['panel'],4.5),('brandtext/canvas',c['brandtext'],c['canvas'],4.5),
                ('btntext/brandbtn',c['btntext'],c['brandbtn'],4.5),('brandbtn vs panel (UI 3:1)',c['brandbtn'],c['panel'],3.0),('inputborder/panel',c['inputborder'],c['panel'],3.0)]
        for v,col in V.items():
            for surf in ('panel','raised'):
                checks.append((f'{v}/{surf}',col,c[surf],4.5))
                tint=blend(col,c[surf],0.10 if mode=='light' else 0.16)
                checks.append((f'{v}/{surf}+tint',col,tint,4.5))
        bad=[(n,round(cr(f,b),2),need) for n,f,b,need in checks if cr(f,b)<need]
        mn=min(cr(f,b)/need for n,f,b,need in checks)
        print(f'{th:16} {mode:5} checks={len(checks)} fails={len(bad)}', bad if bad else '')
        fails+=len(bad)
print('TOTAL FAILS',fails)
