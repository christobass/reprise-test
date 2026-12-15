export function backend(config, sessionStore) {
  const url = config.url.replace(/\/$/, '');
  const key = config.key;
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw Error('Configurez l’URL Supabase et la clé publique dans les réglages.');
  }
  let renewal;
  async function request(path, options = {}, token) {
    const headers = { apikey: key, ...options.headers };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (options.body && typeof options.body === 'string') headers['Content-Type'] = 'application/json';
    const response = await fetch(url + path, { ...options, headers, signal: AbortSignal.timeout(30000) });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = Error(data?.message || data?.msg || data?.error_description || data?.error || 'Erreur Supabase ' + response.status);
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function saveSession(data) {
    sessionStore.setItem('reprise:session:' + url, JSON.stringify({...data, expiry: Date.now() + data.expires_in*1000}));
    return data.access_token;
  }
  async function token() {
    const session = JSON.parse(sessionStore.getItem('reprise:session:' + url) || 'null');
    if (!session) throw Error('Connectez-vous à votre compte Supabase.');
    if (session.expiry - Date.now() > 60000) return session.access_token;
    if (!renewal) renewal = request('/auth/v1/token?grant_type=refresh_token', {
      method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})
    }).then(saveSession).finally(()=>renewal=null);
    return renewal;
  }
  return {
    async sendLink(email,redirect){
      await request('/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{
        method:'POST',body:JSON.stringify({email,create_user:false})
      });
    },
    async acceptLink(fragment){
      if(fragment.get('error'))throw Error(fragment.get('error_description')||'Lien de connexion invalide.');
      const access=fragment.get('access_token'), refresh=fragment.get('refresh_token');
      const expires=Number(fragment.get('expires_in'));
      if(!access||!refresh||!(expires>0))throw Error('Lien de connexion incomplet.');
      if(!await request('/rest/v1/rpc/reprise_is_admin',{method:'POST',body:'{}'},access)){
        throw Error('Ce compte ne figure pas parmi les administrateurs Reprise.');
      }
      saveSession({access_token:access,refresh_token:refresh,expires_in:expires});
    },
    async login(email,password) {
      const access = saveSession(await request('/auth/v1/token?grant_type=password',{ method:'POST',body:JSON.stringify({email,password}) }));
      if (!await request('/rest/v1/rpc/reprise_is_admin',{ method:'POST',body:'{}' },access)) {
        sessionStore.removeItem('reprise:session:'+url);
        throw Error('Ce compte ne figure pas parmi les administrateurs Reprise.');
      }
    },
    logout(){ sessionStore.removeItem('reprise:session:' + url); },
    hasSession(){ return !!sessionStore.getItem('reprise:session:' + url); },
    async req(path, options, privateAccess=true){ return request(path,options,privateAccess?await token():null); },
    async rpc(name, body={}){ return request('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(body)},await token()); },
    async sign(paths, privateAccess){
      if (!paths.length) return [];
      const data = await request('/storage/v1/object/sign/reprise-photos', {
        method:'POST',body:JSON.stringify({paths,expiresIn:600})
      },privateAccess?await token():null);
      return data.map(row => {
        const signed = row.signedURL || row.signedUrl;
        return signed?.startsWith('/object/sign/reprise-photos/') ? url+'/storage/v1'+signed : null;
      });
    },
    async upload(photo){
      const match = /^data:(image\/(?:webp|jpeg|png));base64,/.exec(photo);
      if (!match) throw Error('Format photo invalide');
      const bytes = Uint8Array.from(atob(photo.slice(match[0].length)), ch=>ch.charCodeAt(0));
      if (!bytes.length || bytes.length>10000000) throw Error('Taille de photo invalide');
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), v=>v.toString(16).padStart(2,'0')).join('');
      const path = 'images/'+hash+'.'+(match[1].endsWith('jpeg')?'jpg':match[1].slice(6));
      try {
        await request('/storage/v1/object/reprise-photos/'+path,{method:'POST',body:bytes,headers:{'Content-Type':match[1]}},await token());
      } catch (error) {
        if (error.status!==409 && !/already exists|duplicate/i.test(error.message)) throw error;
      }
      return path;
    }
  };
}
