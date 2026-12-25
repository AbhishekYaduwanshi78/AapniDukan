import { NextRequest, NextResponse } from 'next/server';
const BACKEND_URL=process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
type Context={params:Promise<{path:string[]}>};

async function proxyRequest(request:NextRequest,context:Context){
  const {path}=await context.params;
  if (!path.length || path.some(segment=>! /^[A-Za-z0-9_-]+$/.test(segment))) {
    return NextResponse.json({success:false,error:'Invalid API path'},{status:400});
  }
  const backend=new URL(BACKEND_URL);
  if (!['http:','https:'].includes(backend.protocol) || backend.username || backend.password) {
    return NextResponse.json({success:false,error:'Invalid backend configuration'},{status:503});
  }
  const url=new URL('/api/'+path.join('/'),backend);
  url.search=request.nextUrl.search;
  const headers=new Headers();
  for (const key of ['content-type','accept','authorization','cookie','origin']) {
    const value=request.headers.get(key); if(value)headers.set(key,value);
  }
  const length=Number(request.headers.get('content-length')||0);
  if(length>10*1024*1024)return NextResponse.json({success:false,error:'Request too large'},{status:413});
  const body=request.method==='GET'||request.method==='HEAD'?undefined:await request.arrayBuffer();
  if(body && body.byteLength>10*1024*1024)return NextResponse.json({success:false,error:'Request too large'},{status:413});
  try {
    const result=await fetch(url,{method:request.method,headers,body,signal:AbortSignal.timeout(15000),redirect:'error',cache:'no-store'});
    const responseHeaders=new Headers();
    const contentType=result.headers.get('content-type');if(contentType)responseHeaders.set('content-type',contentType);
    for(const cookie of result.headers.getSetCookie())responseHeaders.append('set-cookie',cookie);
    responseHeaders.set('cache-control','no-store');
    return new NextResponse(result.status===204?null:await result.arrayBuffer(),{status:result.status,headers:responseHeaders});
  } catch {
    return NextResponse.json({success:false,error:'Backend service unavailable'},{status:503});
  }
}
export const GET=proxyRequest;
export const POST=proxyRequest;
export const PUT=proxyRequest;
export const PATCH=proxyRequest;
export const DELETE=proxyRequest;
