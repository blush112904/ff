import os
from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from dotenv import load_dotenv
import httpx

load_dotenv()
CLIENT_ID = os.getenv('DISCORD_CLIENT_ID')
CLIENT_SECRET = os.getenv('DISCORD_CLIENT_SECRET')
REDIRECT_URI = os.getenv('DISCORD_REDIRECT_URI')
FRONTEND = os.getenv('FRONTEND_URL', 'http://localhost:5173')

app = FastAPI()
app.add_middleware(SessionMiddleware, secret_key=os.getenv('SESSION_SECRET','change_me'))
app.add_middleware(CORSMiddleware, allow_origins=[FRONTEND], allow_credentials=True, allow_methods=['*'], allow_headers=['*'])

@app.get('/')
def root():
    return {'ok': True, 'msg': 'Cypher backend running'}

@app.get('/auth/discord')
def auth_discord():
    params = {
        'client_id': CLIENT_ID,
        'redirect_uri': REDIRECT_URI,
        'response_type': 'code',
        'scope': 'identify guilds'
    }
    url = 'https://discord.com/oauth2/authorize?' + '&'.join(f"{k}={v}" for k,v in params.items())
    return RedirectResponse(url)

@app.get('/auth/discord/callback')
async def callback(request: Request, code: str = None):
    if not code:
        return JSONResponse({'ok': False, 'error': 'missing code'}, status_code=400)
    token_url = 'https://discord.com/api/oauth2/token'
    data = {
        'client_id': CLIENT_ID,
        'client_secret': CLIENT_SECRET,
        'grant_type': 'authorization_code',
        'code': code,
        'redirect_uri': REDIRECT_URI,
        'scope': 'identify guilds'
    }
    headers = {'Content-Type': 'application/x-www-form-urlencoded'}
    async with httpx.AsyncClient() as client:
        r = await client.post(token_url, data=data, headers=headers)
        if r.status_code != 200:
            return JSONResponse({'ok': False, 'error': 'token exchange failed', 'detail': r.text}, status_code=500)
        token = r.json().get('access_token')
        user = await client.get('https://discord.com/api/users/@me', headers={'Authorization': f'Bearer {token}'})
        guilds = await client.get('https://discord.com/api/users/@me/guilds', headers={'Authorization': f'Bearer {token}'})
        request.session['user'] = user.json() if user.status_code==200 else {}
        request.session['guilds'] = guilds.json() if guilds.status_code==200 else []
    return RedirectResponse(FRONTEND + '/')

@app.get('/auth/me')
def me(request: Request):
    user = request.session.get('user')
    guilds = request.session.get('guilds')
    if not user:
        return JSONResponse({'ok': False}, status_code=401)
    return JSONResponse({'ok': True, 'user': user, 'guilds': guilds})

@app.get('/api/guilds')
def api_guilds(request: Request):
    guilds = request.session.get('guilds') or []
    filtered = [g for g in guilds if int(g.get('permissions') or 0) & 0x20]
    return JSONResponse({'ok': True, 'guilds': filtered})

@app.get('/api/guild/{guild_id}/settings')
def get_settings(request: Request, guild_id: str):
    store = request.app.state.__dict__.setdefault('store', {})
    return JSONResponse({'ok': True, 'settings': store.get(guild_id, {'prefix':'!','automod':True,'embeds':[]})})

@app.post('/api/guild/{guild_id}/settings')
async def save_settings(request: Request, guild_id: str):
    body = await request.json()
    store = request.app.state.__dict__.setdefault('store', {})
    store[guild_id] = body.get('settings', {})
    return JSONResponse({'ok': True})
