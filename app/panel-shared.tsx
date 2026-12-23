"use client";
import {fa,money} from "../money";
import {Printer,Download} from "lucide-react";
export function csv(file:string,rows:(string|number)[][]){
 const body=rows.map(r=>r.map(x=>{const v=String(x);return '"'+(/^\s*[=+@-]/.test(v)?"'":"")+v.replaceAll('"','""')+'"'}).join(",")).join("\r\n");
 const a=document.createElement("a");a.download=file+".csv";a.href=URL.createObjectURL(new Blob(["\ufeff",body],{type:"text/csv;charset=utf-8"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export function Export({rows,file}:{rows:(string|number)[][],file:string}){return <button type="button" className="outline" onClick={()=>csv(file,rows)}><Download size={16}/>خروجی CSV</button>}
export function printCard(el:HTMLElement){
 el.classList.add("printNow");try{window.print()}finally{el.classList.remove("printNow")}
}
type InvoiceOrder={id:string;createdAt:Date;publicCode:string|null;discount:number;shipping:string;fee:number;total:number;tracking:string;recipient?:string;phone?:string;province?:string;city?:string;postal?:string;address:string;status:string;payment:{reference:string|null}|null;items:{name:string;qty:number;price:number}[];events:{status:string;createdAt:Date}[]};
export function Invoice({o}:{o:InvoiceOrder}){
return <div className="receipt"><div className="phead"><strong>صورت‌حساب سفارش</strong><div className="toolLine" style={{margin:0}}><a className="outline" target="_blank" href={"/invoice/"+o.id}>فاکتور رسمی ↗</a><button type="button" className="outline" onClick={e=>printCard(e.currentTarget.closest(".receipt")!)}><Printer size={16}/>چاپ سریع</button></div></div>
 <bdi>{o.publicCode||o.id}</bdi> • {new Date(o.createdAt).toLocaleDateString("fa-IR")} • {o.status}
 <div className="billItems">{o.items.map((x,i)=><div key={i}><span>{x.name} × {fa(x.qty)}</span><b>{money(x.qty*x.price)}</b></div>)}
 <div><span>جمع کالاها</span>{money(o.total+o.discount-o.fee)}</div><div><span>تخفیف</span>{money(o.discount)}</div><div><span>{o.shipping}</span>{money(o.fee)}</div><div><strong>مبلغ نهایی</strong><strong>{money(o.total)}</strong></div></div>
 {o.recipient&&<p>گیرنده: <strong>{o.recipient}</strong></p>}{o.phone&&<p>شماره تماس تحویل: <bdi dir="ltr">{o.phone}</bdi></p>}{(o.province||o.city)&&<p>استان و شهر: {[o.province,o.city].filter(Boolean).join("، ")}</p>}{o.postal&&<p>کد پستی: <bdi dir="ltr">{o.postal}</bdi></p>}<p>{o.address}</p>{o.payment?.reference&&<p>مرجع پرداخت • <bdi>{o.payment.reference}</bdi></p>}{o.tracking&&<p>رهگیری • {o.tracking}</p>}
 <div className="timeline">{!o.events.some(e=>e.status==="در انتظار پرداخت")&&<small>ثبت سفارش • {new Date(o.createdAt).toLocaleString("fa-IR")}</small>}{o.events.map((e,i)=><small key={i}>{e.status} • {new Date(e.createdAt).toLocaleString("fa-IR")}</small>)}</div></div>
}