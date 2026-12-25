import { create } from 'zustand';
import { User } from '@aapnidukan/shared';
import { api } from '@/lib/api';
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth:(user: User)=>void;
  setUser:(user: User)=>void;
  logout:()=>void;
  checkAuth:()=>Promise<void>;
}
let checking: Promise<void>|null=null;
let revision=0;
export const useAuthStore=create<AuthState>((set)=>({
  user:null,isAuthenticated:false,isLoading:true,
  setAuth:(user)=>{revision++;set({user,isAuthenticated:true,isLoading:false});},
  setUser:(user)=>set({user,isAuthenticated:!!user}),
  logout:()=>{revision++;set({user:null,isAuthenticated:false,isLoading:false});void api.post('/auth/logout',{}).catch(()=>{});},
  checkAuth:()=>{
    if(checking)return checking;
    const version=revision;
    checking=api.get('/auth/profile').then(response=>{
      if(version===revision)set({user:response.data.data.user,isAuthenticated:true,isLoading:false});
    }).catch(()=>{
      if(version===revision)set({user:null,isAuthenticated:false,isLoading:false});
    }).finally(()=>{checking=null;});
    return checking;
  }
}));
