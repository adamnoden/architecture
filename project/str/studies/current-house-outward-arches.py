"""Re-solve the same eight openings for one outward160/180 RC width control."""
from functools import lru_cache
from itertools import product
from pathlib import Path
import json
import hashlib
import math
import os
import runpy
import sys

D=Path(__file__).resolve().parent
arguments=sys.argv[:]
bearing_trial='--bearing' in arguments
# Only the explicit comparison may split. Generation stays on the serial path.
workers=os.environ.get('STR_OUTWARD_WORKERS','1')
if workers not in ('1','2') or (workers=='2' and arguments[1:] not in (['--check'],['--bearing','--check'])):
    raise ValueError('expected serial default or opt-in two-worker --check')
stripe=globals().get('_outward_stripe')
parallel=workers=='2' and stripe is None
cases=[(.2,.15,True,True),(.35,.25,True,True),(.2,.08,False,False),(.35,.25,False,True)]
widths=(180,) if bearing_trial else (160,180)
if parallel:
    batch=runpy.run_path(str(D/'outward_arch_workers.py'))
    baseline=batch['snapshot'](D)
sys.argv=[arguments[0],'--check']
Space=runpy.run_path(str(D/'arch-space-kernel.py'))['SpaceArch']
Normal=runpy.run_path(str(D/'arch-normal-kernel.py'))['NormalArch']
geometry_module=runpy.run_path(str(D/'arch-width-geometry.py'))
geometry=geometry_module['control'];cage=geometry_module['cage']
# Development and steel position are explicit assumptions of this local section
# comparison. All torsion is still charged to the four continuous H16 corner bars.
supplement_diameter=25
supplement_cap=200  # MPa, tension only, with no compressive strength credit
last_credited_station=1
free_tip_station=12  # two thirds of the 18-element arc, measured from the L pier
def central_bar_limits(capacity,cell,axial_lower,corner_fraction,stress_cap,radial_offset,normal_offset):
    b,h=cell['b'],cell['h']
    def least(breadth,depth,rows,offset):
        offsets=(-offset,offset) if offset else (0,)
        return min(capacity(breadth,depth,*rows,n,reverse,corner_fraction,
                            (depth/2+offset,supplement_diameter,stress_cap))
                   for n in (axial_lower,axial_lower+2) for reverse in (False,True) for offset in offsets)
    return least(b,h,cell['xs'],radial_offset),least(h,b,cell['ys'],normal_offset)

def nominal_datum_challenge(capacity,cell,witness):
    # Test the same load case with the bar positioned from the nominal datum.
    # A 10 mm one-sided form loss moves the centre another 5 mm.
    ratios={}
    for name,radial,normal in [('radialOnly',10,5),('bothAxes',10,10)]:
        rs,rw=central_bar_limits(capacity,cell,2*math.floor(witness['axialKN']/2),
                                 witness['cornerYieldFraction'],supplement_cap,radial,normal)
        ratios[name]=round(witness['strongDemandKNm']/rs+witness['weakDemandKNm']/rw,6)
    return ratios

def skewback_contact(reactions, offset, cosine, sine, width):
    # Inward tangent (cos,0,sin); local Y measures across the wall. Shift
    # the complete reaction from the house axis to the actual bearing centre.
    fx,fy,fz = (reactions[i]/1000 for i in (0,6,1))
    mx = (reactions[7]-offset*fz)/1000  # kNm
    mz = (reactions[8]+offset*fx)/1000
    assert abs(reactions[2]) < 1e-6
    normal = cosine*fx+sine*fz
    radial_moment = -sine*mx+cosine*mz
    # Give the contact its entire nominal width, with singular edge
    # pressures admitted. Even this optimistic test requires both >= 0.
    edges = [normal/2+sign*radial_moment*1000/width for sign in (-1,1)]
    return {'forceXYZkN':[fx,fy,fz], 'centroidMomentsXYZkNm':[mx,0.,mz],
            'normalCompressionKN':normal, 'edgeEquivalentKN':edges}


controls=[]
if parallel:
    controls,messages=batch['collect'](widths,cases,baseline,arguments[1:])
elif stripe is not None:
    messages=[]
