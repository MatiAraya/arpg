import sys, json
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build import build, USED, OUT
BROWN={'hue':0.07,'sat':0.55,'val':0.75}
def L(p,z,**k): d={'p':p,'z':z}; d.update(k); return d
SWORD=[L('weapon/sword/arming/universal/fg/',140,v='iron',anims=['walk','hurt']),
       L('weapon/sword/arming/universal/bg/',9,v='iron',anims=['walk','hurt']),
       L('weapon/sword/arming/attack_slash/fg/',150,v='iron',custom=True,custom_for='slash'),
       L('weapon/sword/arming/attack_slash/bg/',8,v='iron',custom=True,custom_for='slash')]
BOW=[L('weapon/ranged/bow/normal/universal/background/',-1,anims=['shoot','hurt']),
     L('weapon/ranged/bow/normal/universal/foreground/',140,anims=['shoot','hurt']),
     L('weapon/ranged/bow/normal/walk/background/',-1,v='medium',custom=True,custom_for='walk'),
     L('weapon/ranged/bow/normal/walk/foreground/',141,v='medium',custom=True,custom_for='walk'),
     L('weapon/ranged/bow/arrow/',150,v='arrow',anims=['shoot'])]
STAFF=[L('weapon/magic/gnarled/universal/foreground/',140,v='medium',anims=['walk','hurt']),
       L('weapon/magic/gnarled/universal/background/',9,v='medium',anims=['walk','hurt'])]
MALE=[L('body/bodies/male/',10),L('head/heads/human/male/',100)]
C={
 'guerrero': (MALE+[L('legs/armour/plate/male/',20),L('feet/armour/plate/male/',25),L('torso/armour/plate/male/',60),
   L('arms/armour/plate/male/',61),L('hair/plain/adult/',120,tint=BROWN),L('hat/helmet/nasal/adult/',130)]+SWORD,
   ['walk','slash','hurt']),
 'arquero': (MALE+[L('legs/pants/male/',20,tint={'hue':0.08,'sat':0.5,'val':0.55}),L('feet/boots/basic/male/',25),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint={'hue':0.25,'sat':0.35,'val':0.55}),
   L('torso/armour/leather/male/',60),L('hair/plain/adult/',120,tint=BROWN),
   L('hat/cloth/hood/adult/',130,tint={'hue':0.30,'sat':0.45,'val':0.6})]+BOW,['walk','shoot','hurt']),
 'mago': ([L('body/bodies/female/',10),L('head/heads/human/female/',100),L('torso/clothes/robe/female/',35,v='blue',tint={'hue':0.62,'sat':0.5,'val':1.25}),
   L('torso/waist/belt_robe/female/',70),L('hair/long/adult/',120,tint={'hue':0.08,'sat':0.15,'val':0.85}),
   L('hat/magic/wizard/base/adult/',130,tint={'hue':0.63,'sat':0.55,'val':0.6})]+STAFF,['walk','spellcast','hurt']),
 'esqueleto': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),
   L('torso/armour/leather/male/',60,tint={'hue':0.08,'sat':0.3,'val':0.45})]+SWORD,['walk','slash','hurt']),
 'esqueleto_arquero': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),
   L('hat/cloth/hood/adult/',130,tint={'hue':0.0,'sat':0.15,'val':0.4})]+BOW,['walk','shoot','hurt']),
 'zombi': ([L('body/bodies/zombie/',10,v='zombie',tint={'hue':0.22,'sat':0.45,'val':0.75}),L('head/heads/zombie/adult/',100,v='zombie',tint={'hue':0.22,'sat':0.45,'val':0.75}),
   L('legs/pants/male/',20,tint={'hue':0.1,'sat':0.25,'val':0.45}),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint={'hue':0.12,'sat':0.2,'val':0.5})],['walk','slash','hurt']),
 'jefe_cripta': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),L('legs/armour/plate/male/',20,tint={'val':0.55}),
   L('feet/armour/plate/male/',25,tint={'val':0.55}),L('torso/armour/plate/male/',60,tint={'val':0.55}),L('arms/armour/plate/male/',61,tint={'val':0.55}),
   L('cape/solid/bg/',5,tint={'hue':0.75,'sat':0.5,'val':0.4}),L('cape/solid/fg/',62,tint={'hue':0.75,'sat':0.5,'val':0.4}),
   L('hat/helmet/horned/adult/',130,tint={'val':0.6})]+SWORD,['walk','slash','hurt']),
 'alcalde': ([L('body/bodies/male/',10),L('head/heads/human/male_elderly/',100),L('legs/formal/male/',20),L('feet/shoes/basic/male/',25),
   L('torso/jacket/frock/male/',55,tint={'hue':0.02,'sat':0.45,'val':0.9}),L('hair/balding/adult/',120,tint={'sat':0.05,'val':0.9}),
   L('beards/beard/basic/',110,tint={'sat':0.05,'val':0.9})],['walk']),
 'mercader': (MALE+[L('legs/pants/male/',20,tint={'hue':0.08,'sat':0.4,'val':0.5}),L('feet/shoes/basic/male/',25),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint={'hue':0.12,'sat':0.35,'val':0.7}),L('torso/aprons/apron/male/',40,tint={'hue':0.08,'sat':0.4,'val':0.55}),
   L('hair/plain/adult/',120,tint={'hue':0.05,'sat':0.5,'val':0.35}),L('beards/mustache/basic/',111,tint={'hue':0.05,'sat':0.5,'val':0.35})],['walk']),
 'maestro_guerrero': (MALE+[L('legs/armour/plate/male/',20),L('feet/armour/plate/male/',25),L('torso/chainmail/male/',50),
   L('torso/jacket/tabard/male/',55,tint={'hue':0.6,'sat':0.5,'val':0.9}),L('hair/plain/adult/',120,tint={'sat':0.05,'val':0.6}),
   L('beards/beard/trimmed/',110,tint={'sat':0.05,'val':0.6})]+SWORD,['walk']),
}

