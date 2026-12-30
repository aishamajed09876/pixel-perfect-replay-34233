import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {useQuery,useQueryClient,useMutation} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import type {User} from '@supabase/supabase-js';
import {supabase} from '@/integrations/supabase/client';
import {loadKenzi,completeActivity,saveGoal,deposit} from '@/lib/kenzi.functions';
import {demoChild,activityReward,type ChildState} from '@/lib/kenzi';
import {toast} from 'sonner';
function useKenziState(){
 const [user,setUser]=useState<User|null>(null);const [ready,setReady]=useState(false);const [demo,setDemo]=useState<ChildState>(demoChild);const qc=useQueryClient();
 useEffect(()=>{let live=true;supabase.auth.getSession().then(({data})=>{if(live){setUser(data.session?.user??null);setReady(true);}});const {data}=supabase.auth.onAuthStateChange((_event,session)=>{setUser(session?.user??null);setReady(true);});return()=>{live=false;data.subscription.unsubscribe();};},[]);
 const load=useServerFn(loadKenzi);const query=useQuery({queryKey:['kenzi',user?.id],queryFn:()=>load(),enabled:!!user,staleTime:10000});
 const child=query.data?.child??demo;const isDemo=!user||!query.data?.child;
 const complete=useServerFn(completeActivity);const goalFn=useServerFn(saveGoal);const depositFn=useServerFn(deposit);
 const refresh=()=>qc.invalidateQueries({queryKey:['kenzi']});
 const activity=useMutation({mutationFn:async({id,answer}:{id:string;answer:number})=>{if(isDemo){const r=activityReward(id,answer,demo.completed);if(r.reward)setDemo(c=>({...c,points:c.points+r.reward,completed:[...c.completed,id]}));return r;}const r=await complete({data:{childId:child.id,activityId:id,answer}});await refresh();return r;},onError:()=>toast.error('تعذر حفظ النشاط. حاول مرة أخرى.')});
 const goal=useMutation({mutationFn:async({name,target}:{name:string;target:number})=>{if(isDemo){setDemo(c=>({...c,goals:[...c.goals,{id:crypto.randomUUID(),name,target,saved:0}]}));return;}await goalFn({data:{childId:child.id,name,target}});await refresh();},onError:()=>toast.error('تعذر حفظ الهدف.')});
 const add=useMutation({mutationFn:async({id,amount}:{id:string;amount:number})=>{if(isDemo){setDemo(c=>({...c,goals:c.goals.map(g=>g.id===id?{...g,saved:g.saved+amount}:g)}));return;}await depositFn({data:{goalId:id,amount}});await refresh();},onError:()=>toast.error('تعذر حفظ المبلغ.')});
 return {user,ready,child,isDemo,profile:query.data?.profile,loading:query.isLoading,error:query.error,activity,goal,add,refresh};
}
type Value=ReturnType<typeof useKenziState>;const Ctx=createContext<Value|null>(null);
export function KenziProvider({children}:{children:ReactNode}){const state=useKenziState();return <Ctx.Provider value={state}>{children}</Ctx.Provider>;}
export function useKenzi(){const ctx=useContext(Ctx);if(!ctx)throw new Error('KenziProvider missing');return ctx;}