for width in (() if parallel else widths):
    if stripe is not None:
        messages.append(sys.stdout.tell())
    s=runpy.run_path(str(D/'current-house-coupled-arches.py'),init_globals={
        'arch_model_only':True,'arch_normal_width':width
    })
    api=runpy.run_path(str(D/'current-house-spatial-arches.py'),init_globals={
        'SPATIAL_FUNCTIONS_ONLY':True,'ARCH_CONTEXT':s
    })
    Structure=api['Structure'];capacity=api['mr'];p=s['p']
    width_results=[]
    for cracked,torsion,all_bearings,yaw_join in (cases if stripe is None else cases[stripe::2]):
        structure=Structure(s,torsion)
        member=Space(s,width,cracked,release_near_rotation=bearing_trial)
        normal=Normal(s,cracked)
        count=96+(8 if yaw_join else 0)
        modes=structure.coords[:count]
        flexible=[[structure.flexibility(left,right,all_bearings) for right in modes] for left in modes]
        assert max(abs(flexible[i][j]-flexible[j][i]) for i in range(count) for j in range(count))<2e-8
        window_indices=[list(range(6*a,6*a+6))+list(range(48+6*a,54+6*a)) for a in range(8)]
        stiffness=[[0.]*96 for _ in range(96)]
        for indices in window_indices:
            for column,j in enumerate(indices):
                for row,i in enumerate(indices):
                    stiffness[i][j]=member.columns[column][row]
        matrix=[]
        for i in range(count):
            row=[]
            for j in range(count):
                if j>=96:
                    row.append(flexible[i][j])
                    continue
                a=(j%48)//6
                row.append(float(i==j)+sum(flexible[i][k]*stiffness[k][j] for k in window_indices[a]))
            matrix.append(row)
        solve=p['fac'](matrix)
        def embed(a,values):
            out=[0.]*count
            for i,value in zip(window_indices[a],values):
                out[i]=value
            return out
        def ends(a,displacement):
            return [displacement[i] for i in window_indices[a]]
        def normal_rhs(load):
            out=[0.]*member.size
            for node,base in normal.index.items():
                for old,new in [(0,1),(1,3),(2,5)]:
                    out[member.index[node]+new]+=load[base+old]
            return out
        empty=[0.]*member.size
        zero=[0.]*12
        gravities=[]
        fixed_gravity=[0.]*count
        for a in range(8):
            ceiling=lambda x,a=a:s['ceiling_actions'][a][x]
            load,member_load=member.gravity(ceiling)
            gravities.append((load,member_load))
            reaction=embed(a,member.response(zero,load)[1])
            fixed_gravity=[x+y for x,y in zip(fixed_gravity,reaction)]
            measured=member.global_totals(load)
            recovered=member.applied_reaction_totals(member.response(zero,load)[1])
            assert max(abs(x+y) for x,y in zip(measured,recovered))<1e-6
        gravity_displacement=solve([-v for v in s['mul'](flexible,fixed_gravity)])

        def applied(a,pressure,point,remove_old):
            _,_,_,_,sill,_=api['layouts'][a]
            load,near,origin=normal.loads(sill,pressure,point)
            rhs=normal_rhs(load)
            fixed=embed(a,member.response(zero,rhs)[1])
            before=[0.]*count
            for x,z,force in near:
                coordinate=structure.near_normal(a,x,z)
                structure.prepare(coordinate)
                for i,mode in enumerate(modes):
                    before[i]+=force*structure.flexibility(mode,coordinate,all_bearings)
            removed=[0.]*count
            if remove_old:
                coordinate=api['withdraw_old'](structure,a,origin)
                for i,mode in enumerate(modes):
                    removed[i]=structure.flexibility(mode,coordinate,all_bearings)
                    before[i]+=removed[i]
            answer=solve([v-f for v,f in zip(before,s['mul'](flexible,fixed))])
            return answer,rhs,solve(removed)

        pressure=[applied(a,2.25,None,True) for a in range(8)]
        points={(a,x):applied(a,0,(1500,x),False) for a in range(8) for x in (1360,2240)}

        def flatten(displacement,load,local_load=None):
            response=member.local_actions(member.response(displacement,load)[0],local_load)
            return [(*r['endAxial'],*r['strong'],*r['weak'],r['torsion']) for r in response]
        reaction_changes={}
        increments={}
        for (loaded,x),(displacement,load,_) in points.items():
            for a in range(8):
                local_load=load if a==loaded else empty
                increments[loaded,x,a]=flatten(ends(a,displacement),local_load)
                if bearing_trial:
                    reaction_changes[loaded,x,a]=member.response(ends(a,displacement),local_load)[1]
        cells={(i,adverse):cage(width,e['kind'],(e['left'][1]+e['right'][1])/2,adverse)
               for i,e in enumerate(member.elements) for adverse in (False,True)}
        # These geometric terms do not depend on the signed load state or end.
        # Keep the original operation grouping when preparing each cell.
        steel_area=4*math.pi*16**2/4
        longitudinal_strength=steel_area*(500/1.15)
        cell_checks={}
        for (element,adverse),c in cells.items():
            if member.elements[element]['kind']=='knee':
                continue
            prefix='adverse' if adverse else 'nominal'
            b,h,xs,ys=(c[k] for k in ('b','h','xs','ys'))
            area,perimeter=c['cellArea'],c['cellPerimeter']
            zs=.85*min(h-xs[0],xs[1]);zw=.85*min(b-ys[0],ys[1])
            nu=.6*(1-30/250);fcd=17;teff=b*h/(2*(b+h))
            cell_checks[element,adverse]=(prefix,area,perimeter,2*area,2*zs,2*zw,
                nu*fcd*area*teff,.5*nu*fcd*b*zs,.5*nu*fcd*h*zw,
                prefix+'LongitudinalRatio',prefix+'Ratio',prefix+'Link',prefix+'Strut')
        @lru_cache(None)
        def resistance(element,axial_lower,adverse,fraction):
            c=cells[element,adverse];b,h,xs,ys=(c[k] for k in ('b','h','xs','ys'))
            strong=min(capacity(round(b,4),h,*xs,n,sign,fraction) for n in (axial_lower,axial_lower+2) for sign in (False,True))
            weak=min(capacity(h,round(b,4),*(round(v,4) for v in ys),n,sign,fraction) for n in (axial_lower,axial_lower+2) for sign in (False,True))
            return strong,weak

        @lru_cache(None)
        def arch_with_central_bar(axial_lower,adverse,fraction,stress_cap):
            offset=5 if adverse else 0
            return central_bar_limits(capacity,cells[0,adverse],axial_lower,fraction,stress_cap,offset,offset)

        central_witnesses={}
        # Each internal station has two member ends. Keep the larger interaction.
        station_count=len(member.arc)
        assert station_count==19 and all(e['kind']=='arch' for e in member.elements[:station_count-1])
        four_bar_profile=[0.]*station_count
        central_profile=[0.]*station_count
        maxima={name:[0.,0.] for name in ('nominalRatio','adverseRatio','nominalLink','adverseLink','nominalLongitudinalRatio','adverseLongitudinalRatio','nominalStrut','adverseStrut')}
        witnesses={}
        observations=0
        worst_seat={}
        if bearing_trial:
            half=s['w']/2
            sine=half/s['ri']
            cosine=math.sqrt(1-sine**2)
            peers=[next(b for b in range(8) if a!=b and s['corner_windows'][b][0]==window[0])
                   for a,window in enumerate(s['corner_windows'])]
        for wind_index,wind_case in enumerate(s['updated_wind']):
            wind_code,roof_wind=wind_case[:2]
            floor=s['m']['recover']([0.]*8,p['floorLoadCases'][id(roof_wind)])[0]
            wind=solve([structure.background(mode,roof_wind,floor) for mode in modes])
            exposed=[a for a in range(8) if api['active'](wind_code,a)]
            base=[x+y for x,y in zip(gravity_displacement,wind)]
            for pressure_sign in (1,-1):
                normal_base=base[:]
                for a in exposed:
                    normal_base=[x+pressure_sign*y+(1-pressure_sign)*z for x,y,z in zip(normal_base,pressure[a][0],pressure[a][2])]
                background=[]
                near_reactions=[]
                for a,(gravity,gravity_local) in enumerate(gravities):
                    load=[x+pressure_sign*y for x,y in zip(gravity,pressure[a][1])] if a in exposed else gravity
                    background.append(flatten(ends(a,normal_base),load,gravity_local))
                    if bearing_trial:
                        near_reactions.append(member.response(ends(a,normal_base),load)[1])
                for loaded,x,point_sign in product(range(8),(1360,2240),(1,-1)):
                    if bearing_trial:
                        seats=[skewback_contact([r+point_sign*dr for r,dr in zip(base,reaction_changes[loaded,x,a])],
                                                  member.offset(member.arc[0]),cosine,sine,width)
                               for a,base in enumerate(near_reactions)]
                        for a,seat in enumerate(seats):
                            for measure,quantity in [('compression',seat['normalCompressionKN']),('edge',min(seat['edgeEquivalentKN']))]:
                                if measure not in worst_seat or quantity < worst_seat[measure]['minimumKN']:
                                    worst_seat[measure]={'minimumKN':quantity,'wind':wind_index,'pressureSign':pressure_sign,
                                                         'loadedWindow':loaded,'pointX':x,'pointSign':point_sign,
                                                         'window':a,'seat':seat,'otherWindow':peers[a],'otherSeat':seats[peers[a]]}
                    for a,base_actions in enumerate(background):
                        for element,(raw,delta) in enumerate(zip(base_actions,increments[loaded,x,a])):
                            e=member.elements[element]
                            if e['kind']=='knee':
                                continue
                            n1,n2,vs1,ms1,vs2,ms2,vw1,mw1,vw2,mw2,tor=(v+point_sign*d for v,d in zip(raw,delta))
                            kind=int(e['kind']=='jamb')
                            vw=max(abs(vw1),abs(vw2));vs=max(abs(vs1),abs(vs2))
                            for adverse in (False,True):
                                (prefix,area,perimeter,twice_area,twice_zs,twice_zw,
                                 torsion_strut_denominator,strong_strut_denominator,weak_strut_denominator,
                                 longitudinal_key,ratio_key,link_key,strut_key)=cell_checks[element,adverse]
                                torsion_flow=abs(tor)*1e6/twice_area
                                # At theta45 the total longitudinal tie is q*uk.
                                # Share it equally among four corner bars before
                                # evaluating flexure/axial with those SAME bars.
                                reserved=torsion_flow*perimeter/longitudinal_strength
                                maxima[longitudinal_key][kind]=max(maxima[longitudinal_key][kind],reserved)
                                # Retain 5% authored steel-strength uncertainty,
                                # then round remaining strength DOWN to 1% bins.
                                fraction=max(.01,math.floor((.95-reserved)*100)/100)
                                for end,(n,ms,mw) in enumerate(((-n1,abs(ms1),abs(mw1)),(-n2,abs(ms2),abs(mw2)))):
                                    rs,rw=resistance(element,2*math.floor(n/2),adverse,fraction)
                                    ratio=ms/rs+mw/rw if reserved<.95 else 1e6
                                    if ratio>maxima[ratio_key][kind]:
                                        maxima[ratio_key][kind]=ratio
                                        witnesses[prefix+'Ratio/'+str(kind)]=[wind_index,loaded,a,x,point_sign,pressure_sign,element,n,ms,mw,rs,rw,tor,reserved,fraction,end]
                                    if width==180 and not kind and not bearing_trial:
                                        axial_lower=2*math.floor(n/2)
                                        station=element+end
                                        # Between the last credited station and the tip, remove
                                        # displaced concrete but give the extra steel zero strength.
                                        central_strong,central_weak=rs,rw
                                        if station<=free_tip_station:
                                            cap=supplement_cap if station<=last_credited_station else 0.
                                            central_strong,central_weak=arch_with_central_bar(axial_lower,adverse,fraction,cap)
                                        central_ratio=ms/central_strong+mw/central_weak if reserved<.95 else 1e6
                                        if adverse:
                                            four_bar_profile[station]=max(four_bar_profile[station],ratio)
                                            central_profile[station]=max(central_profile[station],central_ratio)
                                        if central_ratio>central_witnesses.get(prefix,{}).get('ratio',0):
                                            central_witnesses[prefix]={
                                                'ratio':central_ratio,'wind':wind_index,'loadedWindow':loaded,
                                                'window':a,'pointX':x,'pointSign':point_sign,'pressureSign':pressure_sign,
                                                'element':element,'end':end,'axialKN':n,'torsionKNm':tor,
                                                'cornerTorsionFraction':reserved,'cornerYieldFraction':fraction,
                                                'strongDemandKNm':ms,'weakDemandKNm':mw,
                                                'strongResistanceKNm':central_strong,'weakResistanceKNm':central_weak}
                                flow=torsion_flow+max(vs*1000/twice_zs,vw*1000/twice_zw)
                                if flow>maxima[link_key][kind]:
                                    maxima[link_key][kind]=flow
                                    witnesses[prefix+'Link/'+str(kind)]=[wind_index,loaded,a,x,point_sign,pressure_sign,element,tor,vs,vw,area,perimeter]
                                # Dated theta45 thin-wall/variable-angle-truss
                                # comparison, conservative sum of both shear axes.
                                strut=abs(tor)*1e6/torsion_strut_denominator+vs*1000/strong_strut_denominator+vw*1000/weak_strut_denominator
                                maxima[strut_key][kind]=max(maxima[strut_key][kind],strut)

                        observations+=1
        row={'crackedEI':cracked,'LAndUpstandTorsionFactor':torsion,'allLowerBearings':all_bearings,'floorRoofYawJoin':yaw_join,
             'maximumSameStateActions':maxima,'governingStates':witnesses,'memberWindowRecoveries':observations,
             'H6Minimum5p7MaximumPitch58NPerMM':math.pi*5.7**2/4*500/1.15/58}
        if bearing_trial:
            row['nearBearing']=worst_seat
        if central_witnesses:
            row['centralH25Arch']={'governingEnds':central_witnesses,
                                   'adverseFourBarProfile':four_bar_profile,
                                   'nominalDatumSensitivity':nominal_datum_challenge(capacity,cells[0,True],central_witnesses['adverse']),
                                   'adverseWithSupplementProfile':central_profile,
                                   'lastCreditedStation':last_credited_station,'freeTipStation':free_tip_station,
                                   'barDiameterMm':supplement_diameter,'stressCapMPa':supplement_cap}
        width_results.append(row)
        if stripe is None: print('OUTWARD ARCH',width,cracked,torsion,maxima,flush=True)
    controls.append({'geometry':geometry(width),'coupled':width_results})