GREEN={'hue':0.25,'sat':0.35,'val':0.75}
ORCB={'hue':0.27,'sat':1.95,'val':0.72}
ORCH={'hue':0.27,'sat':0.55,'val':0.8}
GOBB={'hue':0.2,'sat':1.95,'val':0.75}
GOBH={'hue':0.2,'sat':0.55,'val':0.82}
def T(h,s,v): return {'hue':h,'sat':s,'val':v}
FEM=[L('body/bodies/female/',10),L('head/heads/human/female/',100)]
C.update({
 'orco_guerrero': ([L('body/bodies/male/',10,tint=ORCB),L('head/heads/orc/male/',100,tint=ORCH),L('legs/pants/male/',20,tint=T(0.08,0.4,0.45)),
   L('feet/boots/basic/male/',25),L('torso/armour/leather/male/',60,tint=T(0.07,0.45,0.6))]+SWORD,['walk','slash','hurt']),
 'orco_enmascarado': ([L('body/bodies/male/',10,tint=ORCB),L('head/heads/orc/male/',100,tint=ORCH),L('legs/pants/male/',20,tint=T(0.0,0.3,0.4)),
   L('feet/boots/basic/male/',25),L('torso/armour/plate/male/',60,tint={'val':0.6}),L('arms/armour/plate/male/',61,tint={'val':0.6}),
   L('hat/helmet/barbarian/adult/',130,tint={'val':0.7})]+SWORD,['walk','slash','hurt']),
 'chaman_orco': ([L('body/bodies/male/',10,tint=ORCB),L('head/heads/orc/male/',100,tint=ORCH),L('legs/skirts/plain/male/',20,tint=T(0.05,0.45,0.45)),
   L('feet/boots/basic/male/',25),L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.03,0.5,0.45)),
   L('hat/cloth/hood/adult/',130,tint=T(0.05,0.4,0.35))]+STAFF,['walk','spellcast','hurt']),
 'duende': ([L('body/bodies/male/',10,tint=GOBB),L('head/heads/goblin/adult/',100,tint=GOBH),L('legs/pants/male/',20,tint=T(0.08,0.4,0.4)),
   L('feet/boots/basic/male/',25),L('torso/armour/leather/male/',60,tint=T(0.08,0.35,0.5))]+SWORD,['walk','slash','hurt']),
 'diablillo': ([L('body/bodies/male/',10,tint=T(0.0,0.55,0.6)),L('head/heads/goblin/adult/',100,tint=T(0.0,0.55,0.6)),
   L('legs/pants/male/',20,tint=T(0.0,0.2,0.25)),L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.0,0.2,0.25)),
   L('hat/accessory/horns_short/bg/adult/',95,tint={'val':0.5}),L('hat/accessory/horns_short/fg/adult/',139,tint={'val':0.5})],['walk','spellcast','hurt']),
 'coloso_zombi': ([L('body/bodies/zombie/',10,v='zombie',tint=T(0.22,0.45,0.7)),L('head/heads/zombie/adult/',100,v='zombie',tint=T(0.22,0.45,0.7)),
   L('legs/armour/plate/male/',20,tint=T(0.07,0.5,0.45)),L('torso/armour/plate/male/',60,tint=T(0.07,0.5,0.45)),L('arms/armour/plate/male/',61,tint=T(0.07,0.5,0.45))],['walk','slash','hurt']),
 'ogro': ([L('body/bodies/male/',10,tint={'hue':0.3,'sat':1.75,'val':0.6}),L('head/heads/troll/adult/',100,tint={'hue':0.3,'sat':0.35,'val':0.7}),L('legs/pants/male/',20,tint=T(0.08,0.4,0.35)),
   L('torso/armour/leather/male/',60,tint=T(0.06,0.4,0.45))]+SWORD,['walk','slash','hurt']),
 'demonio': ([L('body/bodies/male/',10,tint=T(0.0,0.6,0.45)),L('head/heads/minotaur/male/',100,tint=T(0.0,0.55,0.4)),
   L('legs/armour/plate/male/',20,tint={'val':0.4}),L('feet/armour/plate/male/',25,tint={'val':0.4})]+SWORD,['walk','slash','hurt']),
 'centinela_hueso': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),L('torso/armour/plate/male/',60,tint={'val':0.5}),
   L('arms/armour/plate/male/',61,tint={'val':0.5}),L('legs/armour/plate/male/',20,tint={'val':0.5}),L('hat/helmet/bascinet/adult/',130,tint={'val':0.55})]+SWORD,['walk','slash','hurt']),
 'expedicionario': (MALE+[L('legs/pants/male/',20,tint=T(0.08,0.35,0.45)),L('feet/boots/basic/male/',25),L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.1,0.3,0.6)),
   L('torso/armour/leather/male/',60),L('cape/solid/bg/',5,tint=T(0.08,0.45,0.45)),L('cape/solid/fg/',62,tint=T(0.08,0.45,0.45)),
   L('hair/plain/adult/',120,tint=T(0.08,0.4,0.25))],['walk']),
 'maestro_arquero': (FEM+[L('legs/pants/thin/',20,tint=T(0.08,0.4,0.45)),L('feet/boots/basic/thin/',25),L('torso/armour/leather/female/',60),
   L('hair/long/adult/',120,tint=T(0.07,0.6,0.5)),L('hat/cloth/hood/adult/',130,tint=T(0.30,0.45,0.5))]+BOW,['walk']),
 'maestro_mago': ([L('body/bodies/male/',10),L('head/heads/human/male_elderly/',100),L('legs/skirts/plain/male/',20,tint=T(0.62,0.5,0.5)),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.62,0.5,0.55)),L('beards/beard/winter/male/',110,tint={'sat':0.05,'val':1.0}),
   L('hair/long/adult/',120,tint={'sat':0.05,'val':1.0}),L('hat/magic/wizard/base/adult/',130,tint=T(0.62,0.5,0.45))]+STAFF,['walk']),
 'bodeguero': ([L('body/bodies/male/',10),L('head/heads/human/male_plump/',100),L('legs/pants/male/',20,tint=T(0.1,0.3,0.4)),L('feet/shoes/basic/male/',25),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.1,0.25,0.75)),L('torso/aprons/apron/male/',40,tint=T(0.08,0.3,0.6)),
   L('hair/balding/adult/',120,tint=T(0.07,0.4,0.3)),L('beards/beard/medium/',110,tint=T(0.07,0.4,0.3))],['walk']),
 'ayudante': (MALE+[L('legs/pants/male/',20,tint=T(0.08,0.35,0.4)),L('feet/boots/basic/male/',25),L('torso/clothes/sleeveless/sleeveless/male/',35,tint=T(0.1,0.15,0.7)),
   L('torso/aprons/apron/male/',40,tint=T(0.07,0.5,0.4)),L('hair/messy1/adult/',120,tint=T(0.09,0.5,0.55))],['walk']),
 'alquimista': (FEM+[L('legs/pants/thin/',20,tint=T(0.3,0.25,0.35)),L('feet/boots/basic/thin/',25),L('torso/clothes/longsleeve/longsleeve/female/',35,tint=T(0.33,0.35,0.5)),
   L('torso/aprons/apron/female/',40,tint=T(0.1,0.15,0.85)),L('hair/bob/adult/',120,tint=T(0.05,0.55,0.3))],['walk']),
 'refinador': ([L('body/bodies/male/',10,tint=GOBB),L('head/heads/goblin/adult/',100,tint=GOBH),L('legs/pants/male/',20,tint=T(0.08,0.35,0.4)),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.05,0.3,0.5)),L('torso/aprons/apron/male/',40,tint=T(0.07,0.5,0.4))],['walk']),
 'encantadora': ([L('body/bodies/female/',10),L('head/heads/human/female/',100),L('torso/clothes/robe/female/',35,v='purple',tint=T(0.78,0.4,1.0)),
   L('torso/waist/belt_robe/female/',70),L('hair/long/adult/',120,tint={'sat':0.05,'val':1.0})],['walk']),
 'herrero': ([L('body/bodies/male/',10),L('head/heads/human/male_plump/',100),L('legs/pants/male/',20,tint=T(0.08,0.3,0.35)),L('feet/boots/basic/male/',25),
   L('torso/clothes/sleeveless/sleeveless/male/',35,tint=T(0.1,0.1,0.5)),L('torso/aprons/apron/male/',40,tint=T(0.07,0.5,0.35)),
   L('hair/buzzcut/adult/',120,tint=T(0.03,0.6,0.35)),L('beards/beard/basic/',110,tint=T(0.03,0.6,0.35))],['walk']),
 'armera': (FEM+[L('legs/pants/thin/',20,tint=T(0.08,0.3,0.35)),L('feet/boots/basic/thin/',25),L('torso/armour/leather/female/',60,tint={'val':0.8}),
   L('hair/ponytail/adult/bg/',5,tint=T(0.0,0.6,0.45)),L('hair/ponytail/adult/fg/',120,tint=T(0.0,0.6,0.45))],['walk']),
})

