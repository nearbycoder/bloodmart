"""Deputy Crumbs. A hand-shaped, seated raccoon with a ringed tail, long
guard hairs, five dexterous digits per paw and an articulated muzzle.
"""
import numpy as np
from mesh import Model,egg,union,norm,clamp,ease,mix,tint,weights,field,axis_normals,tube,ellipsoid,ROOT

def body(x,y,z):
    p=egg(x,y,z,(0.,.179,-.023),(.135,.161,.132))
    p=union(p,egg(x,y,z,(0.,.315,.006),(.105,.146,.112)),.056)
    p=union(p,egg(x,y,z,(0.,.401,.026),(.087,.089,.085)),.052)
    p=union(p,egg(abs(x),y,z,(.085,.113,.026),(.066,.097,.095)),.028)
    return p


def head(x,y,z):
    a=np.abs(x)
    p=egg(x,y,z,(.0,.498,.059),(.118,.098,.111))
    p=union(p,egg(a,y,z,(.061,.456,.089),(.075,.055,.066)),.017)
    p=union(p,egg(x,y,z,(.0,.472,.142),(.059,.046,.069)),.022)
    p=union(p,egg(x,y,z,(0.,.465,.19),(.032,.027,.037)),.012)
    p=union(p,egg(a,y,z,(.015,.457,.186),(.026,.021,.038)),.009)
    # Hollow the upper mask slightly, so each eye is seated inside the brow.
    return np.maximum(p,-egg(a,y,z,(.044,.506,.174),(.024,.019,.028)))


def pelt(xyz):
    x,y,z=xyz.T
    x=np.abs(x)
    side=ease(z,.019,.142)
    belly=ease(y,.06,.418)*ease(.142-x,0.,.144)*ease(z,.013,.097)
    base=mix(tint('493e37'),tint('83776d'),side*.51+belly*.327)
    base=mix(base,tint('cfbfad'),belly*.69)
    base=mix(base,tint('362e2a'),.58*ease(y,.176,0.))
    return base


def face(xyz):
    x,y,z=xyz.T
    x=np.abs(x)
    front=ease(z,.016,.11)
    center=ease(y,.398,.542)
    inches=ease(z,.036,.139)
    r=np.sqrt(((x-.109)/.059)**2+((y-.434)/.039)**2)
    cheeks=front*ease(y,.498,.46)
    gold=mix(tint('4a423d'),tint('918170'),.492*front+.21*center)
    light=tint('ecddbf')
    coal=tint('211c1b')
    # Cream eyebrows curve down to the sideburns.
    brow=.544-.135*(x-.040)-5.31*(x-.035)**2
    width=.012+.007*ease(x,.049,.08)
    pale=ease(abs(y-brow),width+.012,width-.003)*front
    gold=mix(gold,light,clamp(pale+cheeks*.813+front*ease(r,1.,.17)*.29))
    blaze=ease(x,.023,.006)*ease(y,.56,.547)*ease(y,.486,.54)*front
    gold=mix(gold,light,blaze*.89)
    # A sloping band does the work of a raccoon's black mask. Preserve the
    # narrow blaze on the bridge and dark teardrops below the eyes.
    mid=.509-.171*(x-.031)-2.94*(x-.041)**2
    band=(.025+.014*ease(x,.047,.091))*(.69+.31*ease(x,0.,.032))
    patch=ease(np.abs(mid-y),band+.004,band-.005)
    line=ease(x,.006,.025)*ease(x,.14,.111)*ease(z,.038,.098)
    mask=patch*line
    nose=ease(z,.129,.198)*ease(y,.451,.495)*ease(x,.025,.011)
    gold=mix(gold,coal,clamp(mask+nose*.79))
    gold=mix(gold,light,ease(z,.15,.202)*ease(y,.488,.459))
    ring=np.sqrt(((x-.044)/.025)**2+((y-.503)/.019)**2)
    gold=mix(gold,tint('100f13'),ease(ring,1.31,.63)*inches)
    crown=ease(y,.53,.594)*ease(x,.069,.018)
    browline=ease(y,.541,.556)*ease(y,.588,.561)*ease(x,.034,.005)*front
    return mix(gold,tint('322e28'),crown*.73+browline*.44)