sys.argv=arguments
source_names=['arch-space-kernel.py','arch-width-geometry.py','arch-space-flexibility.py','arch-normal-kernel.py','current-house-coupled-arches.py','current-house-spatial-arches.py','current-house-window-receivers.json','current-house-arch-detail.json']
result={'sources':{name:hashlib.sha256((D/name).read_bytes()).hexdigest() for name in source_names},'role':'Full member-centroid three-dimensional RC width control. Both widths move outward while the occupied inner face stays fixed. Includes the changed near-L Ixy/torsion band. Full foundation delivery, root stress fields, cage, mass intersections, shear-centre transition and thermal/weather/renewal joins remain under development.',
        'controls':controls,'method':'JRC Walraven 2008 slides83-87, thin-wall torsion at theta45; C30 fcd17/nu0.528, four H16 ties, same-state longitudinal reserve before biaxial bending. Authored comparison only, not current-code compliance. The 5% steel reserve and cast -10/setout5 challenges are requirements to qualify, not delivered bounds. K uses nominal sections; minimum-section stiffness, longitudinal shear-shift anchorage and full all-head transfer remain open.', 'methodSource':'https://eurocodes.jrc.ec.europa.eu/sites/default/files/2022-06/EN1992_1_Walraven.pdf','admitted':False}
if bearing_trial:
    result['role']='Trial near-spring joint releases rotation about the wall normal; all other nominal kinematics retained. Signed contact at each window with the other corner arm on the same state. No contact, joint or construction acceptance.'
path=D/('current-house-arch-bearing.json' if bearing_trial else 'current-house-outward-arches.json')
text=json.dumps(result,indent=2,sort_keys=True)+'\n'
if stripe is None:
    if parallel:
        batch['verify'](D,baseline,path,text)
        for width,control,message in zip(widths,controls,messages,strict=True):
            sys.stdout.write(message)
            for item in control['coupled']:
                print('OUTWARD ARCH',width,item['crackedEI'],item['LAndUpstandTorsionFactor'],item['maximumSameStateActions'],flush=True)
    elif '--check' in sys.argv:
        assert path.read_text()==text
    else:
        path.write_text(text)
