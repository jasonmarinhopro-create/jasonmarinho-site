import bpy,sys,math,random
from mathutils import Vector
quoi,sortie=sys.argv[1:3]; W,H=1920,1080
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(sys.argv[3]) if len(sys.argv)>3 else 48
sc.cycles.use_denoising=True; sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=H
sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.13,.12,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
font=bpy.data.fonts.load('outfit-900.ttf')
def lin(h): h=h.lstrip('#'); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/3295 for i in(0,2,4))+(1,)
def mat(nom,c,rough=.3,metal=0,coat=0,bump=0):
    m=bpy.data.materials.new(nom); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.08
    if bump:
        n=m.node_tree.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=60; n.inputs['Detail'].default_value=8
        bu=m.node_tree.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; bu.inputs['Distance'].default_value=.02
        m.node_tree.links.new(n.outputs['Fac'],bu.inputs['Height']); m.node_tree.links.new(bu.outputs['Normal'],b.inputs['Normal'])
    return m
def lampe(pos,cible,taille,force,c='#ffffff'):
    l=bpy.data.lights.new('l','AREA'); l.size=taille; l.energy=force; l.color=lin(c)[:3]
    o=bpy.data.objects.new('l',l); o.location=pos; o.rotation_euler=(Vector(cible)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
def camera(pos,cible,f=70):
    c=bpy.data.cameras.new('c'); c.lens=f; o=bpy.data.objects.new('c',c); o.location=pos; o.rotation_euler=(Vector(cible)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o
def texte(t,m,taille=1,ep=.18,bis=.022,gras=0,loc=(0,0,0),rot=(math.pi/2,0,0),tm=None,esp=1.0):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=font; c.size=taille; c.extrude=ep; c.bevel_depth=bis; c.bevel_resolution=5; c.offset=gras; c.align_x='CENTER'; c.align_y='CENTER'; c.space_character=esp; c.resolution_u=24
    o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; c.materials.append(m); 
    if tm: c.materials.append(tm)
    sc.collection.objects.link(o); return o
def boite(dim,m,loc=(0,0,0),rot=(0,0,0),r=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=dim; bpy.ops.object.transform_apply(scale=True,location=False,rotation=False)
    b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=8; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
JAUNE=mat('j','#F5B81C',.22,0,.8); OR=mat('or','#F2B01E',.24,1,.3,.05); BLANC=mat('b','#FBF8F0',.55,0,.1,.06); ENCRE=mat('e','#0B4A3C',.4); ROUGE=mat('r','#E5341F',.3,0,.5); VERT=mat('v','#0A6B58',.35,0,.5)
def studio():
    lampe((-4,-6,6),(0,0,0),3.5,900,'#fff4dc'); lampe((5,-4,2),(0,0,0),3,260,'#dff5ec'); lampe((3,4,5),(0,0,0),2.5,900,'#ffd98a'); lampe((-5,3,0),(0,0,0),2,350,'#ffe9b8')
if quoi=='43':
    studio(); texte('43 €',JAUNE,3.1,.24,.035,0,rot=(math.pi/2,0,math.radians(7)),tm=None,esp=1.02).data.space_word=.42; camera((-.7,-12,-1.0),(0,0,0),62)
elif quoi=='-57':
    studio(); texte('−57€',ROUGE if len(sys.argv)<5 else JAUNE,3.0,.24,.035,0,rot=(math.pi/2,0,0),esp=1.07); camera((0,-12,-.9),(0,0,0),50)
elif quoi=='prix':
    studio(); r=(0,math.radians(7),math.radians(-9))
    o=boite((3.5,.16,1.65),BLANC,(0,0,0),r,.075); 
    t=texte('100 €',ENCRE,1.34,.03,.006,0,(0,0,0)); t.data.space_word=.4; t.parent=o; t.location=(.02,-.11,0); t.rotation_euler=(math.pi/2,0,0)
    s=boite((3.7,.12,.17),ROUGE,(0,0,0),(0,0,0),.065); s.parent=o; s.location=(0,-.24,0); s.rotation_euler=(0,math.radians(-19),0)
    camera((-1,-11,-.6),(0,0,0),85)
elif quoi in('piles','p20','p8','tas'):
    random.seed(4); lampe((-4,-6,7),(0,0,1.5),4,1300,'#fff2d6'); lampe((6,-3,3),(0,0,1),3,420,'#dff5ec'); lampe((2,6,5),(0,0,2),3,1500,'#ffcf70')
    def piece(x,y,z,rx=0,ry=0,rz=0):
        bpy.ops.mesh.primitive_cylinder_add(radius=.78,depth=.17,vertices=128,location=(x,y,z),rotation=(rx,ry,rz)); o=bpy.context.object; o.data.materials.append(OR); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=4; bpy.ops.object.shade_smooth()
        for s in(1,-1):
            bpy.ops.mesh.primitive_torus_add(major_radius=.64,minor_radius=.028,major_segments=128,location=(0,0,.088*s)); t=bpy.context.object; t.parent=o; t.data.materials.append(OR); bpy.ops.object.shade_smooth()
        e=texte('€',OR,.95,.035,.014,0,(0,0,.088),(0,0,-rz+.12)); e.parent=o; return o
    def pile(x,n):
        for k in range(n): piece(x+random.uniform(-.05,.05),random.uniform(-.05,.05),.085+k*.175,rz=random.random()*6)
    if quoi=='p20': pile(0,20)
    elif quoi=='p8': pile(0,8); piece(-1.15,-.75,.36,rx=.55,ry=-.25); piece(1.3,-.6,.085)
    elif quoi=='tas': piece(-1.6,-.3,.085); piece(-.2,-.8,.085); piece(.4,-.5,.36,rx=.4,ry=.25); piece(1.9,-.4,.085); piece(1.6,-.2,.27,rx=.05)
    else: pile(-1.75,21); pile(1.75,9); piece(.5,-1.15,.36,rx=.35,ry=.25)
    bpy.ops.mesh.primitive_plane_add(size=60); s=bpy.context.object; s.visible_camera=False; s.data.materials.append(mat('sol','#FFE9BE',.6))
    camera((0,-12.5,3.6),(0,0,1.75 if quoi in('piles','p20') else 1.0),60 if quoi in('piles','p20') else 66)
if quoi=='vol':
    lampe((-4,-6,7),(0,0,0),7,3200,'#fff2d6'); lampe((3,-9,2),(0,0,0),7,1500,'#fff0cf'); lampe((2,6,5),(0,0,0),3,1500,'#ffcf70')
    random.seed(11)
    for k,(x,z) in enumerate([(-3.6,1.5),(-1.6,2.3),(.6,1.2),(2.9,2.2),(3.8,-.4),(-3.9,-1.4),(-.9,-1.9),(1.9,-1.8)]):
        bpy.ops.mesh.primitive_cylinder_add(radius=.62,depth=.14,vertices=128,location=(x,0,z),rotation=(random.uniform(.5,2.2),random.uniform(-.9,.9),random.random()*3)); o=bpy.context.object; o.data.materials.append(OR); b=o.modifiers.new('b','BEVEL'); b.width=.03; b.segments=4; bpy.ops.object.shade_smooth()
        for q in(1,-1):
            bpy.ops.mesh.primitive_torus_add(major_radius=.5,minor_radius=.024,major_segments=96,location=(0,0,.073*q)); t=bpy.context.object; t.parent=o; t.data.materials.append(OR); bpy.ops.object.shade_smooth()
            e=texte('€',OR,.68,.02,.012,0,(0,0,.075*q),(0 if q>0 else math.pi,0,0)); e.parent=o
    camera((0,-12,0),(0,0,0),50)
sc.render.filepath=sortie; bpy.ops.render.render(write_still=True)