def make_body(m):
    p,t=field(([-.17,-.008,-.196],[.17,.52,.19]),.0037,body,3720)
    p[:,1]=np.maximum(.014,p[:,1])
    n=axis_normals(p,t)
    y=p[:,1]
    w=mix(weights(0),weights(1),ease(y,.154,.344))
    w=mix(w,weights(2),ease(y,.333,.453))
    c=pelt(p)
    ao=.86+.14*ease(y,.067,.38)-.186*ease(y,.359,.448)
    m.add(p,t,c,w,n=n,ao=ao)
    flow=norm(np.stack([p[:,0]*1.49,-y*.4-.164,.015-p[:,2]],axis=-1))
    m.bristles(p,t,c,w,flow,2640,.017,n,mask=p[t][:,:,1].mean(1)>.021)
    # Seated head and muzzle.
    p,t=field(([-.15,.37,-.07],[.15,.619,.243]),.00186,head,5350)
    n=axis_normals(p,t)
    x,y,z=p.T
    w=mix(weights(2),weights(3),ease(y+.57*z,.381,.458))
    c=face(p)
    m.add(p,t,c,w,n=n,ao=.86+.14*ease(y,.42,.49))
    flow=norm(np.stack([x*1.78,-.068+.31*(y-.47),-.085-z*.487],axis=1))
    visible=p[t].mean(1)
    flanks=(visible[:,2]<.139)|(np.abs(visible[:,0])>.068)|(visible[:,1]>.564)
    m.bristles(p,t,c,w,flow,2170,.013,n,mask=flanks)
    m.bristles(p,t,c,w,flow,947,.005,n,mask=(~flanks)&(visible[:,1]>.46))
    # Underlip, dark mouth and the ridged, soft triangle of the nose.
    m.oval((0.,.438,.177),(.028,.0063,.034),'22171b',10)
    m.oval((0.,.431,.167),(.032,.01,.037),'c5b493',10,23)
    m.oval((0.,.437,.193),(.018,.0024,.016),'9b4e48',10,24)
    p,t=ellipsoid([0,.475,.221],[.024,.013,.013],sides=24)
    p[:,0]*=.824+(p[:,1]-.475)*14.7
    m.add(p,t,'241f22',3,27,far=.49)
    for sign in [-1.,1.]:
        m.oval([.0102*sign,.476,.232],[.0057,.0038,.0017],'05060b',3,24,(.0,.21*sign,.23*sign),10,6)
        for k in range(4):
            x=sign*(.016+k*.0037)
            y=.451+(k%2)*.0053
            z=.222-abs(x)*.3
            m.oval([x,y,z],[.0013,.0012,.0012],'574c3d',3,24,sides=7,rows=5,far=0)


def make_eyes(m):
    for s in [-1.,1.]:
        center=np.array([.044*s,.505,.1526])
        # Close from the upper eyelid, taking the glints with it.
        for scale,shade,kind,delta in [
            ((.0206,.01334,.0165),'261c19',26,(.0,.0,.0))]:
            p,t=ellipsoid(center+delta,scale,rot=(0.,.095*s,.071*s),sides=24,rows=15)
            channels=np.zeros((len(p),12))
            channels[:,1]=(.503-p[:,1])*5600
            channels[:,2]=-61.
            m.add(p,t,shade,3,kind,far=.34,channels=channels)
        # A narrow arc of dark fur covers the top and catches stray light.
        p,t,_=tube([(s*.024,.505,.156),(s*.033,.517,.159),(s*.048,.519,.154),(s*.063,.51,.147)],
                   [.0015,.0036,.0034,.0013],13,7)
        m.add(p,t,'20171b',3,24,far=.31)
        # Lower eyelid rim.
        p,t,_=tube([(s*.024,.505,.159),(s*.033,.494,.16),(s*.048,.492,.155),(s*.064,.502,.151)],
                   [.001,.0018,.002,.0005],13,6)
        m.add(p,t,'3e2d26',3,24,far=.21)
        for i in range(7):
            x=.025+i*.00204
            y=.456+(i%3)*.0046
            z=.214-.00274*i
            start=np.array([s*x,y,z])
            p,t,_=tube([start,start+[.034*s,.004*(i-1.66),.016],start+[.077*s,.005*(i-2.4),.018],
                           start+[s*(.109+i*.0016),.0075*(i-3.47),.019-.0012*i]],
                       [.000379,.00032,.000239,.000028],9,4)
            m.add(p,t,'d5c6a8' if i%3 else '493831',3,24,far=0)


def make_ears(m):
    for sign in [1.,-1.]:
        ear=11 if sign==1. else 12
        # Cross sections fan upward into rounded points, with a concave
        # auricle and a raised, ivory border continuous around the rim.
        rings=28
        cols=28
        pts=[]
        shades=[]
        tris=[]
        for j in range(2*rings+1):
            q=(j-rings)/rings
            r=1.-q*q
            for i in range(cols):
                a=i*2*np.pi/cols
                top=np.cos(a)
                x=r*np.sin(a)*(.040-.011*top)
                y=r*top*.057
                z=.035*np.exp(-((r-.876)/.294)**2)+.01*r if q<=0. else -.022+.054*r**3
                pts.append([sign*(.098+.512*y+.884*x),.561+.884*y-.512*x,.036+z-.427*x])
                color=mix(tint('402f2a'),tint('987964'),1.-r)
                color=mix(color,tint('e0d1b2'),ease(r,.69,.913)) if q<=0 else mix(tint('514238'),tint('baab90'),ease(r,.52,.949))
                shades.append(color)
                if j>0:
                    a=(j-1)*cols+i
                    b=(j-1)*cols+(i+1)%cols
                    tris.extend([(a,b,a+cols),(b,b+cols,a+cols)])
        p=np.array(pts)
        t=np.array(tris)
        if sign<0:t=t[:,::-1]
        c=np.array(shades)
        n=axis_normals(p,t)
        m.add(p,t,c,ear,n=n,far=.189)
        flow=np.broadcast_to([.361*sign,1.,-.17],p.shape)
        m.bristles(p,t,c,ear,flow,360,.008,n)

