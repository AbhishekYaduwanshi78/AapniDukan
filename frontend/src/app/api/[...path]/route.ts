import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

async function proxyRequest(request: NextRequest, path: string) {
  const url = `${BACKEND_URL}/api${path}`;
  
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!key.startsWith('host') && !key.startsWith('connection')) {
      headers.set(key, value);
    }
  });

  const body = request.method !== 'GET' && request.method !== 'HEAD' 
    ? await request.arrayBuffer() 
    : undefined;

  try {
    const response = await fetch(url, {
      method: request.method,
      headers,
      body,
      credentials: 'include',
    });

    const data = await response.arrayBuffer();
    
    const responseHeaders = new Headers();
    response.headers.forEach((value, key) => {
      if (!key.startsWith('content-encoding') && !key.startsWith('transfer-encoding')) {
        responseHeaders.set(key, value);
      }
    });

    return new NextResponse(data, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { success: false, error: 'Backend service unavailable' },
      { status: 503 }
    );
  }
}

export async function GET(request: NextRequest, { params }: { params: { path: string[] } }) {
  const path = '/' + params.path.join('/');
  return proxyRequest(request, path);
}

export async function POST(request: NextRequest, { params }: { params: { path: string[] } }) {
  const path = '/' + params.path.join('/');
  return proxyRequest(request, path);
}

export async function PUT(request: NextRequest, { params }: { params: { path: string[] } }) {
  const path = '/' + params.path.join('/');
  return proxyRequest(request, path);
}

export async function PATCH(request: NextRequest, { params }: { params: { path: string[] } }) {
  const path = '/' + params.path.join('/');
  return proxyRequest(request, path);
}

export async function DELETE(request: NextRequest, { params }: { params: { path: string[] } }) {
  const path = '/' + params.path.join('/');
  return proxyRequest(request, path);
}