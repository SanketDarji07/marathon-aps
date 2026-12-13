import {createClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const configured=Boolean(url&&key&&!url.includes('YOUR_PROJECT')&&!key.startsWith('YOUR_'));
const supabase=configured?createClient(url,key):null;
export async function call(action,payload={}){
 if(!supabase)throw new Error('Registration service is not configured. Please contact the organising branch.');
 let {data:{session}}=await supabase.auth.getSession();
 if(!session){const {data,error}=await supabase.auth.signInAnonymously();if(error)throw error;session=data.session;}
 const {data,error}=await supabase.functions.invoke('marathon',{body:{action,...payload}});
 if(error){let message='Registration service could not complete the request. Please try again.';try{message=(await error.context.json()).error||message}catch{}throw new Error(message)}
 return data;
}
let scriptPromise;
export function loadCheckout(){if(window.Razorpay)return Promise.resolve();return scriptPromise??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=resolve;script.onerror=()=>{scriptPromise=null;reject(new Error('Could not load secure checkout. Try again.'))};document.head.append(script)})}
