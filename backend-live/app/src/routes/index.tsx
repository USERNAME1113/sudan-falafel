import {createFileRoute} from '@tanstack/react-router';
import {useEffect} from 'react';
import {orderMarkup} from '../order-markup';
export const Route=createFileRoute('/')({head:()=>({meta:[{title:'הזמנות | הפלאפל של הסודן'},{name:'description',content:'הרכבת הזמנת פלאפל ושמירת בקשת איסוף במסד הנתונים של החנות'}],links:[{rel:'stylesheet',href:'/order/style.css'}]}),component:Orders});
function Orders(){useEffect(()=>{const s=document.createElement('script');s.src='/order/app.js';document.body.append(s);return()=>s.remove()},[]);return <div dangerouslySetInnerHTML={{__html:orderMarkup}}/>}