def make_legs(m):
    for sign in [1.,-1.]:
        arm=4 if sign>0 else 7
        # Wrist and forearm.
        center=np.array([.063*sign,.326,.167])
        line=np.array([[.073,.366,.031],[.098,.311,.042],[.106,.266,.073],[.093,.266,.116],[.075,.289,.149],[.062,.326,.17]])
        line[:,0]*=sign
        p,t,percent=tube(line,[.042,.039,.034,.029,.024,.016],19,18,up=(0.,0.,1.))
        c=mix(tint('857363'),tint('2e2524'),ease(percent,.155,.691))
        c*=1.-.254*ease(percent,.6,.986)[:,None]
        w=mix(weights(arm),weights(arm+1),ease(percent,.29,.58))
        w=mix(w,weights(arm+2),ease(percent,.75,.95))
        m.add(p,t,c,w)
        flow=norm(p-[.092*sign,.251,.01])
        m.bristles(p,t,c,w,flow,467,.008)
        m.oval(center,[.019,.034,.0195],'251f21',arm+2,23,(.225,0.,.341*sign))
        # Tapering front digits and hooked claws.
        for j in range(5):
            start=center+np.array([.003*sign,.013-.002*abs(j-2),.0067*(j-2)])
            end=start+[-sign*(.026-.003*abs(j-2)),.028-.005*abs(j-2),.003*(j-2)]
            p,t,_=tube([start,start+[.0007*sign,.013,.0],end+[.008*sign,-.001,0.],end],
                       [.0053,.0054,.0041,.0026],7,6)
            m.add(p,t,'342729' if j%2 else '281f20',arm+2,23)
            p,t,_=tube([end+[.0026*sign,0.,0.],end,end+[-.0035*sign,-.0045,0.]],
                       [.00254,.00211,.00011],4,5)
            m.add(p,t,'827568',arm+2,24,far=0)
        # A pair of padded hind paws with five separate long toes.
        at=np.array([sign*.088,.032,.083])
        m.oval(at,[.041,.027,.072],'342b29',0,23,(.14,sign*.234,.0))
        for j in range(5):
            root=at+[(j-2)*.0123*sign,.0,.04]
            end=root+[sign*(.012+.005*(j-2)),-.023,.049-.0065*abs(j-2)]
            p,t,_=tube([root,(root+end)*.5+[0.,.002,0.],end],
                       [.0103,.0087,.0044],8,7)
            m.add(p,t,'362a26',0,23)
            p,t,_=tube([end-[0.,0.,.003],end,end+[.002*sign,-.0034,.006]],
                       [.0047,.0041,.00018],4,6)
            m.add(p,t,'524138',0,24,far=0)


def make_tail(m):
    line=np.array([[-.068,.146,-.116],[-.144,.106,-.124],[-.241,.079,-.083],[-.312,.103,-.008],
                   [-.348,.156,.026],[-.361,.222,.024],[-.348,.274,.015],[-.321,.303,.002]])
    p,t,u=tube(line,[.032,.042,.06,.066,.065,.056,.041,.0017],81,23)
    dark=ease(np.cos(u*2*np.pi*4.32-.614),-.309,.177)
    dark=clamp(dark+ease(u,.907,.968))
    c=mix(tint('b4a28a'),tint('332b29'),dark)
    c*=.71+.29*ease(p[:,1],0.,.136)[:,None]
    w=mix(weights(0),weights(13),ease(u,.009,.28))
    w=mix(w,weights(14),ease(u,.233,.463))
    w=mix(w,weights(15),ease(u,.566,.781))
    m.add(p,t,c,w,far=.179)
    centroids=p.reshape(81,23,3).mean(axis=1)
    along=norm(np.gradient(centroids,axis=0))
    m.bristles(p,t,c,w,np.repeat(along,23,axis=0),2107,.016)
    return np.array([line[0],line[2],line[5]])


if __name__=='__main__':
    m=Model()
    make_body(m)
    make_eyes(m)
    make_ears(m)
    make_legs(m)
    tail=make_tail(m)
    m.write('crumbs')
    anchors=np.array([[0.,.16,-.025],[0.,.196,0.],[0.,.36,.014],[0.,.426,.029],
                      [.073,.346,.031],[.106,.266,.073],[.062,.313,.161],
                      [-.073,.346,.031],[-.106,.266,.073],[-.062,.313,.161],
                      [0.,.445,.139],[.073,.534,.04],[-.073,.534,.04],*tail])
    parents=[-1,0,1,2,1,4,5,1,7,8,3,3,3,0,13,14]
    text=['/// Deputy Crumbs. Generated by tools/fauna/raccoon.py.','namespace bloodmart','',
          'pub const CRUMB_PARENTS:[i32;16]=['+', '.join(map(str,parents))+']',
          'pub const CRUMB_BIND:[f32;48]=[']
    for row in anchors.reshape(4,12):
        text.append('    '+', '.join(f'{x:.5f}' for x in row)+',')
    text+= [']','']
    (ROOT/'game/crumbs.blood').write_text('\n'.join(text))