# ---- Jefes por tipo (rework 9-dic): tiradores (arco), hechiceros (bastón) y el supremo ----
DARK={'val':0.45}
C.update({
 'tirador_hueso': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),L('torso/armour/leather/male/',60,tint=T(0.08,0.3,0.4)),
   L('legs/pants/male/',20,tint=T(0.0,0.1,0.3)),L('feet/boots/basic/male/',25),L('cape/solid/bg/',5,tint=T(0.0,0.1,0.25)),L('cape/solid/fg/',62,tint=T(0.0,0.1,0.25)),
   L('hat/cloth/hood/adult/',130,tint=T(0.0,0.1,0.3))]+BOW,['walk','shoot','hurt']),
 'cazador_orco': ([L('body/bodies/male/',10,tint=ORCB),L('head/heads/orc/male/',100,tint=ORCH),L('legs/pants/male/',20,tint=T(0.08,0.4,0.35)),
   L('feet/boots/basic/male/',25),L('torso/armour/leather/male/',60,tint=T(0.07,0.5,0.5)),L('cape/solid/bg/',5,tint=T(0.1,0.45,0.35)),L('cape/solid/fg/',62,tint=T(0.1,0.45,0.35)),
   L('hat/helmet/barbarian/adult/',130,tint={'val':0.65})]+BOW,['walk','shoot','hurt']),
 'cazador_sombra': ([L('body/bodies/male/',10,tint=T(0.75,0.35,0.35)),L('head/heads/minotaur/male/',100,tint=T(0.75,0.3,0.35)),
   L('legs/armour/plate/male/',20,tint=DARK),L('feet/armour/plate/male/',25,tint=DARK),L('torso/armour/leather/male/',60,tint=T(0.75,0.3,0.3)),
   L('cape/solid/bg/',5,tint=T(0.78,0.5,0.3)),L('cape/solid/fg/',62,tint=T(0.78,0.5,0.3))]+BOW,['walk','shoot','hurt']),
 'nigromante': ([L('body/bodies/skeleton/',10),L('head/heads/skeleton/adult/',100),L('legs/skirts/plain/male/',20,tint=T(0.78,0.35,0.3)),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.78,0.35,0.3)),L('cape/solid/bg/',5,tint=T(0.78,0.45,0.25)),L('cape/solid/fg/',62,tint=T(0.78,0.45,0.25)),
   L('hat/magic/wizard/base/adult/',130,tint=T(0.78,0.4,0.3))]+STAFF,['walk','spellcast','hurt']),
 'chaman_mayor': ([L('body/bodies/male/',10,tint=ORCB),L('head/heads/orc/male/',100,tint=ORCH),L('legs/skirts/plain/male/',20,tint=T(0.02,0.5,0.4)),
   L('feet/boots/basic/male/',25),L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.02,0.5,0.4)),L('cape/solid/bg/',5,tint=T(0.08,0.5,0.3)),L('cape/solid/fg/',62,tint=T(0.08,0.5,0.3)),
   L('hat/accessory/horns_short/bg/adult/',95,tint={'val':0.8}),L('hat/accessory/horns_short/fg/adult/',139,tint={'val':0.8})]+STAFF,['walk','spellcast','hurt']),
 'brujo_ceniza': ([L('body/bodies/male/',10,tint=T(0.02,0.55,0.5)),L('head/heads/goblin/adult/',100,tint=T(0.02,0.55,0.5)),L('legs/skirts/plain/male/',20,tint=T(0.0,0.1,0.22)),
   L('torso/clothes/longsleeve/longsleeve/male/',35,tint=T(0.0,0.1,0.22)),L('cape/solid/bg/',5,tint=T(0.03,0.6,0.35)),L('cape/solid/fg/',62,tint=T(0.03,0.6,0.35)),
   L('hat/accessory/horns_short/bg/adult/',95,tint={'val':0.4}),L('hat/accessory/horns_short/fg/adult/',139,tint={'val':0.4})]+STAFF,['walk','spellcast','hurt']),
 'corazon_rift': ([L('body/bodies/skeleton/',10,tint=T(0.78,0.25,0.85)),L('head/heads/skeleton/adult/',100,tint=T(0.78,0.25,0.85)),
   L('legs/armour/plate/male/',20,tint=T(0.78,0.4,0.4)),L('feet/armour/plate/male/',25,tint=T(0.78,0.4,0.4)),L('torso/armour/plate/male/',60,tint=T(0.78,0.4,0.45)),
   L('arms/armour/plate/male/',61,tint=T(0.78,0.4,0.45)),L('cape/solid/bg/',5,tint=T(0.8,0.6,0.35)),L('cape/solid/fg/',62,tint=T(0.8,0.6,0.35)),
   L('hat/helmet/horned/adult/',130,tint=T(0.78,0.35,0.5))]+SWORD,['walk','slash','spellcast','hurt']),
})
only=sys.argv[2:] or list(C)
meta={}
for n in only:
    print('>',n,file=sys.stderr); meta[n]=build(n,*C[n])
json.dump(meta,open(OUT+'/meta.json','w'),indent=1)
open(OUT+'/archivos_usados.txt','w').write('\n'.join(sorted(USED)))
