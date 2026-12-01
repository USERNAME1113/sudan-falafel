import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {Outlet,createRootRouteWithContext,HeadContent,Scripts} from '@tanstack/react-router';
import {useEffect,type ReactNode} from 'react';
import appCss from '../styles.css?url';
import meta from '../app-meta.json';
declare const __HF_DESIGN_INSPECTOR__:boolean;
export const Route=createRootRouteWithContext<{queryClient:QueryClient}>()({
 head:()=>({meta:[{charSet:'utf-8'},{name:'viewport',content:'width=device-width,initial-scale=1'},{title:meta.og_title},{name:'description',content:meta.og_description}],links:[{rel:'stylesheet',href:appCss},{rel:'icon',href:meta.favicon_url},{rel:'canonical',href:'https://sudan-falafel-orders.higgsfield.app/'}]}),
 shellComponent:Shell,component:Root,
 notFoundComponent:()=> <main dir="rtl"><h1>העמוד לא נמצא</h1><a href="/order/index.html">למערכת ההזמנות</a></main>,
 errorComponent:()=> <main dir="rtl"><h1>לא ניתן לטעון את הדף כרגע</h1><a href="/order/index.html">נסו שוב</a></main>
});
function Shell({children}:{children:ReactNode}){return <html lang="he" dir="rtl"><head><HeadContent/></head><body>{children}<Scripts/></body></html>}
function Root(){const {queryClient}=Route.useRouteContext();useEffect(()=>{if(__HF_DESIGN_INSPECTOR__)void import('../module/design-inspector/runtime').then(({installHiggsfieldDesignInspector})=>installHiggsfieldDesignInspector()).catch(()=>{})},[]);return <QueryClientProvider client={queryClient}><Outlet/></QueryClientProvider>}
